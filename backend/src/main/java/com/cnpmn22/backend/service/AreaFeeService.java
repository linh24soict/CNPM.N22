package com.cnpmn22.backend.service;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

import tools.jackson.core.JacksonException;
import tools.jackson.databind.ObjectMapper;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import com.cnpmn22.backend.dto.AreaFeeLine;
import com.cnpmn22.backend.dto.AreaFeeGenerationResponse;
import com.cnpmn22.backend.dto.AreaFeePreviewResponse;
import com.cnpmn22.backend.dto.AreaFeeTierCalculation;
import com.cnpmn22.backend.repository.AreaFeeRepository;
import com.cnpmn22.backend.repository.AreaFeeRepository.Candidate;
import com.cnpmn22.backend.repository.AreaFeeRepository.Period;
import com.cnpmn22.backend.repository.AreaFeeRepository.Tier;

@Service
public class AreaFeeService {
    private final AreaFeeRepository repository;
    private final ObjectMapper objectMapper;

    public AreaFeeService(AreaFeeRepository repository, ObjectMapper objectMapper) {
        this.repository = repository;
        this.objectMapper = objectMapper;
    }

    @Transactional(readOnly = true)
    public AreaFeePreviewResponse preview(long periodId) {
        return preview(periodId, null);
    }

    @Transactional(readOnly = true)
    public AreaFeePreviewResponse preview(long periodId, Long buildingId) {
        validateBuildingId(buildingId);
        Period period = requirePeriod(periodId, false);
        validateMonthlyPeriod(period);
        List<AreaFeeLine> fees = findCandidates(period, buildingId).stream()
                .map(this::calculate).toList();
        return new AreaFeePreviewResponse(period.id(), period.code(), period.start(),
                sum(fees), fees);
    }

    @Transactional
    public AreaFeeGenerationResponse generate(long periodId) {
        return generate(periodId, null);
    }

    @Transactional
    public AreaFeeGenerationResponse generate(long periodId, Long buildingId) {
        validateBuildingId(buildingId);
        Period period = requirePeriod(periodId, true);
        validateMonthlyPeriod(period);
        if (period.closed()) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Không thể lập phí cho kỳ đã chốt");
        }
        List<AreaFeeLine> fees = new ArrayList<>();
        int created = 0;
        int skipped = 0;
        for (Candidate candidate : findCandidates(period, buildingId)) {
            if (!repository.lockActiveCategory(candidate.feeCategoryId())) {
                throw new ResponseStatusException(HttpStatus.CONFLICT, "Khoản thu đã bị hủy");
            }
            if (candidate.existingPayable() != null) {
                var previous = candidate.existingPayable();
                fees.add(new AreaFeeLine(candidate.applicationId(), candidate.apartmentId(), candidate.apartmentCode(),
                        candidate.feeCode(), candidate.configurationId(), candidate.area(), previous.quantity(),
                        previous.unitPrice(), previous.amount(), previous.id(), List.of()));
                skipped++;
                continue;
            }
            AreaFeeLine calculated = calculate(candidate);
            Long payableId = repository.insertPayable(candidate, period, calculated.quantity(), calculated.unitPrice(),
                    calculated.amount(), snapshot(candidate, calculated, period));
            fees.add(new AreaFeeLine(calculated.applicationId(), calculated.apartmentId(), calculated.apartmentCode(),
                    calculated.feeCode(), calculated.configurationId(), calculated.area(), calculated.quantity(),
                    calculated.unitPrice(), calculated.amount(), payableId, calculated.tierBreakdown()));
            created++;
        }
        return new AreaFeeGenerationResponse(period.id(), period.code(), period.start(), created, skipped,
                sum(fees), fees);
    }

    private List<Candidate> findCandidates(Period period, Long buildingId) {
        return buildingId == null
                ? repository.findCandidates(period.id(), period.start())
                : repository.findCandidates(period.id(), period.start(), buildingId);
    }

    private void validateBuildingId(Long buildingId) {
        if (buildingId != null && buildingId <= 0) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Mã tòa nhà không hợp lệ");
        }
    }

    private Period requirePeriod(long periodId, boolean lock) {
        Period period = repository.findPeriod(periodId, lock);
        if (period == null) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Không tìm thấy kỳ thu");
        }
        return period;
    }

    private void validateMonthlyPeriod(Period period) {
        if (period.start().getDayOfMonth() != 1 || !period.end().equals(period.start().plusMonths(1))) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "Tính phí diện tích yêu cầu kỳ tháng [ngày 1, ngày 1 tháng kế tiếp)");
        }
    }

    private AreaFeeLine calculate(Candidate candidate) {
        if ("CO_DINH".equals(candidate.method())) {
            return line(candidate, BigDecimal.ONE, round(candidate.unitPrice(), candidate.roundingRule()),
                    candidate.unitPrice(), List.of());
        }
        if ("DIEN_TICH".equals(candidate.method())) {
            return line(candidate, candidate.area(),
                    round(candidate.area().multiply(candidate.unitPrice()), candidate.roundingRule()),
                    candidate.unitPrice(), List.of());
        }
        if (!"DIEN_TICH_BAC_THANG".equals(candidate.method()) || candidate.tiers().isEmpty()) {
            throw new ResponseStatusException(HttpStatus.CONFLICT,
                    "Cấu hình phí bậc thang chưa có các bậc giá hợp lệ");
        }
        List<AreaFeeTierCalculation> breakdown = new ArrayList<>();
        BigDecimal rawTotal = BigDecimal.ZERO;
        BigDecimal effectiveUnitPrice = BigDecimal.ZERO;
        if ("LUY_TIEN".equals(candidate.tierMode())) {
            for (Tier tier : candidate.tiers()) {
                if (candidate.area().compareTo(tier.from()) <= 0) continue;
                BigDecimal upper = tier.to() == null || candidate.area().compareTo(tier.to()) < 0
                        ? candidate.area() : tier.to();
                BigDecimal quantity = upper.subtract(tier.from()).max(BigDecimal.ZERO);
                if (quantity.signum() == 0) continue;
                BigDecimal rawAmount = quantity.multiply(tier.unitPrice());
                rawTotal = rawTotal.add(rawAmount);
                breakdown.add(new AreaFeeTierCalculation(tier.order(), tier.from(), tier.to(), quantity,
                        tier.unitPrice(), rawAmount));
            }
        } else if ("CHON_BAC".equals(candidate.tierMode())) {
            Tier selected = candidate.tiers().stream().filter(tier -> candidate.area().compareTo(tier.from()) >= 0
                    && (tier.to() == null || candidate.area().compareTo(tier.to()) < 0)).findFirst()
                    .orElseThrow(() -> new ResponseStatusException(HttpStatus.CONFLICT,
                            "Không có bậc giá áp dụng cho diện tích căn hộ"));
            rawTotal = candidate.area().multiply(selected.unitPrice());
            effectiveUnitPrice = selected.unitPrice();
            breakdown.add(new AreaFeeTierCalculation(selected.order(), selected.from(), selected.to(),
                    candidate.area(), selected.unitPrice(), rawTotal));
        } else {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Chế độ bậc thang không hợp lệ");
        }
        BigDecimal amount = round(rawTotal, candidate.roundingRule());
        if ("LUY_TIEN".equals(candidate.tierMode())) {
            effectiveUnitPrice = rawTotal.divide(candidate.area(), 6, RoundingMode.HALF_UP);
        }
        return line(candidate, candidate.area(), amount, effectiveUnitPrice, breakdown);
    }

    private AreaFeeLine line(Candidate candidate, BigDecimal quantity, BigDecimal amount, BigDecimal unitPrice,
            List<AreaFeeTierCalculation> breakdown) {
        return new AreaFeeLine(candidate.applicationId(), candidate.apartmentId(), candidate.apartmentCode(),
                candidate.feeCode(), candidate.configurationId(), candidate.area(), quantity, unitPrice, amount,
                candidate.existingPayable() == null ? null : candidate.existingPayable().id(), breakdown);
    }

    private BigDecimal round(BigDecimal amount, String roundingRule) {
        if ("LAM_TRON_DONG".equals(roundingRule) || "DONG".equals(roundingRule)) {
            return amount.setScale(0, RoundingMode.HALF_UP);
        }
        // Continue calculating historical configurations while new configurations
        // are restricted to whole-dong or thousand-dong rounding.
        if ("LAM_TRON_2_SO".equals(roundingRule) || "HAI_SO_THAP_PHAN".equals(roundingRule)) {
            return amount.setScale(2, RoundingMode.HALF_UP);
        }
        if ("LAM_TRON_NGHIN".equals(roundingRule)) {
            return amount.divide(BigDecimal.valueOf(1000), 0, RoundingMode.HALF_UP)
                    .multiply(BigDecimal.valueOf(1000)).setScale(0, RoundingMode.UNNECESSARY);
        }
        throw new ResponseStatusException(HttpStatus.CONFLICT, "Quy tắc làm tròn không hợp lệ");
    }

    private BigDecimal sum(List<AreaFeeLine> fees) {
        return fees.stream().map(AreaFeeLine::amount).reduce(BigDecimal.ZERO, BigDecimal::add);
    }

    private String snapshot(Candidate candidate, AreaFeeLine line, Period period) {
        Map<String, Object> data = new HashMap<>();
        data.put("nguon", "CO_DINH".equals(candidate.method()) ? "CO_DINH" : "DIEN_TICH");
        data.put("id_ky_thu", period.id());
        data.put("ngay_tinh", period.start());
        data.put("id_can_ho", candidate.apartmentId());
        data.put("dien_tich", candidate.area());
        data.put("so_luong_chot", line.quantity());
        data.put("so_tien", line.amount());
        data.put("id_cau_hinh", candidate.configurationId());
        data.put("cach_tinh", candidate.method());
        data.put("che_do_bac_thang", candidate.tierMode());
        data.put("quy_tac_lam_tron", candidate.roundingRule());
        data.put("cac_bac_ap_dung", line.tierBreakdown());
        try {
            return objectMapper.writeValueAsString(data);
        } catch (JacksonException exception) {
            throw new IllegalStateException("Không thể tạo căn cứ tính phí", exception);
        }
    }

}

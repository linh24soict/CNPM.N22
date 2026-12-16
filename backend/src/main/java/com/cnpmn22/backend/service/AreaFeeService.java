package com.cnpmn22.backend.service;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.ArrayList;
import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import com.cnpmn22.backend.dto.AreaFeeLine;
import com.cnpmn22.backend.dto.AreaFeePreviewResponse;
import com.cnpmn22.backend.dto.AreaFeeTierCalculation;
import com.cnpmn22.backend.repository.AreaFeeRepository;
import com.cnpmn22.backend.repository.AreaFeeRepository.Candidate;
import com.cnpmn22.backend.repository.AreaFeeRepository.Period;
import com.cnpmn22.backend.repository.AreaFeeRepository.Tier;

@Service
public class AreaFeeService {
    private final AreaFeeRepository repository;

    public AreaFeeService(AreaFeeRepository repository) {
        this.repository = repository;
    }

    @Transactional(readOnly = true)
    public AreaFeePreviewResponse preview(long periodId) {
        Period period = requirePeriod(periodId, false);
        validateMonthlyPeriod(period);
        List<AreaFeeLine> fees = repository.findCandidates(period.id(), period.start()).stream()
                .map(this::calculate).toList();
        return new AreaFeePreviewResponse(period.id(), period.code(), period.start(),
                sum(fees), fees);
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
        if ("DIEN_TICH".equals(candidate.method())) {
            return line(candidate, round(candidate.area().multiply(candidate.unitPrice()), candidate.roundingRule()),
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
        return line(candidate, amount,
                effectiveUnitPrice, breakdown);
    }

    private AreaFeeLine line(Candidate candidate, BigDecimal amount, BigDecimal unitPrice,
            List<AreaFeeTierCalculation> breakdown) {
        return new AreaFeeLine(candidate.applicationId(), candidate.apartmentId(), candidate.apartmentCode(),
                candidate.feeCode(), candidate.configurationId(), candidate.area(), unitPrice, amount,
                candidate.existingPayableId(), breakdown);
    }

    private BigDecimal round(BigDecimal amount, String roundingRule) {
        return "LAM_TRON_DONG".equals(roundingRule)
                ? amount.setScale(0, RoundingMode.HALF_UP)
                : amount.setScale(2, RoundingMode.HALF_UP);
    }

    private BigDecimal sum(List<AreaFeeLine> fees) {
        return fees.stream().map(AreaFeeLine::amount).reduce(BigDecimal.ZERO, BigDecimal::add);
    }

}

package com.cnpmn22.backend.service;

import java.util.List;
import java.math.BigDecimal;
import java.time.LocalDate;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import com.cnpmn22.backend.dto.FeeCategoryRequest;
import com.cnpmn22.backend.dto.FeeCategoryResponse;
import com.cnpmn22.backend.dto.FeeConfigurationResponse;
import com.cnpmn22.backend.dto.FeeConfigurationRequest;
import com.cnpmn22.backend.dto.FeeTierRequest;
import com.cnpmn22.backend.dto.FeeCategoryUpdateRequest;
import com.cnpmn22.backend.repository.FeeCategoryRepository;

@Service
public class FeeCategoryService {
    private final FeeCategoryRepository repository;

    public FeeCategoryService(FeeCategoryRepository repository) {
        this.repository = repository;
    }

    @Transactional(readOnly = true)
    public List<FeeCategoryResponse> list() {
        return list(null);
    }

    @Transactional(readOnly = true)
    public List<FeeCategoryResponse> list(String keyword) {
        String normalizedKeyword = keyword == null ? null : keyword.trim();
        return repository.findAll(normalizedKeyword == null || normalizedKeyword.isEmpty()
                ? null : normalizedKeyword);
    }

    @Transactional(readOnly = true)
    public List<FeeCategoryResponse> listActiveVoluntaryCategories() {
        return repository.findActiveVoluntaryCategories(LocalDate.now());
    }

    @Transactional(readOnly = true)
    public FeeCategoryResponse get(long id) {
        return repository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Không tìm thấy khoản thu"));
    }

    @Transactional
    public FeeCategoryResponse create(FeeCategoryRequest request) {
        String code = request.code().trim().toUpperCase();
        if (repository.existsByCode(code)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Mã khoản thu đã tồn tại");
        }
        long id = repository.insert(code, request.name().trim(), request.group().trim().toUpperCase(),
                request.description() == null ? null : request.description().trim());
        return repository.findById(id).orElseThrow();
    }

    @Transactional
    public FeeCategoryResponse update(long id, FeeCategoryUpdateRequest request) {
        get(id);
        repository.update(id, request.name().trim(), request.group().trim().toUpperCase(),
                request.description() == null ? null : request.description().trim());
        return get(id);
    }

    @Transactional(readOnly = true)
    public List<FeeConfigurationResponse> listConfigurations(long id) {
        get(id);
        return repository.findConfigurations(id);
    }

    @Transactional(readOnly = true)
    public List<FeeConfigurationResponse> listActiveVoluntaryConfigurations(long id) {
        FeeCategoryResponse category = get(id);
        if (!"TU_NGUYEN".equalsIgnoreCase(category.group())) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Không tìm thấy khoản thu tự nguyện");
        }
        LocalDate today = LocalDate.now();
        return repository.findConfigurations(id).stream()
                .filter(configuration -> List.of("SO_TIEN_TU_NGUYEN", "SO_TIEN_CO_DINH")
                        .contains(configuration.calculationMethod()))
                .filter(configuration -> !configuration.validFrom().isAfter(today))
                .filter(configuration -> configuration.validTo() == null || today.isBefore(configuration.validTo()))
                .toList();
    }

    @Transactional
    public FeeConfigurationResponse createConfiguration(long categoryId, FeeConfigurationRequest request) {
        FeeCategoryResponse category = get(categoryId);
        validateConfiguration(request);
        boolean voluntaryMethod = List.of("SO_TIEN_TU_NGUYEN", "SO_TIEN_CO_DINH")
                .contains(request.calculationMethod());
        if (voluntaryMethod != "TU_NGUYEN".equalsIgnoreCase(category.group())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "Cách tính tự nguyện chỉ dùng cho loại khoản thu TU_NGUYEN");
        }
        var previousStart = repository.latestConfigurationStart(categoryId);
        if (previousStart != null && !request.validFrom().isAfter(previousStart)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT,
                    "Ngày hiệu lực phải sau ngày bắt đầu của phiên bản gần nhất");
        }
        int version = repository.nextConfigurationVersion(categoryId);
        long configurationId = repository.createConfiguration(categoryId, version, request);
        if (!voluntaryMethod) {
            repository.applyConfigurationToExistingApartments(categoryId, configurationId,
                    request.validFrom(), request.validTo());
        }
        return repository.findConfigurations(categoryId).stream()
                .filter(configuration -> configuration.id() == configurationId)
                .findFirst().orElseThrow();
    }

    private void validateConfiguration(FeeConfigurationRequest request) {
        if (request.validTo() != null && !request.validTo().isAfter(request.validFrom())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Ngày kết thúc phải sau ngày bắt đầu");
        }
        if (!"THANG".equals(request.cycle())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "S04 hiện hỗ trợ chu kỳ THANG");
        }
        if (!List.of("LAM_TRON_DONG", "LAM_TRON_NGHIN").contains(request.roundingRule())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Quy tắc làm tròn không được hỗ trợ");
        }
        if (List.of("SO_TIEN_TU_NGUYEN", "SO_TIEN_CO_DINH").contains(request.calculationMethod())) {
            if (request.tierMode() != null || (request.tiers() != null && !request.tiers().isEmpty())
                    || ("SO_TIEN_TU_NGUYEN".equals(request.calculationMethod())
                            && (request.unitPrice() == null || request.unitPrice().signum() != 0))
                    || ("SO_TIEN_CO_DINH".equals(request.calculationMethod())
                            && (request.unitPrice() == null || request.unitPrice().signum() <= 0))) {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                        "Khoản thu tự nguyện cần đơn giá 0 hoặc đơn giá cố định lớn hơn 0, không dùng bậc giá");
            }
            return;
        }
        if ("CO_DINH".equals(request.calculationMethod())) {
            if (request.unitPrice() == null || request.unitPrice().signum() <= 0
                    || request.tierMode() != null || (request.tiers() != null && !request.tiers().isEmpty())) {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                        "Phí cố định bắt buộc cần đơn giá lớn hơn 0 và không nhận bậc giá");
            }
            return;
        }
        List<FeeTierRequest> tiers = request.tiers() == null ? List.of() : request.tiers();
        if ("DIEN_TICH".equals(request.calculationMethod())) {
            if (!tiers.isEmpty() || request.tierMode() != null || request.unitPrice() == null) {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                        "Phí diện tích cố định cần đơn giá và không nhận các bậc giá");
            }
            return;
        }
        if (!"DIEN_TICH_BAC_THANG".equals(request.calculationMethod())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Cách tính không được hỗ trợ");
        }
        if (request.tierMode() == null || !List.of("LUY_TIEN", "CHON_BAC").contains(request.tierMode())
                || tiers.isEmpty()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "Phí bậc thang cần các bậc giá và chế độ LUY_TIEN hoặc CHON_BAC");
        }
        if (tiers.getFirst().from().compareTo(BigDecimal.ZERO) != 0) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Bậc đầu tiên phải bắt đầu từ 0");
        }
        for (int i = 0; i < tiers.size(); i++) {
            FeeTierRequest tier = tiers.get(i);
            boolean last = i == tiers.size() - 1;
            if (tier.to() == null && !last) {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Chỉ bậc cuối được để trống mức đến");
            }
            if (tier.to() != null && tier.to().compareTo(tier.from()) <= 0) {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Mức đến phải lớn hơn mức từ");
            }
            if (last && tier.to() != null) {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Bậc cuối phải không giới hạn mức đến");
            }
            if (i > 0 && tiers.get(i - 1).to().compareTo(tier.from()) != 0) {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Các bậc phải liên tục và không chồng lấn");
            }
        }
    }

    @Transactional
    public java.util.Map<String, Object> registerVoluntary(long categoryId, long configurationId,
            long periodId, long apartmentId, BigDecimal requestedAmount, long accountId) {
        return registerVoluntary(categoryId, configurationId, periodId, apartmentId, requestedAmount,
                accountId, false);
    }

    @Transactional
    public java.util.Map<String, Object> registerVoluntary(long categoryId, long configurationId,
            long periodId, long apartmentId, BigDecimal requestedAmount, long accountId, boolean staffRecorded) {
        var target = repository.registrationTarget(categoryId, configurationId, periodId);
        if (target == null) throw new ResponseStatusException(HttpStatus.NOT_FOUND,
                "Không tìm thấy loại thu, cấu hình hoặc kỳ thu");
        if (!"TU_NGUYEN".equalsIgnoreCase(target.feeGroup())
                || !List.of("SO_TIEN_TU_NGUYEN", "SO_TIEN_CO_DINH").contains(target.method())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Khoản thu này không phải khoản tự nguyện");
        }
        if (target.closed() || LocalDate.now().isAfter(target.dueDate())
                || target.periodStart().isBefore(target.configStart())
                || (target.configEnd() != null && target.periodEnd().isAfter(target.configEnd()))) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Kỳ đăng ký đã đóng hoặc ngoài hiệu lực cấu hình");
        }
        if (staffRecorded) {
            if (!repository.apartmentExists(apartmentId)) {
                throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Không tìm thấy căn hộ");
            }
        } else if (!repository.residentCanAccess(accountId, apartmentId)) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Bạn không có quyền với căn hộ này");
        }
        BigDecimal amount;
        if ("SO_TIEN_CO_DINH".equals(target.method())) {
            if (requestedAmount != null) throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "Khoản thu đã có số tiền cố định");
            amount = target.fixedAmount();
        } else {
            if (requestedAmount == null || requestedAmount.signum() <= 0 || requestedAmount.scale() > 2
                    || requestedAmount.precision() > 14) {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Số tiền đăng ký không hợp lệ");
            }
            amount = requestedAmount;
        }
        if (repository.hasRegistration(configurationId, periodId, apartmentId)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Căn hộ đã đăng ký khoản thu trong kỳ này");
        }
        long payableId = repository.register(categoryId, configurationId, periodId, apartmentId, amount, target);
        repository.logVoluntaryRegistration(accountId, payableId, categoryId, configurationId, periodId,
                apartmentId, amount, staffRecorded);
        return java.util.Map.of("payableId", Long.toString(payableId), "apartmentId", Long.toString(apartmentId),
                "periodId", Long.toString(periodId), "amount", amount);
    }
}

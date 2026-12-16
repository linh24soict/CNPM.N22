package com.cnpmn22.backend.service;

import java.util.List;
import java.math.BigDecimal;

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
        return repository.findAll();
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
        if (repository.update(id, request.name().trim(), request.group().trim().toUpperCase(),
                request.description() == null ? null : request.description().trim()) == 0) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Không tìm thấy khoản thu");
        }
        return get(id);
    }

    @Transactional(readOnly = true)
    public List<FeeConfigurationResponse> listConfigurations(long id) {
        get(id);
        return repository.findConfigurations(id);
    }

    @Transactional
    public FeeConfigurationResponse createConfiguration(long categoryId, FeeConfigurationRequest request) {
        get(categoryId);
        validateConfiguration(request);
        var previousStart = repository.latestConfigurationStart(categoryId);
        if (previousStart != null && !request.validFrom().isAfter(previousStart)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT,
                    "Ngày hiệu lực phải sau ngày bắt đầu của phiên bản gần nhất");
        }
        int version = repository.nextConfigurationVersion(categoryId);
        repository.closePreviousConfiguration(categoryId, request.validFrom());
        long configurationId = repository.createConfiguration(categoryId, version, request);
        repository.applyConfigurationToExistingApartments(categoryId, configurationId,
                request.validFrom(), request.validTo());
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
        if (!List.of("LAM_TRON_DONG", "LAM_TRON_2_SO").contains(request.roundingRule())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Quy tắc làm tròn không được hỗ trợ");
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
}

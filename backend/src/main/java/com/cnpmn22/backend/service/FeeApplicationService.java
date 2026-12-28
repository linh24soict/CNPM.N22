package com.cnpmn22.backend.service;

import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import com.cnpmn22.backend.dto.FeeApplicationRequest;
import com.cnpmn22.backend.dto.FeeApplicationResponse;
import com.cnpmn22.backend.repository.FeeApplicationRepository;
import com.cnpmn22.backend.repository.FeeApplicationRepository.Configuration;

@Service
public class FeeApplicationService {
    private final FeeApplicationRepository repository;

    public FeeApplicationService(FeeApplicationRepository repository) {
        this.repository = repository;
    }

    @Transactional
    public FeeApplicationResponse apply(long configurationId, FeeApplicationRequest request) {
        Configuration configuration = repository.findConfiguration(configurationId);
        if (configuration == null) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Không tìm thấy cấu hình phí");
        }
        if (!"HOAT_DONG".equals(configuration.categoryStatus())) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Khoản thu đã bị hủy");
        }
        if (request.validTo() != null && !request.validTo().isAfter(request.validFrom())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Ngày kết thúc phải sau ngày bắt đầu");
        }
        if (request.validFrom().isBefore(configuration.validFrom())
                || (configuration.validTo() != null && (request.validTo() == null
                        || request.validTo().isAfter(configuration.validTo())))) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "Thời gian áp dụng phải nằm trong hiệu lực của cấu hình phí");
        }
        List<Long> apartmentIds = request.apartmentIds().stream().distinct().toList();
        if (apartmentIds.size() != request.apartmentIds().size()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Danh sách căn hộ bị trùng");
        }
        List<Long> found = repository.findMissingApartments(apartmentIds);
        if (found.size() != apartmentIds.size()) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Một hoặc nhiều căn hộ không tồn tại");
        }
        for (Long apartmentId : apartmentIds) {
            if (repository.hasOverlappingApplication(configurationId, apartmentId,
                    request.validFrom(), request.validTo())) {
                throw new ResponseStatusException(HttpStatus.CONFLICT,
                        "Căn hộ " + apartmentId + " đã có khoản thu cùng loại trong khoảng thời gian này");
            }
        }
        apartmentIds.forEach(apartmentId -> repository.insert(configurationId, apartmentId,
                request.validFrom(), request.validTo()));
        return new FeeApplicationResponse(configurationId, apartmentIds.size(), apartmentIds,
                request.validFrom(), request.validTo());
    }
}

package com.cnpmn22.backend.service;

import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import com.cnpmn22.backend.dto.FeePeriodResponse;
import com.cnpmn22.backend.dto.FeePeriodRequest;
import com.cnpmn22.backend.repository.FeePeriodRepository;

@Service
public class FeePeriodService {
    private final FeePeriodRepository repository;

    public FeePeriodService(FeePeriodRepository repository) {
        this.repository = repository;
    }

    @Transactional(readOnly = true)
    public List<FeePeriodResponse> list() {
        return repository.findAll();
    }

    @Transactional(readOnly = true)
    public FeePeriodResponse get(long id) {
        return repository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Không tìm thấy kỳ thu"));
    }

    @Transactional
    public FeePeriodResponse create(FeePeriodRequest request) {
        if (request.startDate().getDayOfMonth() != 1
                || !request.endDate().equals(request.startDate().plusMonths(1))) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "Kỳ thu phí định kỳ phải là một tháng, từ ngày 1 đến ngày 1 tháng kế tiếp");
        }
        if (request.dueDate().isBefore(request.startDate())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Hạn nộp phải từ ngày bắt đầu kỳ trở đi");
        }
        String code = request.code().trim().toUpperCase();
        if (repository.existsByCode(code)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Mã kỳ thu đã tồn tại");
        }
        if (repository.overlaps(request.startDate(), request.endDate())) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Khoảng thời gian kỳ thu bị chồng lấn");
        }
        long id = repository.insert(code, request.name().trim(), request.startDate(),
                request.endDate(), request.dueDate());
        return get(id);
    }

    @Transactional
    public FeePeriodResponse update(long id, FeePeriodRequest request) {
        FeePeriodResponse current = get(id);
        if (repository.isVoluntaryCampaignPeriod(id)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT,
                    "Đợt vận động phải được quản lý qua API quỹ tự nguyện");
        }
        if (current.closedAt() != null) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Kỳ đã chốt không thể chỉnh sửa");
        }
        validateDates(request);
        String code = request.code().trim().toUpperCase();
        if (repository.existsByCode(code, id)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Mã kỳ thu đã tồn tại");
        }
        boolean dateRangeChanged = !current.startDate().equals(request.startDate())
                || !current.endDate().equals(request.endDate());
        if (dateRangeChanged && repository.hasPayables(id)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT,
                    "Không thể đổi khoảng kỳ sau khi đã lập khoản phải nộp");
        }
        if (repository.overlaps(request.startDate(), request.endDate(), id)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Khoảng thời gian kỳ thu bị chồng lấn");
        }
        repository.update(id, code, request.name().trim(), request.startDate(), request.endDate(), request.dueDate());
        return get(id);
    }

    @Transactional
    public FeePeriodResponse close(long id) {
        FeePeriodResponse current = repository.findByIdForUpdate(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Không tìm thấy kỳ thu"));
        if (repository.isVoluntaryCampaignPeriod(id)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT,
                    "Đợt vận động phải được quản lý qua API quỹ tự nguyện");
        }
        if (current.closedAt() != null) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Kỳ thu đã được chốt");
        }
        repository.close(id);
        return get(id);
    }

    private void validateDates(FeePeriodRequest request) {
        if (request.startDate().getDayOfMonth() != 1
                || !request.endDate().equals(request.startDate().plusMonths(1))) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "Kỳ thu phí định kỳ phải là một tháng, từ ngày 1 đến ngày 1 tháng kế tiếp");
        }
        if (request.dueDate().isBefore(request.startDate())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Hạn nộp phải từ ngày bắt đầu kỳ trở đi");
        }
    }
}

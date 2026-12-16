package com.cnpmn22.backend.service;

import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import com.cnpmn22.backend.dto.FeePeriodResponse;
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
}

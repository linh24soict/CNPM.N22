package com.cnpmn22.backend.service;

import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import com.cnpmn22.backend.dto.FeeCategoryRequest;
import com.cnpmn22.backend.dto.FeeCategoryResponse;
import com.cnpmn22.backend.dto.FeeConfigurationResponse;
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
}

package com.cnpmn22.backend.controller;

import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.bind.annotation.PutMapping;

import jakarta.validation.Valid;
import com.cnpmn22.backend.dto.FeeCategoryRequest;
import com.cnpmn22.backend.dto.FeeCategoryResponse;
import com.cnpmn22.backend.dto.FeeCategoryUpdateRequest;
import com.cnpmn22.backend.dto.FeeConfigurationResponse;
import com.cnpmn22.backend.dto.FeeConfigurationRequest;
import com.cnpmn22.backend.service.FeeCategoryService;

@RestController
@RequestMapping("/api/fee-categories")
@PreAuthorize("hasAnyRole('ACCOUNTANT', 'ADMIN')")
public class FeeCategoryController {
    private final FeeCategoryService service;

    public FeeCategoryController(FeeCategoryService service) {
        this.service = service;
    }

    @GetMapping
    public List<FeeCategoryResponse> list() {
        return service.list();
    }

    @GetMapping("/{id}")
    public FeeCategoryResponse get(@PathVariable long id) {
        return service.get(id);
    }

    @PutMapping("/{id}")
    public FeeCategoryResponse update(@PathVariable long id,
            @Valid @RequestBody FeeCategoryUpdateRequest request) {
        return service.update(id, request);
    }

    @GetMapping("/{id}/configurations")
    public List<FeeConfigurationResponse> configurations(@PathVariable long id) {
        return service.listConfigurations(id);
    }

    @PostMapping("/{id}/configurations")
    public ResponseEntity<FeeConfigurationResponse> createConfiguration(@PathVariable long id,
            @Valid @RequestBody FeeConfigurationRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(service.createConfiguration(id, request));
    }

    @PostMapping
    public ResponseEntity<FeeCategoryResponse> create(@Valid @RequestBody FeeCategoryRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(service.create(request));
    }
}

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
@RequestMapping("/api/v1/fee-categories")
public class FeeCategoryController {
    private final FeeCategoryService service;

    public FeeCategoryController(FeeCategoryService service) {
        this.service = service;
    }

    @GetMapping
    @PreAuthorize("hasAnyRole('ADMIN', 'ACCOUNTANT', 'MANAGER')")
    public AuthController.ApiResponse<List<FeeCategoryResponse>> list() {
        return AuthController.ApiResponse.ok("Fee categories loaded", service.list());
    }

    @GetMapping("/{id}")
    @PreAuthorize("hasAnyRole('ADMIN', 'ACCOUNTANT', 'MANAGER')")
    public AuthController.ApiResponse<FeeCategoryResponse> get(@PathVariable long id) {
        return AuthController.ApiResponse.ok("Fee category loaded", service.get(id));
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasAnyRole('ADMIN', 'ACCOUNTANT')")
    public AuthController.ApiResponse<FeeCategoryResponse> update(@PathVariable long id,
            @Valid @RequestBody FeeCategoryUpdateRequest request) {
        return AuthController.ApiResponse.ok("Fee category updated", service.update(id, request));
    }

    @GetMapping("/{id}/configurations")
    @PreAuthorize("hasAnyRole('ADMIN', 'ACCOUNTANT', 'MANAGER')")
    public AuthController.ApiResponse<List<FeeConfigurationResponse>> configurations(@PathVariable long id) {
        return AuthController.ApiResponse.ok("Fee configurations loaded", service.listConfigurations(id));
    }

    @PostMapping("/{id}/configurations")
    @PreAuthorize("hasAnyRole('ADMIN', 'ACCOUNTANT')")
    public ResponseEntity<AuthController.ApiResponse<FeeConfigurationResponse>> createConfiguration(@PathVariable long id,
            @Valid @RequestBody FeeConfigurationRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(AuthController.ApiResponse.ok(
                "Fee configuration created", service.createConfiguration(id, request)));
    }

    @PostMapping
    @PreAuthorize("hasAnyRole('ADMIN', 'ACCOUNTANT')")
    public ResponseEntity<AuthController.ApiResponse<FeeCategoryResponse>> create(
            @Valid @RequestBody FeeCategoryRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(AuthController.ApiResponse.ok("Fee category created", service.create(request)));
    }
}

package com.cnpmn22.backend.controller;

import java.util.List;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import jakarta.validation.Valid;

import com.cnpmn22.backend.dto.FeePeriodResponse;
import com.cnpmn22.backend.dto.FeePeriodRequest;
import com.cnpmn22.backend.service.FeePeriodService;

@RestController
@RequestMapping("/api/v1/fee-periods")
public class FeePeriodController {
    private final FeePeriodService service;

    public FeePeriodController(FeePeriodService service) {
        this.service = service;
    }

    @GetMapping
    @PreAuthorize("hasAnyRole('ADMIN', 'ACCOUNTANT', 'MANAGER')")
    public AuthController.ApiResponse<List<FeePeriodResponse>> list() {
        return AuthController.ApiResponse.ok("Fee periods loaded", service.list());
    }

    @GetMapping("/{id}")
    @PreAuthorize("hasAnyRole('ADMIN', 'ACCOUNTANT', 'MANAGER')")
    public AuthController.ApiResponse<FeePeriodResponse> get(@PathVariable long id) {
        return AuthController.ApiResponse.ok("Fee period loaded", service.get(id));
    }

    @PostMapping
    @PreAuthorize("hasAnyRole('ADMIN', 'ACCOUNTANT')")
    public ResponseEntity<AuthController.ApiResponse<FeePeriodResponse>> create(
            @Valid @RequestBody FeePeriodRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(AuthController.ApiResponse.ok("Fee period created", service.create(request)));
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasAnyRole('ADMIN', 'ACCOUNTANT')")
    public AuthController.ApiResponse<FeePeriodResponse> update(@PathVariable long id,
            @Valid @RequestBody FeePeriodRequest request) {
        return AuthController.ApiResponse.ok("Fee period updated", service.update(id, request));
    }

    @PostMapping("/{id}/close")
    @PreAuthorize("hasAnyRole('ADMIN', 'ACCOUNTANT')")
    public AuthController.ApiResponse<FeePeriodResponse> close(@PathVariable long id) {
        return AuthController.ApiResponse.ok("Fee period closed", service.close(id));
    }
}

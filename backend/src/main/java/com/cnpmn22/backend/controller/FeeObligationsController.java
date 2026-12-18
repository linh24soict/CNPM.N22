package com.cnpmn22.backend.controller;

import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.cnpmn22.backend.dto.FeeObligationsResponse;
import com.cnpmn22.backend.service.FeeObligationsService;

@RestController
@RequestMapping("/api/v1/fee-periods/{periodId}/obligations")
public class FeeObligationsController {
    private final FeeObligationsService service;

    public FeeObligationsController(FeeObligationsService service) {
        this.service = service;
    }

    @GetMapping
    @PreAuthorize("hasAnyRole('ADMIN', 'ACCOUNTANT', 'MANAGER')")
    public AuthController.ApiResponse<FeeObligationsResponse> list(@PathVariable long periodId,
            @RequestParam(required = false) Long buildingId) {
        return AuthController.ApiResponse.ok("Fee obligations loaded", service.list(periodId, buildingId));
    }
}

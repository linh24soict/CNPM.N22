package com.cnpmn22.backend.controller;

import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.cnpmn22.backend.dto.CollectionReportResponse;
import com.cnpmn22.backend.service.CollectionReportService;

@RestController
@RequestMapping("/api/v1/accounting/collection-reports")
public class CollectionReportController {
    private final CollectionReportService service;

    public CollectionReportController(CollectionReportService service) {
        this.service = service;
    }

    @GetMapping
    @PreAuthorize("hasAnyRole('ADMIN', 'ACCOUNTANT', 'MANAGER')")
    public AuthController.ApiResponse<CollectionReportResponse> report(
            @RequestParam(required = false) Long periodId,
            @RequestParam(required = false) Long buildingId) {
        return AuthController.ApiResponse.ok("Collection report loaded", service.report(periodId, buildingId));
    }
}

package com.cnpmn22.backend.controller;

import java.util.List;

import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.cnpmn22.backend.dto.CollectionReportResponse;
import com.cnpmn22.backend.dto.CollectionReportItemResponse;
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

    @GetMapping("/items")
    @PreAuthorize("hasAnyRole('ADMIN', 'ACCOUNTANT', 'MANAGER')")
    public AuthController.ApiResponse<List<CollectionReportItemResponse>> items(
            @RequestParam(required = false) Long periodId,
            @RequestParam(required = false) Long buildingId,
            @RequestParam(required = false) Long feeTypeId,
            @RequestParam(required = false) Long apartmentId,
            @RequestParam(required = false) String keyword,
            @RequestParam(required = false) String status) {
        return AuthController.ApiResponse.ok("Collection report items loaded",
                service.items(periodId, buildingId, feeTypeId, apartmentId, keyword, status));
    }
}

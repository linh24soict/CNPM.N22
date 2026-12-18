package com.cnpmn22.backend.controller;

import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.security.access.prepost.PreAuthorize;

import com.cnpmn22.backend.dto.AreaFeeGenerationResponse;
import com.cnpmn22.backend.dto.AreaFeePreviewResponse;
import com.cnpmn22.backend.service.AreaFeeService;

@RestController
@RequestMapping("/api/v1/fee-periods/{periodId}/area-fees")
public class AreaFeeController {
    private final AreaFeeService service;

    public AreaFeeController(AreaFeeService service) {
        this.service = service;
    }

    @PostMapping("/preview")
    @PreAuthorize("hasAnyRole('ADMIN', 'ACCOUNTANT', 'MANAGER')")
    public AuthController.ApiResponse<AreaFeePreviewResponse> preview(@PathVariable long periodId,
            @RequestParam(required = false) Long buildingId) {
        return AuthController.ApiResponse.ok("Area fees previewed", service.preview(periodId, buildingId));
    }

    @PostMapping
    @PreAuthorize("hasAnyRole('ADMIN', 'ACCOUNTANT')")
    public AuthController.ApiResponse<AreaFeeGenerationResponse> generate(@PathVariable long periodId,
            @RequestParam(required = false) Long buildingId) {
        return AuthController.ApiResponse.ok("Area fees generated", service.generate(periodId, buildingId));
    }

}

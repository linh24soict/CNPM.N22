package com.cnpmn22.backend.controller;

import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.security.access.prepost.PreAuthorize;

import com.cnpmn22.backend.dto.AreaFeeGenerationResponse;
import com.cnpmn22.backend.dto.AreaFeePreviewResponse;
import com.cnpmn22.backend.service.AreaFeeService;

@RestController
@RequestMapping("/api/fee-periods/{periodId}/area-fees")
@PreAuthorize("hasAnyRole('ACCOUNTANT', 'ADMIN')")
public class AreaFeeController {
    private final AreaFeeService service;

    public AreaFeeController(AreaFeeService service) {
        this.service = service;
    }

    @PostMapping("/preview")
    public AreaFeePreviewResponse preview(@PathVariable long periodId) {
        return service.preview(periodId);
    }

    @PostMapping
    public AreaFeeGenerationResponse generate(@PathVariable long periodId) {
        return service.generate(periodId);
    }

}

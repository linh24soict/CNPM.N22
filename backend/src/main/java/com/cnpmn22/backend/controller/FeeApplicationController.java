package com.cnpmn22.backend.controller;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import jakarta.validation.Valid;
import com.cnpmn22.backend.dto.FeeApplicationRequest;
import com.cnpmn22.backend.dto.FeeApplicationResponse;
import com.cnpmn22.backend.service.FeeApplicationService;

@RestController
@RequestMapping("/api/v1/fee-configurations/{configurationId}/applications")
@PreAuthorize("hasAnyRole('ACCOUNTANT', 'ADMIN')")
public class FeeApplicationController {
    private final FeeApplicationService service;

    public FeeApplicationController(FeeApplicationService service) {
        this.service = service;
    }

    @PostMapping
    public ResponseEntity<AuthController.ApiResponse<FeeApplicationResponse>> apply(@PathVariable long configurationId,
            @Valid @RequestBody FeeApplicationRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(AuthController.ApiResponse.ok("Fee applied", service.apply(configurationId, request)));
    }
}

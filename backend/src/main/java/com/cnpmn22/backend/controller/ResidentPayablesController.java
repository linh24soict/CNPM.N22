package com.cnpmn22.backend.controller;

import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.oauth2.server.resource.authentication.JwtAuthenticationToken;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.cnpmn22.backend.controller.AuthController.ApiResponse;
import com.cnpmn22.backend.dto.ResidentPayablesResponse;
import com.cnpmn22.backend.service.ResidentPayablesService;

@RestController
@RequestMapping("/api/v1/me/payables")
@PreAuthorize("hasRole('RESIDENT')")
public class ResidentPayablesController {
    private final ResidentPayablesService service;

    public ResidentPayablesController(ResidentPayablesService service) {
        this.service = service;
    }

    @GetMapping
    public ApiResponse<ResidentPayablesResponse> list(@RequestParam(required = false) Long periodId,
            JwtAuthenticationToken authentication) {
        long accountId = Long.parseLong(authentication.getToken().getSubject());
        return ApiResponse.ok("Payables loaded", service.list(accountId, periodId));
    }
}

package com.cnpmn22.backend.controller;

import java.util.List;

import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.oauth2.server.resource.authentication.JwtAuthenticationToken;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.cnpmn22.backend.dto.PaymentEvidenceResponse;
import com.cnpmn22.backend.service.MyPaymentEvidenceService;

@RestController
@RequestMapping("/api/v1/me/payment-evidences")
@PreAuthorize("hasRole('RESIDENT')")
public class MyPaymentEvidenceController {
    private final MyPaymentEvidenceService service;

    public MyPaymentEvidenceController(MyPaymentEvidenceService service) {
        this.service = service;
    }

    @GetMapping
    public AuthController.ApiResponse<List<PaymentEvidenceResponse>> list(
            @RequestParam(required = false) String status, JwtAuthenticationToken authentication) {
        return AuthController.ApiResponse.ok("Payment evidence loaded",
                service.list(accountId(authentication), status));
    }

    @GetMapping("/{evidenceId}")
    public AuthController.ApiResponse<PaymentEvidenceResponse> get(
            @PathVariable long evidenceId, JwtAuthenticationToken authentication) {
        return AuthController.ApiResponse.ok("Payment evidence loaded",
                service.get(accountId(authentication), evidenceId));
    }

    private long accountId(JwtAuthenticationToken authentication) {
        return Long.parseLong(authentication.getToken().getSubject());
    }
}
package com.cnpmn22.backend.controller;

import java.util.List;
import java.util.Map;

import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.oauth2.server.resource.authentication.JwtAuthenticationToken;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.cnpmn22.backend.dto.PaymentEvidenceRequest;
import com.cnpmn22.backend.dto.PaymentEvidenceResponse;
import com.cnpmn22.backend.dto.PaymentReconciliationDetailResponse;
import com.cnpmn22.backend.dto.PaymentReconciliationRequest;
import com.cnpmn22.backend.dto.PaymentReconciliationResponse;
import com.cnpmn22.backend.dto.PaymentRejectionRequest;
import com.cnpmn22.backend.service.PaymentReconciliationService;

import jakarta.validation.Valid;

@RestController
@RequestMapping("/api/v1")
public class PaymentReconciliationController {
    private final PaymentReconciliationService service;

    public PaymentReconciliationController(PaymentReconciliationService service) {
        this.service = service;
    }

    @PostMapping("/me/payment-evidences")
    @PreAuthorize("hasRole('RESIDENT')")
    public ResponseEntity<AuthController.ApiResponse<PaymentEvidenceResponse>> submit(
            @Valid @RequestBody PaymentEvidenceRequest request, JwtAuthenticationToken authentication) {
        var response = service.submit(request, accountId(authentication));
        return ResponseEntity.status(201).body(AuthController.ApiResponse.ok("Payment evidence submitted", response));
    }

    @GetMapping("/me/payment-evidences")
    @PreAuthorize("hasRole('RESIDENT')")
    public AuthController.ApiResponse<List<PaymentEvidenceResponse>> mine(JwtAuthenticationToken authentication) {
        return AuthController.ApiResponse.ok("Your payment evidence loaded",
                service.submittedByResident(accountId(authentication)));
    }

    @GetMapping("/accounting/payment-reconciliations")
    @PreAuthorize("hasAnyRole('ADMIN', 'ACCOUNTANT')")
    public AuthController.ApiResponse<List<PaymentEvidenceResponse>> pending() {
        return AuthController.ApiResponse.ok("Pending payment evidence loaded", service.pending());
    }

    @GetMapping("/accounting/payment-reconciliations/{evidenceId}")
    @PreAuthorize("hasAnyRole('ADMIN', 'ACCOUNTANT')")
    public AuthController.ApiResponse<PaymentReconciliationDetailResponse> detail(@PathVariable long evidenceId) {
        return AuthController.ApiResponse.ok("Payment reconciliation loaded", service.detail(evidenceId));
    }

    @PostMapping("/accounting/payment-reconciliations/{evidenceId}/confirm")
    @PreAuthorize("hasAnyRole('ADMIN', 'ACCOUNTANT')")
    public AuthController.ApiResponse<PaymentReconciliationResponse> confirm(@PathVariable long evidenceId,
            @Valid @RequestBody PaymentReconciliationRequest request, JwtAuthenticationToken authentication) {
        return AuthController.ApiResponse.ok("Payment reconciled and receipt issued",
                service.confirm(evidenceId, request, accountId(authentication)));
    }

    @PostMapping("/accounting/payment-reconciliations/{evidenceId}/reject")
    @PreAuthorize("hasAnyRole('ADMIN', 'ACCOUNTANT')")
    public AuthController.ApiResponse<Map<String, Boolean>> reject(@PathVariable long evidenceId,
            @Valid @RequestBody PaymentRejectionRequest request, JwtAuthenticationToken authentication) {
        service.reject(evidenceId, request.reason(), accountId(authentication));
        return AuthController.ApiResponse.ok("Payment evidence rejected", Map.of("rejected", true));
    }

    @GetMapping(value = "/receipts/{receiptNumber}", produces = MediaType.TEXT_HTML_VALUE)
    @PreAuthorize("hasAnyRole('ADMIN', 'ACCOUNTANT', 'RESIDENT')")
    public ResponseEntity<String> receipt(@PathVariable String receiptNumber,
            JwtAuthenticationToken authentication) {
        boolean accountant = authentication.getAuthorities().stream()
                .anyMatch(authority -> authority.getAuthority().equals("ROLE_ADMIN")
                        || authority.getAuthority().equals("ROLE_ACCOUNTANT"));
        String html = service.receiptHtml(receiptNumber, accountId(authentication), accountant);
        return ResponseEntity.ok().contentType(MediaType.TEXT_HTML).header(HttpHeaders.CONTENT_DISPOSITION,
                "inline; filename=\"bien-nhan.html\"").body(html);
    }

    private long accountId(JwtAuthenticationToken authentication) {
        return Long.parseLong(authentication.getToken().getSubject());
    }
}

package com.cnpmn22.backend.controller;

import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.oauth2.server.resource.authentication.JwtAuthenticationToken;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import jakarta.validation.Valid;
import com.cnpmn22.backend.dto.VoluntaryCampaignRequest;
import com.cnpmn22.backend.dto.VoluntaryCampaignResponse;
import com.cnpmn22.backend.dto.VoluntaryContributionRequest;
import com.cnpmn22.backend.dto.VoluntaryContributionResponse;
import com.cnpmn22.backend.service.VoluntaryCampaignService;

@RestController
@RequestMapping("/api/v1/voluntary-campaigns")
public class VoluntaryCampaignController {
    private final VoluntaryCampaignService service;

    public VoluntaryCampaignController(VoluntaryCampaignService service) {
        this.service = service;
    }

    @GetMapping
    @PreAuthorize("hasAnyRole('ADMIN', 'ACCOUNTANT', 'MANAGER', 'RESIDENT')")
    public AuthController.ApiResponse<List<VoluntaryCampaignResponse>> list() {
        return AuthController.ApiResponse.ok("Voluntary campaigns loaded", service.list());
    }

    @GetMapping("/{campaignId}")
    @PreAuthorize("hasAnyRole('ADMIN', 'ACCOUNTANT', 'MANAGER', 'RESIDENT')")
    public AuthController.ApiResponse<VoluntaryCampaignResponse> get(@PathVariable long campaignId) {
        return AuthController.ApiResponse.ok("Voluntary campaign loaded", service.get(campaignId));
    }

    @PostMapping
    @PreAuthorize("hasAnyRole('ADMIN', 'ACCOUNTANT', 'MANAGER')")
    public ResponseEntity<AuthController.ApiResponse<VoluntaryCampaignResponse>> create(
            @Valid @RequestBody VoluntaryCampaignRequest request, JwtAuthenticationToken authentication) {
        var response = service.create(request, accountId(authentication));
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(AuthController.ApiResponse.ok("Voluntary campaign created", response));
    }

    @PostMapping("/{campaignId}/contributions")
    @PreAuthorize("hasAnyRole('ADMIN', 'ACCOUNTANT', 'MANAGER')")
    public ResponseEntity<AuthController.ApiResponse<VoluntaryContributionResponse>> record(
            @PathVariable long campaignId, @Valid @RequestBody VoluntaryContributionRequest request,
            JwtAuthenticationToken authentication) {
        var response = service.register(campaignId, request, accountId(authentication), false);
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(AuthController.ApiResponse.ok("Contribution recorded", response));
    }

    @PostMapping("/{campaignId}/close")
    @PreAuthorize("hasAnyRole('ADMIN', 'ACCOUNTANT', 'MANAGER')")
    public AuthController.ApiResponse<VoluntaryCampaignResponse> close(@PathVariable long campaignId) {
        return AuthController.ApiResponse.ok("Voluntary campaign closed", service.close(campaignId));
    }

    @GetMapping("/{campaignId}/contributions")
    @PreAuthorize("hasAnyRole('ADMIN', 'ACCOUNTANT', 'MANAGER')")
    public AuthController.ApiResponse<List<VoluntaryContributionResponse>> contributions(
            @PathVariable long campaignId) {
        return AuthController.ApiResponse.ok("Contributions loaded", service.listContributions(campaignId));
    }

    private long accountId(JwtAuthenticationToken authentication) {
        return Long.parseLong(authentication.getToken().getSubject());
    }
}

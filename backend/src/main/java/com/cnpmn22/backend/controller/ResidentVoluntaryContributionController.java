package com.cnpmn22.backend.controller;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.oauth2.server.resource.authentication.JwtAuthenticationToken;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import jakarta.validation.Valid;
import com.cnpmn22.backend.dto.VoluntaryContributionRequest;
import com.cnpmn22.backend.dto.VoluntaryContributionResponse;
import com.cnpmn22.backend.service.VoluntaryCampaignService;

@RestController
@RequestMapping("/api/v1/me/voluntary-campaigns")
@PreAuthorize("hasRole('RESIDENT')")
public class ResidentVoluntaryContributionController {
    private final VoluntaryCampaignService service;

    public ResidentVoluntaryContributionController(VoluntaryCampaignService service) {
        this.service = service;
    }

    @PostMapping("/{campaignId}/contributions")
    public ResponseEntity<AuthController.ApiResponse<VoluntaryContributionResponse>> register(
            @PathVariable long campaignId, @Valid @RequestBody VoluntaryContributionRequest request,
            JwtAuthenticationToken authentication) {
        long accountId = Long.parseLong(authentication.getToken().getSubject());
        var response = service.register(campaignId, request, accountId, true);
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(AuthController.ApiResponse.ok("Contribution registered", response));
    }
}

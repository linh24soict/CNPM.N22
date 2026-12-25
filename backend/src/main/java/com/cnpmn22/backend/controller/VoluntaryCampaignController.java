package com.cnpmn22.backend.controller;

import com.cnpmn22.backend.controller.AuthController.ApiResponse;
import com.cnpmn22.backend.repository.VoluntaryCampaignRepository;
import com.cnpmn22.backend.repository.VoluntaryCampaignRepository.Campaign;
import jakarta.validation.constraints.Positive;
import java.util.List;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.oauth2.server.resource.authentication.JwtAuthenticationToken;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/me/voluntary-campaigns")
@PreAuthorize("hasRole('RESIDENT')")
public class VoluntaryCampaignController {
    private final VoluntaryCampaignRepository campaigns;

    public VoluntaryCampaignController(VoluntaryCampaignRepository campaigns) {
        this.campaigns = campaigns;
    }

    @GetMapping
    public ApiResponse<List<Campaign>> list(@RequestParam @Positive long apartmentId, JwtAuthenticationToken auth) {
        long accountId = Long.parseLong(auth.getToken().getSubject());
        return ApiResponse.ok("Voluntary campaigns loaded", campaigns.findOpen(accountId, apartmentId));
    }
}

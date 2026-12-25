package com.cnpmn22.backend.controller;

import java.util.List;
import java.util.Map;

import jakarta.validation.constraints.Positive;

import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.oauth2.server.resource.authentication.JwtAuthenticationToken;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.cnpmn22.backend.service.ParkingService;

@RestController
@Validated
@RequestMapping("/api/v1/me")
@PreAuthorize("hasRole('RESIDENT')")
public class ResidentParkingController {
    private final ParkingService service;

    public ResidentParkingController(ParkingService service) {
        this.service = service;
    }

    @GetMapping("/parking-registrations")
    public AuthController.ApiResponse<List<Map<String, Object>>> myParkingRegistrations(
            JwtAuthenticationToken auth,
            @RequestParam(required = false) @Positive Long apartmentId) {
        long accountId = Long.parseLong(auth.getToken().getSubject());
        return AuthController.ApiResponse.ok(
                "My parking registrations loaded",
                service.myRegistrations(accountId, apartmentId));
    }
}

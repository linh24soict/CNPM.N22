package com.cnpmn22.backend.controller;

import java.util.List;
import java.math.BigDecimal;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.security.oauth2.server.resource.authentication.JwtAuthenticationToken;

import jakarta.validation.Valid;
import com.cnpmn22.backend.dto.FeeCategoryRequest;
import com.cnpmn22.backend.dto.FeeCategoryResponse;
import com.cnpmn22.backend.dto.FeeCategoryUpdateRequest;
import com.cnpmn22.backend.dto.FeeConfigurationResponse;
import com.cnpmn22.backend.dto.FeeConfigurationRequest;
import com.cnpmn22.backend.service.FeeCategoryService;

@RestController
@RequestMapping("/api/v1/fee-categories")
public class FeeCategoryController {
    private final FeeCategoryService service;

    public FeeCategoryController(FeeCategoryService service) {
        this.service = service;
    }

    @GetMapping
<<<<<<< HEAD
    @PreAuthorize("hasAnyRole('ADMIN', 'ACCOUNTANT', 'MANAGER', 'RESIDENT')")
    public AuthController.ApiResponse<List<FeeCategoryResponse>> list(JwtAuthenticationToken authentication) {
        List<FeeCategoryResponse> categories = isResidentOnly(authentication)
                ? service.listActiveVoluntaryCategories() : service.list();
        return AuthController.ApiResponse.ok("Fee categories loaded", categories);
=======
    @PreAuthorize("hasAnyRole('ADMIN', 'ACCOUNTANT', 'MANAGER')")
    public AuthController.ApiResponse<List<FeeCategoryResponse>> list(
            @RequestParam(required = false) String keyword) {
        return AuthController.ApiResponse.ok("Fee categories loaded", service.list(keyword));
>>>>>>> origin/develop
    }

    @GetMapping("/{id}")
    @PreAuthorize("hasAnyRole('ADMIN', 'ACCOUNTANT', 'MANAGER')")
    public AuthController.ApiResponse<FeeCategoryResponse> get(@PathVariable long id) {
        return AuthController.ApiResponse.ok("Fee category loaded", service.get(id));
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasAnyRole('ADMIN', 'ACCOUNTANT')")
    public AuthController.ApiResponse<FeeCategoryResponse> update(@PathVariable long id,
            @Valid @RequestBody FeeCategoryUpdateRequest request) {
        return AuthController.ApiResponse.ok("Fee category updated", service.update(id, request));
    }

    @GetMapping("/{id}/configurations")
    @PreAuthorize("hasAnyRole('ADMIN', 'ACCOUNTANT', 'MANAGER', 'RESIDENT')")
    public AuthController.ApiResponse<List<FeeConfigurationResponse>> configurations(@PathVariable long id,
            JwtAuthenticationToken authentication) {
        List<FeeConfigurationResponse> configurations = isResidentOnly(authentication)
                ? service.listActiveVoluntaryConfigurations(id) : service.listConfigurations(id);
        return AuthController.ApiResponse.ok("Fee configurations loaded", configurations);
    }

    @PostMapping("/{id}/configurations")
    @PreAuthorize("hasAnyRole('ADMIN', 'ACCOUNTANT')")
    public ResponseEntity<AuthController.ApiResponse<FeeConfigurationResponse>> createConfiguration(@PathVariable long id,
            @Valid @RequestBody FeeConfigurationRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(AuthController.ApiResponse.ok(
                "Fee configuration created", service.createConfiguration(id, request)));
    }

    @PostMapping
    @PreAuthorize("hasAnyRole('ADMIN', 'ACCOUNTANT')")
    public ResponseEntity<AuthController.ApiResponse<FeeCategoryResponse>> create(
            @Valid @RequestBody FeeCategoryRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(AuthController.ApiResponse.ok("Fee category created", service.create(request)));
    }

    @PostMapping("/{id}/registrations")
    @PreAuthorize("hasAnyRole('RESIDENT', 'ACCOUNTANT', 'ADMIN')")
    public ResponseEntity<AuthController.ApiResponse<java.util.Map<String, Object>>> register(
            @PathVariable long id, @Valid @RequestBody VoluntaryRegistrationRequest request,
            JwtAuthenticationToken authentication) {
        long accountId = Long.parseLong(authentication.getToken().getSubject());
        boolean staffRecorded = hasRole(authentication, "ACCOUNTANT") || hasRole(authentication, "ADMIN");
        var result = service.registerVoluntary(id, request.configurationId(), request.periodId(),
                request.apartmentId(), request.amount(), accountId, staffRecorded);
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(AuthController.ApiResponse.ok("Voluntary fee registered", result));
    }

    private boolean isResidentOnly(JwtAuthenticationToken authentication) {
        return hasRole(authentication, "RESIDENT") && !hasRole(authentication, "ADMIN")
                && !hasRole(authentication, "ACCOUNTANT") && !hasRole(authentication, "MANAGER");
    }

    private boolean hasRole(JwtAuthenticationToken authentication, String role) {
        return authentication.getAuthorities().stream()
                .anyMatch(authority -> authority.getAuthority().equals("ROLE_" + role));
    }

    public record VoluntaryRegistrationRequest(
            @jakarta.validation.constraints.Positive long configurationId,
            @jakarta.validation.constraints.Positive long periodId,
            @jakarta.validation.constraints.Positive long apartmentId,
            @jakarta.validation.constraints.DecimalMin("0.01") BigDecimal amount) {}
}

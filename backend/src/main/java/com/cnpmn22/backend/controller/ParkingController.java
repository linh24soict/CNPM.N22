package com.cnpmn22.backend.controller;

import java.time.LocalDate;
import java.util.List;
import java.util.Map;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.Size;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.cnpmn22.backend.service.ParkingService;

@RestController
@Validated
@RequestMapping("/api/v1/parking")
@PreAuthorize("hasAnyRole('ADMIN', 'MANAGER', 'ACCOUNTANT')")
public class ParkingController {
    private final ParkingService service;

    public ParkingController(ParkingService service) {
        this.service = service;
    }

    public record RegisterRequest(@NotNull Long apartmentId, @NotNull Long vehicleTypeId,
            @NotBlank @Size(max = 30) String plate, @Size(max = 255) String description,
            @NotNull LocalDate startDate) {}

    public record EndRequest(@NotNull LocalDate endDate) {}

    @GetMapping("/vehicle-types")
    public AuthController.ApiResponse<List<Map<String, Object>>> vehicleTypes() {
        return AuthController.ApiResponse.ok("Vehicle types loaded", service.vehicleTypes());
    }

    @GetMapping("/registrations")
    public AuthController.ApiResponse<List<Map<String, Object>>> registrations(
            @RequestParam(defaultValue = "ACTIVE") String status,
            @RequestParam(required = false) Long vehicleTypeId,
            @RequestParam(required = false) String keyword) {
        return AuthController.ApiResponse.ok("Registrations loaded",
                service.registrations(status, vehicleTypeId, keyword));
    }

    @GetMapping("/fee-summary")
    public AuthController.ApiResponse<List<Map<String, Object>>> feeSummary() {
        return AuthController.ApiResponse.ok("Parking fee summary loaded", service.feeSummary());
    }

    @PostMapping("/periods/{periodId}/fees")
    @PreAuthorize("hasAnyRole('ADMIN', 'ACCOUNTANT')")
    public AuthController.ApiResponse<ParkingService.ParkingFeeResult> generateFees(
            @PathVariable @Positive long periodId, @RequestParam(required = false) @Positive Long buildingId) {
        return AuthController.ApiResponse.ok("Parking fees generated", service.generateFees(periodId, buildingId));
    }

    @PostMapping("/registrations")
    @PreAuthorize("hasAnyRole('ADMIN', 'MANAGER')")
    public ResponseEntity<AuthController.ApiResponse<Map<String, Object>>> register(
            @Valid @RequestBody RegisterRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(AuthController.ApiResponse.ok("Vehicle registered",
                service.register(request.apartmentId(), request.vehicleTypeId(), request.plate(),
                        request.description(), request.startDate())));
    }

    @PostMapping("/registrations/{id}/end")
    @PreAuthorize("hasAnyRole('ADMIN', 'MANAGER')")
    public AuthController.ApiResponse<Map<String, Object>> end(@PathVariable long id,
            @Valid @RequestBody EndRequest request) {
        return AuthController.ApiResponse.ok("Registration ended", service.end(id, request.endDate()));
    }
}

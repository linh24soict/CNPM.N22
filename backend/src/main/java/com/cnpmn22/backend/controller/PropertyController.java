package com.cnpmn22.backend.controller;

import com.cnpmn22.backend.controller.AuthController.ApiResponse;
import com.cnpmn22.backend.repository.PropertyRepository.Apartment;
import com.cnpmn22.backend.repository.PropertyRepository.Building;
import com.cnpmn22.backend.service.PropertyService;
import com.cnpmn22.backend.service.PropertyService.*;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.Size;
import java.util.Set;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.oauth2.server.resource.authentication.JwtAuthenticationToken;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/v1")
public class PropertyController {
    private static final String READ = "hasAnyRole('ADMIN','MANAGER','ACCOUNTANT')";
    private static final String APARTMENT_READ = "hasAnyRole('ADMIN','MANAGER','ACCOUNTANT','RESIDENT')";
    private static final String WRITE = "hasAnyRole('ADMIN','MANAGER')";
    private static final String ADMIN = "hasRole('ADMIN')";
    private static final Set<String> STAFF = Set.of("ROLE_ADMIN", "ROLE_MANAGER", "ROLE_ACCOUNTANT");
    private final PropertyService properties;

    public PropertyController(PropertyService properties) {
        this.properties = properties;
    }

    @GetMapping("/buildings")
    @PreAuthorize(READ)
    public ApiResponse<Page<Building>> buildings(@RequestParam(defaultValue = "") @Size(max = 100) String keyword,
            @RequestParam(defaultValue = "1") @Min(1) @Max(1000000) int page,
            @RequestParam(defaultValue = "20") @Min(1) @Max(100) int size) {
        return ApiResponse.ok("Buildings loaded", properties.buildings(keyword, page, size));
    }

    @GetMapping("/buildings/{id}")
    @PreAuthorize(READ)
    public ApiResponse<Building> building(@PathVariable @Positive long id) {
        return ApiResponse.ok("Building loaded", properties.building(id));
    }

    @PostMapping("/buildings")
    @PreAuthorize(WRITE)
    @ResponseStatus(HttpStatus.CREATED)
    public ApiResponse<Building> createBuilding(@Valid @RequestBody BuildingCreate request) {
        return ApiResponse.ok("Building created", properties.createBuilding(request));
    }

    @PutMapping("/buildings/{id}")
    @PreAuthorize(WRITE)
    public ApiResponse<Building> updateBuilding(@PathVariable @Positive long id,
            @Valid @RequestBody BuildingUpdate request) {
        return ApiResponse.ok("Building updated", properties.updateBuilding(id, request));
    }

    @DeleteMapping("/buildings/{id}")
    @PreAuthorize(ADMIN)
    public ApiResponse<Deleted> deleteBuilding(@PathVariable @Positive long id) {
        return ApiResponse.ok("Building deleted", properties.deleteBuilding(id));
    }

    @GetMapping("/apartments")
    @PreAuthorize(APARTMENT_READ)
    public ApiResponse<Page<Apartment>> apartments(@RequestParam(defaultValue = "") @Size(max = 100) String keyword,
            @RequestParam(required = false) @Positive Long buildingId,
            @RequestParam(required = false) @Positive Integer floor,
            @RequestParam(required = false) ApartmentStatus status,
            @RequestParam(defaultValue = "1") @Min(1) @Max(1000000) int page,
            @RequestParam(defaultValue = "20") @Min(1) @Max(100) int size,
            JwtAuthenticationToken authentication) {
        Long scopedAccountId = isStaff(authentication) ? null : accountId(authentication);
        return ApiResponse.ok("Apartments loaded",
                properties.apartments(keyword, buildingId, floor, status, page, size, scopedAccountId));
    }

    @GetMapping("/apartments/{id}")
    @PreAuthorize(APARTMENT_READ)
    public ApiResponse<ApartmentDetails> apartment(@PathVariable @Positive long id,
            JwtAuthenticationToken authentication) {
        return ApiResponse.ok("Apartment loaded",
                properties.apartmentDetails(id, accountId(authentication), isStaff(authentication)));
    }

    @PostMapping("/apartments")
    @PreAuthorize(WRITE)
    @ResponseStatus(HttpStatus.CREATED)
    public ApiResponse<Apartment> createApartment(@Valid @RequestBody ApartmentCreate request) {
        return ApiResponse.ok("Apartment created", properties.createApartment(request));
    }

    @PutMapping("/apartments/{id}")
    @PreAuthorize(WRITE)
    public ApiResponse<Apartment> updateApartment(@PathVariable @Positive long id,
            @Valid @RequestBody ApartmentUpdate request) {
        return ApiResponse.ok("Apartment updated", properties.updateApartment(id, request));
    }

    @DeleteMapping("/apartments/{id}")
    @PreAuthorize(ADMIN)
    public ApiResponse<Deleted> deleteApartment(@PathVariable @Positive long id) {
        return ApiResponse.ok("Apartment deleted", properties.deleteApartment(id));
    }
    private static long accountId(JwtAuthenticationToken authentication) {
        return Long.parseLong(authentication.getToken().getSubject());
    }

    private static boolean isStaff(JwtAuthenticationToken authentication) {
        return authentication.getAuthorities().stream().anyMatch(role -> STAFF.contains(role.getAuthority()));
    }
}

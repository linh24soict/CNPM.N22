package com.cnpmn22.backend.controller;

import com.cnpmn22.backend.controller.AuthController.ApiResponse;
import com.cnpmn22.backend.repository.ResidencyRepository.Event;
import com.cnpmn22.backend.repository.ResidencyRepository.Household;
import com.cnpmn22.backend.repository.ResidencyRepository.Profile;
import com.cnpmn22.backend.repository.ResidencyRepository.Ownership;
import com.cnpmn22.backend.service.PropertyService.Page;
import com.cnpmn22.backend.service.ResidencyService;
import com.cnpmn22.backend.service.ResidencyService.ChangeRequest;
import com.cnpmn22.backend.service.ResidencyService.ChangeResult;
import com.cnpmn22.backend.service.ResidencyService.ChangeType;
import com.cnpmn22.backend.service.ResidencyService.CreateResident;
import com.cnpmn22.backend.service.ResidencyService.CreateOwnership;
import com.cnpmn22.backend.service.ResidencyService.EndOwnership;
import com.cnpmn22.backend.service.ResidencyService.Deleted;
import com.cnpmn22.backend.service.ResidencyService.HouseholdDetails;
import com.cnpmn22.backend.service.ResidencyService.HouseholdMoveOut;
import com.cnpmn22.backend.service.ResidencyService.ProfileStatus;
import com.cnpmn22.backend.service.ResidencyService.UpdateResident;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.Size;
import java.time.LocalDate;
import java.util.List;
import java.util.Set;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.oauth2.server.resource.authentication.JwtAuthenticationToken;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/v1")
public class ResidencyController {
    private static final String STAFF = "hasAnyRole('ADMIN','MANAGER','ACCOUNTANT')";
    private static final String WRITE = "hasAnyRole('ADMIN','MANAGER')";
    private static final String OWN_OR_STAFF = "hasAnyRole('ADMIN','MANAGER','ACCOUNTANT','RESIDENT')";
    private static final Set<String> STAFF_AUTHORITIES = Set.of("ROLE_ADMIN","ROLE_MANAGER","ROLE_ACCOUNTANT");
    private final ResidencyService residency;

    public record Items<T>(List<T> items) {}

    public ResidencyController(ResidencyService residency) {
        this.residency = residency;
    }

    @GetMapping("/apartments/{apartmentId}/owners")
    @PreAuthorize(WRITE)
    public ApiResponse<Items<Ownership>> owners(@PathVariable @Positive long apartmentId,
            @RequestParam(required = false) LocalDate asOf) {
        return ApiResponse.ok("Ownership loaded", new Items<>(residency.owners(apartmentId, asOf)));
    }

    @GetMapping("/apartments/{apartmentId}/owners/{ownershipId}")
    @PreAuthorize(WRITE)
    public ApiResponse<Ownership> ownership(@PathVariable @Positive long apartmentId,
            @PathVariable @Positive long ownershipId) {
        return ApiResponse.ok("Ownership loaded", residency.ownership(apartmentId, ownershipId));
    }

    @PostMapping("/apartments/{apartmentId}/owners")
    @PreAuthorize(WRITE)
    @ResponseStatus(HttpStatus.CREATED)
    public ApiResponse<Ownership> createOwnership(@PathVariable @Positive long apartmentId,
            @Valid @RequestBody CreateOwnership input) {
        return ApiResponse.ok("Ownership recorded", residency.createOwnership(apartmentId, input));
    }

    @PatchMapping("/apartments/{apartmentId}/owners/{ownershipId}")
    @PreAuthorize(WRITE)
    public ApiResponse<Ownership> endOwnership(@PathVariable @Positive long apartmentId,
            @PathVariable @Positive long ownershipId, @Valid @RequestBody EndOwnership input) {
        return ApiResponse.ok("Ownership ended", residency.endOwnership(apartmentId, ownershipId, input));
    }

    @GetMapping("/residents")
    @PreAuthorize(STAFF)
    public ApiResponse<Page<Profile>> residents(
            @RequestParam(defaultValue="") @Size(max=100) String keyword,
            @RequestParam(required=false) @Positive Long buildingId,
            @RequestParam(required=false) @Positive Long apartmentId,
            @RequestParam(required=false) ProfileStatus status,
            @RequestParam(defaultValue="1") @Min(1) @Max(1000000) int page,
            @RequestParam(defaultValue="20") @Min(1) @Max(100) int size) {
        return ApiResponse.ok("Residents loaded",residency.profiles(keyword,buildingId,apartmentId,status,page,size));
    }

    @GetMapping("/residents/{id}")
    @PreAuthorize(OWN_OR_STAFF)
    public ApiResponse<Profile> resident(@PathVariable @Positive long id,JwtAuthenticationToken auth) {
        return ApiResponse.ok("Resident loaded",residency.profile(id,scope(auth)));
    }

    @PostMapping("/residents")
    @PreAuthorize(WRITE)
    @ResponseStatus(HttpStatus.CREATED)
    public ApiResponse<Profile> create(@Valid @RequestBody CreateResident input,JwtAuthenticationToken auth) {
        return ApiResponse.ok("Resident registered",residency.create(input,accountId(auth)));
    }

    @PatchMapping("/residents/{id}")
    @PreAuthorize(WRITE)
    public ApiResponse<Profile> update(@PathVariable @Positive long id,@Valid @RequestBody UpdateResident input,
            JwtAuthenticationToken auth) {
        return ApiResponse.ok("Resident updated",residency.update(id,input,accountId(auth)));
    }

    @DeleteMapping("/residents/{id}")
    @PreAuthorize(WRITE)
    public ApiResponse<Deleted> delete(@PathVariable @Positive long id) {
        return ApiResponse.ok("Resident archived",residency.delete(id));
    }

    @GetMapping("/households")
    @PreAuthorize(STAFF)
    public ApiResponse<Items<Household>> households(@RequestParam(required=false) @Positive Long apartmentId,
            @RequestParam(defaultValue="1") @Min(1) @Max(1000000) int page,
            @RequestParam(defaultValue="20") @Min(1) @Max(100) int size) {
        return ApiResponse.ok("Households loaded",new Items<>(residency.households(apartmentId,page,size)));
    }

    @GetMapping("/households/{id}")
    @PreAuthorize(STAFF)
    public ApiResponse<HouseholdDetails> household(@PathVariable @Positive long id) {
        return ApiResponse.ok("Household loaded",residency.householdDetails(id));
    }

    @PostMapping("/households/{id}/move-out")
    @PreAuthorize(WRITE)
    @ResponseStatus(HttpStatus.CREATED)
    public ApiResponse<Items<String>> moveOut(@PathVariable @Positive long id,
            @Valid @RequestBody HouseholdMoveOut input,JwtAuthenticationToken auth) {
        return ApiResponse.ok("Household move-out recorded",new Items<>(residency.moveOutHousehold(id,input,accountId(auth))));
    }

    @PostMapping("/residency-changes")
    @PreAuthorize(WRITE)
    @ResponseStatus(HttpStatus.CREATED)
    public ApiResponse<ChangeResult> change(@Valid @RequestBody ChangeRequest input,JwtAuthenticationToken auth) {
        return ApiResponse.ok("Residency change recorded",residency.change(input,accountId(auth)));
    }

    @GetMapping("/residency-changes")
    @PreAuthorize(STAFF)
    public ApiResponse<Items<Event>> history(
            @RequestParam(required=false) @Positive Long residentId,
            @RequestParam(required=false) @Positive Long householdId,
            @RequestParam(required=false) @Positive Long apartmentId,
            @RequestParam(required=false) ChangeType changeType,
            @RequestParam(required=false) LocalDate from,
            @RequestParam(required=false) LocalDate to,
            @RequestParam(defaultValue="1") @Min(1) @Max(1000000) int page,
            @RequestParam(defaultValue="20") @Min(1) @Max(100) int size) {
        return ApiResponse.ok("Residency history loaded",
                new Items<>(residency.history(residentId,householdId,apartmentId,changeType,from,to,page,size,null)));
    }

    @GetMapping("/residents/{id}/residency-changes")
    @PreAuthorize(OWN_OR_STAFF)
    public ApiResponse<Items<Event>> residentHistory(@PathVariable @Positive long id,
            @RequestParam(defaultValue="1") @Min(1) @Max(1000000) int page,
            @RequestParam(defaultValue="20") @Min(1) @Max(100) int size,JwtAuthenticationToken auth) {
        Long account=scope(auth);
        residency.profile(id,account);
        return ApiResponse.ok("Residency history loaded",
                new Items<>(residency.history(id,null,null,null,null,null,page,size,account)));
    }

    private static Long scope(JwtAuthenticationToken auth) {
        return auth.getAuthorities().stream().anyMatch(a->STAFF_AUTHORITIES.contains(a.getAuthority()))
                ? null : accountId(auth);
    }

    private static long accountId(JwtAuthenticationToken auth) {
        return Long.parseLong(auth.getToken().getSubject());
    }
}

package com.cnpmn22.backend.controller;

import com.cnpmn22.backend.controller.AuthController.ApiResponse;
import com.cnpmn22.backend.service.AccountManagementService;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import java.util.Set;
import org.springframework.http.CacheControl;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.oauth2.server.resource.authentication.JwtAuthenticationToken;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/v1/users")
public class AccountManagementController {
    public record CreateRequest(
            @NotBlank @Pattern(regexp = "[A-Za-z0-9_]{3,50}") String username,
            @Size(min = 8, max = 64) String password,
            @Positive Long personId,
            @NotNull AccountManagementService.Role role,
            @Size(max = 100) Set<@NotNull @Positive Long> apartmentIds) {}

    public record PasswordRequest(@NotBlank @Size(max = 72) String oldPassword,
            @NotBlank @Size(min = 8, max = 64) String newPassword,
            @NotBlank @Size(min = 8, max = 64) String confirmPassword) {}

    public record UpdateRequest(@Positive Long personId, @NotNull AccountManagementService.Role role,
            @NotNull @Size(max = 100) Set<@NotNull @Positive Long> apartmentIds) {}

    public record StatusRequest(@NotNull Boolean active) {}

    private final AccountManagementService accounts;

    public AccountManagementController(AccountManagementService accounts) {
        this.accounts = accounts;
    }

    @PostMapping
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<ApiResponse<AccountManagementService.CreatedAccount>> create(
            @Valid @RequestBody CreateRequest request) {
        var created = accounts.create(request.username(), request.password(), request.personId(), request.role(),
                request.apartmentIds() == null ? Set.of() : request.apartmentIds());
        return ResponseEntity.status(HttpStatus.CREATED).cacheControl(CacheControl.noStore())
                .body(ApiResponse.ok("Account created", created));
    }

    @PutMapping("/change-password")
    public ApiResponse<AccountManagementService.PasswordChange> changePassword(
            @Valid @RequestBody PasswordRequest request, JwtAuthenticationToken authentication) {
        long accountId = actorId(authentication);
        return ApiResponse.ok("Password changed",
                accounts.changePassword(accountId, request.oldPassword(), request.newPassword(), request.confirmPassword()));
    }
    @GetMapping
    @PreAuthorize("hasRole('ADMIN')")
        public ApiResponse<AccountManagementService.AccountPage> list(
            @RequestParam(defaultValue = "1") @Min(1) @Max(1000000) int page,
            @RequestParam(defaultValue = "50") @Min(1) @Max(100) int size,
            @RequestParam(required = false) @Pattern(regexp = "(?i)ACTIVE|INACTIVE") String status) {
        Boolean active = status == null ? null : "ACTIVE".equalsIgnoreCase(status);
        return ApiResponse.ok("Accounts loaded", accounts.list(page, size, active));
    }

    @PutMapping("/{accountId}")
    @PreAuthorize("hasRole('ADMIN')")
    public ApiResponse<AccountManagementService.AccountRow> update(@PathVariable @Positive long accountId,
            @Valid @RequestBody UpdateRequest request, JwtAuthenticationToken authentication) {
        return ApiResponse.ok("Account updated", accounts.update(actorId(authentication), accountId,
                request.personId(), request.role(), request.apartmentIds()));
    }

    @PatchMapping("/{accountId}/status")
    @PreAuthorize("hasRole('ADMIN')")
    public ApiResponse<AccountManagementService.AccountStatus> status(@PathVariable @Positive long accountId,
            @Valid @RequestBody StatusRequest request, JwtAuthenticationToken authentication) {
        return ApiResponse.ok("Account status updated",
                accounts.setStatus(actorId(authentication), accountId, request.active()));
    }

    @PostMapping("/{accountId}/reset-password")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<ApiResponse<AccountManagementService.PasswordReset>> reset(
            @PathVariable @Positive long accountId, JwtAuthenticationToken authentication) {
        return ResponseEntity.ok().cacheControl(CacheControl.noStore())
                .body(ApiResponse.ok("Password reset", accounts.resetPassword(actorId(authentication), accountId)));
    }

    private static long actorId(JwtAuthenticationToken authentication) {
        return Long.parseLong(authentication.getToken().getSubject());
    }
}

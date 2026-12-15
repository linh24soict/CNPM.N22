package com.cnpmn22.backend.controller;

import com.cnpmn22.backend.controller.AuthController.ApiResponse;
import com.cnpmn22.backend.service.AccountManagementService;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.oauth2.server.resource.authentication.JwtAuthenticationToken;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/v1/users")
public class AccountManagementController {
    public record CreateRequest(
            @NotBlank @Pattern(regexp = "[A-Za-z0-9_]{3,50}") String username,
            @NotBlank @Size(min = 8, max = 64) String password,
            @NotBlank @Size(min = 2, max = 100) String fullName,
            @NotBlank @Email @Size(max = 150) String email,
            @Pattern(regexp = "[0-9]{10,11}") String phone,
            @NotNull AccountManagementService.Role role,
            @Pattern(regexp = "[1-9][0-9]{0,18}") String residentId) {}

    public record PasswordRequest(@NotBlank @Size(max = 72) String oldPassword,
            @NotBlank @Size(min = 8, max = 64) String newPassword,
            @NotBlank @Size(min = 8, max = 64) String confirmPassword) {}

    private final AccountManagementService accounts;

    public AccountManagementController(AccountManagementService accounts) {
        this.accounts = accounts;
    }

    @PostMapping
    @PreAuthorize("hasRole('ADMIN')")
    @ResponseStatus(HttpStatus.CREATED)
    public ApiResponse<AccountManagementService.CreatedAccount> create(@Valid @RequestBody CreateRequest request) {
        return ApiResponse.ok("Account created", accounts.create(request.username(), request.password(),
                request.fullName(), request.email(), request.phone(), request.role(), request.residentId()));
    }

    @PutMapping("/change-password")
    public ApiResponse<AccountManagementService.PasswordChange> changePassword(
            @Valid @RequestBody PasswordRequest request, JwtAuthenticationToken authentication) {
        long accountId = Long.parseLong(authentication.getToken().getSubject());
        return ApiResponse.ok("Password changed",
                accounts.changePassword(accountId, request.oldPassword(), request.newPassword(), request.confirmPassword()));
    }
}

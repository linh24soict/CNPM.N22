package com.cnpmn22.backend.controller;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import jakarta.validation.constraints.AssertTrue;
import java.nio.charset.StandardCharsets;
import org.springframework.security.oauth2.server.resource.authentication.JwtAuthenticationToken;
import org.springframework.web.bind.annotation.*;
import java.time.Instant;
import java.util.Map;
import com.cnpmn22.backend.service.AuthService;

@RestController
@RequestMapping("/api/v1")
public class AuthController {
    public record LoginRequest(@NotBlank @Size(max = 100) String username,
            @NotBlank @Size(max = 72) String password) {
        @AssertTrue
        public boolean isPasswordWithinByteLimit() {
            return password == null || password.getBytes(StandardCharsets.UTF_8).length <= 72;
        }
    }

    public record ApiResponse<T>(boolean success, String message, T data, Instant timestamp) {
        static <T> ApiResponse<T> ok(String message, T data) {
            return new ApiResponse<>(true, message, data, Instant.now());
        }
    }

    private final AuthService auth;

    public record RefreshRequest(@NotBlank @Size(min = 43, max = 43)
            @jakarta.validation.constraints.Pattern(regexp = "[A-Za-z0-9_-]{43}") String refreshToken) {}

    public AuthController(AuthService auth) { this.auth = auth; }

    @PostMapping("/auth/login")
    public ApiResponse<AuthService.LoginResult> login(@Valid @RequestBody LoginRequest request) {
        return ApiResponse.ok("Login successful", auth.login(request.username(), request.password()));
    }

    @PostMapping("/auth/refresh")
    public ApiResponse<AuthService.LoginResult> refresh(@Valid @RequestBody RefreshRequest request) {
        return ApiResponse.ok("Session refreshed", auth.refresh(request.refreshToken()));
    }

    @PostMapping("/auth/logout")
    public ApiResponse<Map<String, Boolean>> logout(@Valid @RequestBody RefreshRequest request,
            JwtAuthenticationToken authentication) {
        auth.logout(authentication.getToken().getClaimAsString("sid"), request.refreshToken());
        return ApiResponse.ok("Logged out", Map.of("loggedOut", true));
    }

    @GetMapping("/users/me")
    public ApiResponse<AuthService.Profile> me(JwtAuthenticationToken authentication) {
        return ApiResponse.ok("Profile loaded", auth.profile(Long.parseLong(authentication.getToken().getSubject()),
                authentication.getName(), authentication.getAuthorities().stream()
                        .map(a -> a.getAuthority()).filter(a -> a.startsWith("ROLE_"))
                        .map(a -> a.substring(5)).sorted().toList()));
    }
}

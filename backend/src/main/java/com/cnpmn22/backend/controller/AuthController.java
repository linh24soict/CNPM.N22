package com.cnpmn22.backend.controller;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import jakarta.validation.constraints.AssertTrue;
import java.nio.charset.StandardCharsets;
import org.springframework.security.oauth2.server.resource.authentication.JwtAuthenticationToken;
import org.springframework.web.bind.annotation.*;
import org.springframework.http.ResponseEntity;
import com.cnpmn22.backend.service.AuthService;

@RestController
@RequestMapping("/api/auth")
public class AuthController {
    public record LoginRequest(@NotBlank @Size(max = 100) String username,
            @NotBlank @Size(max = 72) String password) {
        @AssertTrue
        public boolean isPasswordWithinByteLimit() {
            return password == null || password.getBytes(StandardCharsets.UTF_8).length <= 72;
        }
    }

    private final AuthService auth;

    public record RefreshRequest(@NotBlank @Size(min = 43, max = 43)
            @jakarta.validation.constraints.Pattern(regexp = "[A-Za-z0-9_-]{43}") String refreshToken) {}

    public AuthController(AuthService auth) { this.auth = auth; }

    @PostMapping("/login")
    public AuthService.LoginResult login(@Valid @RequestBody LoginRequest request) {
        return auth.login(request.username(), request.password());
    }

    @PostMapping("/refresh")
    public AuthService.LoginResult refresh(@Valid @RequestBody RefreshRequest request) {
        return auth.refresh(request.refreshToken());
    }

    @PostMapping("/logout")
    public ResponseEntity<Void> logout(@Valid @RequestBody RefreshRequest request) {
        auth.logout(request.refreshToken());
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/me")
    public AuthService.User me(JwtAuthenticationToken authentication) {
        return new AuthService.User(Long.parseLong(authentication.getToken().getSubject()),
                authentication.getName(), authentication.getAuthorities().stream()
                        .map(a -> a.getAuthority()).filter(a -> a.startsWith("ROLE_"))
                        .map(a -> a.substring(5)).sorted().toList());
    }
}

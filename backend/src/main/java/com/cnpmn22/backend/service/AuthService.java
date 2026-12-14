package com.cnpmn22.backend.service;

import java.time.Duration;
import java.time.Instant;
import java.util.List;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.oauth2.jose.jws.MacAlgorithm;
import org.springframework.security.oauth2.jwt.*;
import org.springframework.stereotype.Service;
import com.cnpmn22.backend.repository.AccountRepository;

@Service
public class AuthService {
    public record User(long id, String username, List<String> roles) {}
    public record LoginResult(String accessToken, String tokenType, long expiresIn, User user) {}

    private final AccountRepository accounts;
    private final PasswordEncoder passwords;
    private final JwtEncoder encoder;
    private final String issuer;
    private final Duration ttl;
    private final String dummyHash;

    public AuthService(AccountRepository accounts, PasswordEncoder passwords, JwtEncoder encoder,
            @Value("${app.jwt.issuer}") String issuer, @Value("${app.jwt.ttl}") Duration ttl) {
        if (ttl.isNegative() || ttl.isZero()) throw new IllegalArgumentException("JWT TTL must be positive");
        this.accounts = accounts;
        this.passwords = passwords;
        this.encoder = encoder;
        this.issuer = issuer;
        this.ttl = ttl;
        this.dummyHash = passwords.encode("unused-login-timing-placeholder");
    }

    public LoginResult login(String username, String password) {
        var account = accounts.findByUsername(username).orElse(null);
        boolean matched = passwords.matches(password, account == null ? dummyHash : account.passwordHash());
        if (!matched || account == null || !account.active()) throw invalidCredentials();
        var roles = accounts.roles(account.id());
        if (roles.isEmpty()) throw invalidCredentials();
        var now = Instant.now();
        var claims = JwtClaimsSet.builder().issuer(issuer).subject(Long.toString(account.id()))
                .issuedAt(now).expiresAt(now.plus(ttl)).build();
        var token = encoder.encode(JwtEncoderParameters.from(
                JwsHeader.with(MacAlgorithm.HS256).build(), claims)).getTokenValue();
        return new LoginResult(token, "Bearer", ttl.toSeconds(), new User(account.id(), account.username(), roles));
    }

    private BadCredentialsException invalidCredentials() {
        return new BadCredentialsException("Invalid username or password");
    }
}

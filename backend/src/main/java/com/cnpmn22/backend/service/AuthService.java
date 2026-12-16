package com.cnpmn22.backend.service;

import java.time.Duration;
import java.time.Instant;
import java.util.List;
import java.util.UUID;
import java.util.Base64;
import java.util.HexFormat;
import java.security.SecureRandom;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.nio.charset.StandardCharsets;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.oauth2.jose.jws.MacAlgorithm;
import org.springframework.security.oauth2.jwt.*;
import org.springframework.stereotype.Service;
import com.cnpmn22.backend.repository.AccountRepository;
import com.cnpmn22.backend.repository.SessionRepository;
import org.springframework.transaction.annotation.Transactional;

@Service
public class AuthService {
    public record User(String userId, String username, String role, List<String> roles) {
        public static User from(long id, String username, List<String> roles) {
            String primaryRole = List.of("ADMIN", "MANAGER", "ACCOUNTANT", "RESIDENT").stream()
                    .filter(roles::contains).findFirst().orElseThrow();
            return new User(Long.toString(id), username, primaryRole, roles);
        }
    }
    public record LoginResult(String accessToken, String tokenType, long expiresIn,
            String refreshToken, long refreshExpiresIn, User user) {}

    public record Profile(String userId, String username, String fullName, String email,
            String phone, String role, List<String> roles, String residentId, List<String> apartments) {}

    private final AccountRepository accounts;
    private final PasswordEncoder passwords;
    private final JwtEncoder encoder;
    private final String issuer;
    private final Duration ttl;
    private final String dummyHash;
    private final SessionRepository sessions;
    private final Duration refreshTtl;
    private final SecureRandom random = new SecureRandom();

    public AuthService(AccountRepository accounts, PasswordEncoder passwords, JwtEncoder encoder,
            SessionRepository sessions, @Value("${app.jwt.issuer}") String issuer,
            @Value("${app.jwt.ttl}") Duration ttl, @Value("${app.jwt.refresh-ttl}") Duration refreshTtl) {
        if (ttl.isNegative() || ttl.isZero()) throw new IllegalArgumentException("JWT TTL must be positive");
        this.accounts = accounts;
        this.passwords = passwords;
        this.encoder = encoder;
        this.issuer = issuer;
        this.ttl = ttl;
        this.dummyHash = passwords.encode("unused-login-timing-placeholder");
        if (refreshTtl.compareTo(ttl) <= 0) throw new IllegalArgumentException("Refresh TTL must exceed access TTL");
        this.sessions = sessions;
        this.refreshTtl = refreshTtl;
    }

    @Transactional(readOnly = true)
    public Profile profile(long accountId, String username, List<String> roles) {
        var user = User.from(accountId, username, roles);
        var contact = accounts.contact(accountId).orElse(null);
        boolean resident = roles.contains("RESIDENT");
        return new Profile(user.userId(), user.username(), contact == null ? username : contact.fullName(),
                contact == null ? null : contact.email(), contact == null ? null : contact.phone(),
                user.role(), roles, resident && contact != null ? contact.personId().toString() : null,
                resident ? accounts.activeApartments(accountId) : List.of());
    }

    @Transactional(noRollbackFor = BadCredentialsException.class)
    public LoginResult login(String username, String password) {
        var account = accounts.findByUsername(username).orElse(null);
        boolean matched = passwords.matches(password, account == null ? dummyHash : account.passwordHash());
        if (account == null || !account.active()) throw invalidCredentials();
        if (!matched) {
            accounts.registerFailedLogin(account.id());
            throw invalidCredentials();
        }
        var roles = accounts.roles(account.id());
        if (roles.isEmpty()) throw invalidCredentials();
        accounts.resetFailedLogins(account.id());
        var now = Instant.now();
        var sessionId = UUID.randomUUID().toString();
        var expires = now.plus(refreshTtl);
        sessions.create(sessionId, account.id(), now, expires);
        return issue(account, roles, sessionId, now, expires);
    }

    // Replay revocation must commit even though the API responds with 401.
    @Transactional(noRollbackFor = InvalidRefreshTokenException.class)
    public LoginResult refresh(String refreshToken) {
        var hash = hash(refreshToken);
        var previous = sessions.token(hash, false).orElseThrow(InvalidRefreshTokenException::new);
        // All refresh/logout operations lock the session before locking a token.
        var session = sessions.lockSession(previous.sessionId()).orElseThrow(InvalidRefreshTokenException::new);
        var current = sessions.token(hash, true).orElseThrow(InvalidRefreshTokenException::new);
        var now = Instant.now();
        if (current.used() || session.revoked() || !session.expires().isAfter(now)) {
            sessions.revoke(session.id(), now);
            throw new InvalidRefreshTokenException();
        }
        var account = accounts.findById(session.accountId()).filter(AccountRepository.Account::active).orElse(null);
        var roles = account == null ? List.<String>of() : accounts.roles(account.id());
        if (account == null || roles.isEmpty()) {
            sessions.revoke(session.id(), now);
            throw new InvalidRefreshTokenException();
        }
        sessions.consume(hash, now);
        return issue(account, roles, session.id(), now, session.expires());
    }

    @Transactional
    public void logout(String sessionId, String refreshToken) {
        var token = sessions.token(hash(refreshToken), false)
                .filter(candidate -> candidate.sessionId().equals(sessionId))
                .orElseThrow(InvalidRefreshTokenException::new);
        sessions.lockSession(token.sessionId()).ifPresent(session -> sessions.revoke(session.id(), Instant.now()));
    }

    private LoginResult issue(AccountRepository.Account account, List<String> roles, String sessionId,
            Instant now, Instant sessionExpires) {
        var accessExpires = now.plus(ttl).isBefore(sessionExpires) ? now.plus(ttl) : sessionExpires;
        var claims = JwtClaimsSet.builder().issuer(issuer).subject(Long.toString(account.id()))
                .claim("sid", sessionId).id(UUID.randomUUID().toString())
                .issuedAt(now).expiresAt(accessExpires).build();
        var token = encoder.encode(JwtEncoderParameters.from(
                JwsHeader.with(MacAlgorithm.HS256).build(), claims)).getTokenValue();
        var bytes = new byte[32];
        random.nextBytes(bytes);
        var refreshToken = Base64.getUrlEncoder().withoutPadding().encodeToString(bytes);
        sessions.storeToken(hash(refreshToken), sessionId, now);
        return new LoginResult(token, "Bearer", Duration.between(now, accessExpires).toSeconds(),
                refreshToken, Duration.between(now, sessionExpires).toSeconds(),
                User.from(account.id(), account.username(), roles));
    }

    private String hash(String token) {
        try {
            return HexFormat.of().formatHex(MessageDigest.getInstance("SHA-256")
                    .digest(token.getBytes(StandardCharsets.UTF_8)));
        } catch (NoSuchAlgorithmException error) {
            throw new IllegalStateException("SHA-256 unavailable", error);
        }
    }

    private BadCredentialsException invalidCredentials() {
        return new BadCredentialsException("Invalid username or password");
    }
}

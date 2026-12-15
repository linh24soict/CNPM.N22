package com.cnpmn22.backend.service;

import java.nio.charset.StandardCharsets;
import java.time.Instant;
import java.util.Locale;

import com.cnpmn22.backend.repository.AccountRepository;
import com.cnpmn22.backend.repository.SessionRepository;
import org.springframework.dao.DuplicateKeyException;
import org.springframework.http.HttpStatus;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

@Service
public class AccountManagementService {
    public enum Role {
        ADMIN("ADMIN"), MANAGER("QUAN_LY"), ACCOUNTANT("KE_TOAN"), RESIDENT("CU_DAN");

        private final String seedCode;

        Role(String seedCode) {
            this.seedCode = seedCode;
        }
    }

    public record CreatedAccount(String userId, String username, Role role, String status, Instant createdAt) {}
    public record PasswordChange(Instant passwordChangedAt) {}

    private final AccountRepository accounts;
    private final SessionRepository sessions;
    private final PasswordEncoder passwords;

    public AccountManagementService(AccountRepository accounts, SessionRepository sessions, PasswordEncoder passwords) {
        this.accounts = accounts;
        this.sessions = sessions;
        this.passwords = passwords;
    }

    @Transactional
    public CreatedAccount create(String username, String password, String fullName, String email, String phone,
            Role role, String residentId) {
        validateNewPassword(password);
        Long personId = parseResidentId(role, residentId);
        long roleId = accounts.roleId(role.name(), role.seedCode)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE, "Role seed is unavailable"));
        String normalizedEmail = email.toLowerCase(Locale.ROOT);
        String hash = passwords.encode(password);
        Instant now = Instant.now();
        try {
            if (personId == null) {
                personId = accounts.createContact(fullName, normalizedEmail, phone);
            } else {
                if (!accounts.lockPerson(personId)) {
                    throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Resident profile was not found");
                }
                accounts.updateContact(personId, fullName, normalizedEmail, phone);
            }
            long accountId = accounts.createAccount(personId, username, hash, now);
            accounts.assignRole(accountId, roleId);
            return new CreatedAccount(Long.toString(accountId), username, role, "ACTIVE", now);
        } catch (DuplicateKeyException ex) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Username, email or resident is already registered");
        }
    }

    @Transactional
    public PasswordChange changePassword(long accountId, String oldPassword, String newPassword, String confirmation) {
        validateNewPassword(newPassword);
        if (!newPassword.equals(confirmation)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Password confirmation does not match");
        }
        var account = accounts.lockById(accountId).filter(AccountRepository.Account::active)
                .orElseThrow(() -> new BadCredentialsException("Account unavailable"));
        if (oldPassword.getBytes(StandardCharsets.UTF_8).length > 72
                || !passwords.matches(oldPassword, account.passwordHash())) {
            throw new BadCredentialsException("Invalid current password");
        }
        if (newPassword.equals(oldPassword)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "New password must differ from the current password");
        }
        Instant now = Instant.now();
        accounts.changePassword(accountId, passwords.encode(newPassword));
        sessions.revokeAllForAccount(accountId, now);
        return new PasswordChange(now);
    }

    private static void validateNewPassword(String password) {
        if (password.length() < 8 || password.length() > 64
                || password.getBytes(StandardCharsets.UTF_8).length > 72
                || !password.chars().anyMatch(Character::isUpperCase)
                || !password.chars().anyMatch(Character::isLowerCase)
                || !password.chars().anyMatch(Character::isDigit)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "Password must contain 8 to 64 characters including uppercase, lowercase and a digit, at most 72 UTF-8 bytes");
        }
    }

    private static Long parseResidentId(Role role, String value) {
        if (role != Role.RESIDENT && value == null) {
            return null;
        }
        if (role == Role.RESIDENT && value != null) {
            try {
                long id = Long.parseLong(value);
                if (id > 0) {
                    return id;
                }
            } catch (NumberFormatException ignored) {
                // Return the same validation error for invalid IDs.
            }
        }
        throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "A valid residentId is required only for RESIDENT");
    }
}

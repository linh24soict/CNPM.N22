package com.cnpmn22.backend.service;

import java.nio.charset.StandardCharsets;
import java.security.SecureRandom;
import java.time.Instant;
import java.util.Base64;
import java.util.List;
import java.util.Set;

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

    public record CreatedAccount(String userId, String username, Role role, String status, Instant createdAt,
            String temporaryPassword) {}
    public record PasswordChange(Instant passwordChangedAt) {}

    public record AccountRow(String id, String username, String personId, String personName, String role,
            List<String> roles, List<String> apartmentIds, boolean active) {}
    public record AccountPage(List<AccountRow> items, long total, int page, int size) {}
    public record AccountStatus(boolean active) {}
    public record PasswordReset(String temporaryPassword, Instant passwordChangedAt) {}

    private final SecureRandom random = new SecureRandom();
    private final AccountRepository accounts;
    private final SessionRepository sessions;
    private final PasswordEncoder passwords;

    public AccountManagementService(AccountRepository accounts, SessionRepository sessions, PasswordEncoder passwords) {
        this.accounts = accounts;
        this.sessions = sessions;
        this.passwords = passwords;
    }

    @Transactional
    public CreatedAccount create(String username, String password, Long personId, Role role, Set<Long> apartmentIds) {
        String temporaryPassword = password == null ? generateTemporaryPassword() : null;
        String initialPassword = password == null ? temporaryPassword : password;
        validateNewPassword(initialPassword);
        validateAssignment(personId, role, apartmentIds);
        long roleId = findRoleId(role);
        String hash = passwords.encode(initialPassword);
        Instant now = Instant.now();
        try {
            long accountId = accounts.createAccount(personId, username, hash, now);
            accounts.assignRole(accountId, roleId);
            accounts.replaceApartmentAccess(accountId, apartmentIds, now.truncatedTo(java.time.temporal.ChronoUnit.SECONDS));
            return new CreatedAccount(Long.toString(accountId), username, role, "ACTIVE", now, temporaryPassword);
        } catch (DuplicateKeyException ex) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Username or person already has an account");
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

    @Transactional(readOnly = true)
    public AccountPage list(int page, int size) {
        return list(page, size, null);
    }

    @Transactional(readOnly = true)
    public AccountPage list(int page, int size, Boolean active) {
        var rows = accounts.directory((page - 1) * size, size, active).stream().map(entry -> {
            var roles = accounts.roles(entry.id());
            String role = roles.isEmpty() ? null : AuthService.User.from(entry.id(), entry.username(), roles).role();
            return new AccountRow(Long.toString(entry.id()), entry.username(),
                    entry.personId() == null ? null : entry.personId().toString(), entry.personName(),
                    role, roles, apartments(entry.id()), "HOAT_DONG".equals(entry.status()));
        }).toList();
        return new AccountPage(rows, accounts.accountCount(active), page, size);
    }

    @Transactional
    public AccountRow update(long actorId, long accountId, Long personId, Role role, Set<Long> apartmentIds) {
        var account = lockManagedAccount(actorId, accountId);
        if (actorId == accountId && role != Role.ADMIN) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Cannot remove your own administrator role");
        }
        validateAssignment(personId, role, apartmentIds);
        long roleId = findRoleId(role);
        try {
            accounts.linkPerson(accountId, personId);
        } catch (DuplicateKeyException ex) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Person already has an account");
        }
        accounts.replaceRole(accountId, roleId);
        Instant now = Instant.now();
        accounts.replaceApartmentAccess(accountId, apartmentIds, now.truncatedTo(java.time.temporal.ChronoUnit.SECONDS));
        sessions.revokeAllForAccount(accountId, now);
        String personName = accounts.contact(accountId).map(AccountRepository.Contact::fullName).orElse(null);
        return new AccountRow(Long.toString(accountId), account.username(),
                personId == null ? null : personId.toString(), personName, role.name(), List.of(role.name()),
                apartments(accountId), account.active());
    }

    @Transactional
    public AccountStatus setStatus(long actorId, long accountId, boolean active) {
        var account = lockManagedAccount(actorId, accountId);
        if (actorId == accountId && !active) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Cannot lock your own account");
        }
        if (account.active() != active) {
            if (active && accounts.contact(accountId).filter(person -> !accounts.lockPerson(person.personId())).isPresent()) {
                throw new ResponseStatusException(HttpStatus.CONFLICT, "Linked person is archived");
            }
            accounts.setActive(accountId, active);
            if (!active) {
                sessions.revokeAllForAccount(accountId, Instant.now());
            }
        }
        return new AccountStatus(active);
    }

    @Transactional
    public PasswordReset resetPassword(long actorId, long accountId) {
        lockManagedAccount(actorId, accountId);
        if (actorId == accountId) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Use change-password for your own account");
        }
        String password = generateTemporaryPassword();
        Instant now = Instant.now();
        accounts.changePassword(accountId, passwords.encode(password));
        sessions.revokeAllForAccount(accountId, now);
        return new PasswordReset(password, now);
    }

    private AccountRepository.Account lockManagedAccount(long actorId, long accountId) {
        // Serialize administrative mutations, then recheck the actor's current access.
        accounts.lockAdminRole();
        if (accounts.findById(actorId).filter(AccountRepository.Account::active).isEmpty()
                || !accounts.roles(actorId).contains("ADMIN")) {
            throw new org.springframework.security.access.AccessDeniedException("Administrator access required");
        }
        return accounts.lockById(accountId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Account was not found"));
    }

    private List<String> apartments(long accountId) {
        return accounts.activeApartmentIds(accountId).stream().map(String::valueOf).toList();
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

    private String generateTemporaryPassword() {
        byte[] entropy = new byte[24];
        random.nextBytes(entropy);
        return "Aa1-" + Base64.getUrlEncoder().withoutPadding().encodeToString(entropy);
    }

    private void validateAssignment(Long personId, Role role, Set<Long> apartmentIds) {
        if ((role == Role.RESIDENT && personId == null) || (role != Role.RESIDENT && !apartmentIds.isEmpty())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "A resident needs a linked person. Apartment access is only supported for residents");
        }
        if (personId != null && !accounts.lockPerson(personId)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Person was not found");
        }
        if (apartmentIds.stream().anyMatch(id -> !accounts.apartmentExists(id))) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Apartment was not found");
        }
    }

    private long findRoleId(Role role) {
        return accounts.roleId(role.name(), role.seedCode)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE, "Role seed is unavailable"));
    }
}

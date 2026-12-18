package com.cnpmn22.backend;

import java.time.Duration;
import java.util.List;
import java.util.Optional;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.oauth2.jwt.JwtEncoder;
import com.cnpmn22.backend.repository.AccountRepository;
import com.cnpmn22.backend.service.AuthService;
import com.cnpmn22.backend.repository.SessionRepository;
import static org.assertj.core.api.Assertions.*;
import static org.mockito.Mockito.*;

class AuthServiceTests {
    private final AccountRepository accounts = mock(AccountRepository.class);
    private final PasswordEncoder passwords = mock(PasswordEncoder.class);
    private final JwtEncoder encoder = mock(JwtEncoder.class);
    private AuthService auth;

    @BeforeEach void setup() {
        when(passwords.encode(anyString())).thenReturn("dummy-hash");
        auth = new AuthService(accounts, passwords, encoder, mock(SessionRepository.class), "bluemoon", Duration.ofMinutes(30), Duration.ofDays(7));
    }

    @Test void unknownUserStillChecksPasswordWithoutIssuingToken() {
        when(accounts.findByUsername("unknown")).thenReturn(Optional.empty());
        assertThatThrownBy(() -> auth.login("unknown", "password")).isInstanceOf(BadCredentialsException.class);
        verify(passwords).matches("password", "dummy-hash");
        verifyNoInteractions(encoder);
    }

    @Test void wrongPasswordDoesNotLoadRolesOrIssueToken() {
        when(accounts.findByUsername("resident")).thenReturn(Optional.of(
                new AccountRepository.Account(1, "resident", "stored-hash", "HOAT_DONG")));
        when(passwords.matches("wrong", "stored-hash")).thenReturn(false);
        assertThatThrownBy(() -> auth.login("resident", "wrong")).isInstanceOf(BadCredentialsException.class);
        verify(accounts, never()).roles(anyLong());
        verifyNoInteractions(encoder);
    }

    @Test void unknownAccountStatusFailsClosed() {
        when(accounts.findByUsername("resident")).thenReturn(Optional.of(
                new AccountRepository.Account(1, "resident", "stored-hash", "UNRECOGNIZED")));
        when(passwords.matches("password", "stored-hash")).thenReturn(true);
        assertThatThrownBy(() -> auth.login("resident", "password")).isInstanceOf(BadCredentialsException.class);
        verifyNoInteractions(encoder);
    }

    @Test void accountWithoutRolesDoesNotReceiveToken() {
        when(accounts.findByUsername("resident")).thenReturn(Optional.of(
                new AccountRepository.Account(1, "resident", "stored-hash", "HOAT_DONG")));
        when(passwords.matches("password", "stored-hash")).thenReturn(true);
        when(accounts.roles(1)).thenReturn(List.of());
        assertThatThrownBy(() -> auth.login("resident", "password")).isInstanceOf(BadCredentialsException.class);
        verifyNoInteractions(encoder);
    }
}

package com.cnpmn22.backend.exception;

import org.springframework.http.HttpStatus;
import org.springframework.http.ProblemDetail;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import com.cnpmn22.backend.service.InvalidRefreshTokenException;
import org.springframework.web.servlet.mvc.method.annotation.ResponseEntityExceptionHandler;

@RestControllerAdvice
public class GlobalExceptionHandler extends ResponseEntityExceptionHandler {
    @ExceptionHandler(BadCredentialsException.class)
    ProblemDetail invalidCredentials() {
        return unauthorized("INVALID_CREDENTIALS", "Invalid username or password");
    }

    @ExceptionHandler(InvalidRefreshTokenException.class)
    ProblemDetail invalidRefreshToken() {
        return unauthorized("INVALID_REFRESH_TOKEN", "Invalid or expired refresh token");
    }

    private ProblemDetail unauthorized(String code, String message) {
        var error = ProblemDetail.forStatusAndDetail(HttpStatus.UNAUTHORIZED, message);
        error.setProperty("code", code);
        return error;
    }
}

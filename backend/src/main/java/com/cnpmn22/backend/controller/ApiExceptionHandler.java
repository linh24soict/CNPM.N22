package com.cnpmn22.backend.controller;

import org.springframework.http.ResponseEntity;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.http.converter.HttpMessageNotReadableException;
import org.springframework.web.bind.annotation.*;
import com.cnpmn22.backend.service.InvalidRefreshTokenException;

@RestControllerAdvice
public class ApiExceptionHandler {
    public record ApiError(String code, String message) {}

    @ExceptionHandler(InvalidRefreshTokenException.class)
    ResponseEntity<ApiError> invalidRefreshToken() {
        return ResponseEntity.status(401).body(new ApiError("INVALID_REFRESH_TOKEN", "Invalid or expired refresh token"));
    }

    @ExceptionHandler(BadCredentialsException.class)
    ResponseEntity<ApiError> credentials() {
        return ResponseEntity.status(401).body(new ApiError("INVALID_CREDENTIALS", "Invalid username or password"));
    }

    @ExceptionHandler({MethodArgumentNotValidException.class, HttpMessageNotReadableException.class})
    ResponseEntity<ApiError> invalidRequest() {
        return ResponseEntity.badRequest().body(new ApiError("INVALID_REQUEST", "Invalid request body"));
    }
}

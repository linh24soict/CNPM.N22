package com.cnpmn22.backend.dto;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;

import jakarta.validation.Valid;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;

public record PaymentReconciliationRequest(
        @NotNull @DecimalMin("0.01") BigDecimal receivedAmount,
        @NotNull LocalDateTime receivedAt,
        @NotEmpty List<@Valid Allocation> allocations) {
    public record Allocation(
            @NotNull @jakarta.validation.constraints.Positive Long payableId,
            @NotNull @DecimalMin("0.01") BigDecimal amount) {
    }
}

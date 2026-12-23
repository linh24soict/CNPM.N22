package com.cnpmn22.backend.dto;

import java.math.BigDecimal;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotNull;

public record FeeTierRequest(
        @NotNull @DecimalMin("0") BigDecimal from,
        @DecimalMin("0") BigDecimal to,
        @NotNull @DecimalMin("0") BigDecimal unitPrice) {
}

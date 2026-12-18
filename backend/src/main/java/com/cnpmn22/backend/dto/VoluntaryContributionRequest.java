package com.cnpmn22.backend.dto;

import java.math.BigDecimal;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;

public record VoluntaryContributionRequest(
        @NotNull @Positive Long apartmentId,
        @NotNull @DecimalMin(value = "0.01") BigDecimal amount) {
}

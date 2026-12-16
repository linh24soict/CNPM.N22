package com.cnpmn22.backend.dto;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

import jakarta.validation.Valid;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;

public record FeeConfigurationRequest(
        @NotNull @DecimalMin("0") BigDecimal unitPrice,
        @NotBlank String calculationMethod,
        String tierMode,
        @NotBlank String cycle,
        @NotBlank String roundingRule,
        @NotNull LocalDate validFrom,
        LocalDate validTo,
        List<@Valid FeeTierRequest> tiers) {
}

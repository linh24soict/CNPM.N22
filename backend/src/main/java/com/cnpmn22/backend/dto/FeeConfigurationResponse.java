package com.cnpmn22.backend.dto;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

public record FeeConfigurationResponse(
        Long id,
        Integer version,
        BigDecimal unitPrice,
        String calculationMethod,
        String tierMode,
        String cycle,
        String roundingRule,
        LocalDate validFrom,
        LocalDate validTo,
        List<FeeTierResponse> tiers) {
}

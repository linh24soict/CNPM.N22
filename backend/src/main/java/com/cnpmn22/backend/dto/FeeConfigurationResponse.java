package com.cnpmn22.backend.dto;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import tools.jackson.databind.annotation.JsonSerialize;
import tools.jackson.databind.ser.std.ToStringSerializer;

public record FeeConfigurationResponse(
        @JsonSerialize(using = ToStringSerializer.class) Long id,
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

package com.cnpmn22.backend.dto;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import tools.jackson.databind.annotation.JsonSerialize;
import tools.jackson.databind.ser.std.ToStringSerializer;

public record AreaFeeGenerationResponse(
        @JsonSerialize(using = ToStringSerializer.class) Long periodId,
        String periodCode,
        LocalDate periodStart,
        Integer createdCount,
        Integer skippedCount,
        BigDecimal totalAmount,
        List<AreaFeeLine> fees) {
}

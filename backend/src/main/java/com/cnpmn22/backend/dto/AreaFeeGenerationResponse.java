package com.cnpmn22.backend.dto;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

public record AreaFeeGenerationResponse(
        Long periodId,
        String periodCode,
        LocalDate periodStart,
        Integer createdCount,
        Integer skippedCount,
        BigDecimal totalAmount,
        List<AreaFeeLine> fees) {
}

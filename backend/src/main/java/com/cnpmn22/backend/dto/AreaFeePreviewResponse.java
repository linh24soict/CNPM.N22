package com.cnpmn22.backend.dto;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

public record AreaFeePreviewResponse(
        Long periodId,
        String periodCode,
        LocalDate periodStart,
        BigDecimal totalAmount,
        List<AreaFeeLine> fees) {
}

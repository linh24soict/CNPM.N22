package com.cnpmn22.backend.dto;

import java.math.BigDecimal;
import java.util.List;

public record AreaFeeLine(
        Long applicationId,
        Long apartmentId,
        String apartmentCode,
        String feeCode,
        Long configurationId,
        BigDecimal area,
        BigDecimal unitPrice,
        BigDecimal amount,
        Long payableId,
        List<AreaFeeTierCalculation> tierBreakdown) {
}

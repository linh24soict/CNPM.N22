package com.cnpmn22.backend.dto;

import java.math.BigDecimal;
import java.util.List;

public record CollectionReportResponse(
        String periodId,
        String buildingId,
        BigDecimal receivableAmount,
        BigDecimal collectedAmount,
        BigDecimal outstandingAmount,
        List<PeriodSummary> breakdown) {

    public record PeriodSummary(
            String periodId,
            String periodCode,
            String periodName,
            String buildingId,
            String buildingCode,
            String buildingName,
            long apartmentCount,
            BigDecimal receivableAmount,
            BigDecimal collectedAmount,
            BigDecimal outstandingAmount) {
    }
}

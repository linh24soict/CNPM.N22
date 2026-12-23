package com.cnpmn22.backend.dto;

import java.math.BigDecimal;
import java.time.LocalDate;

public record CollectionReportItemResponse(
        String payableId,
        String periodId,
        String periodCode,
        String periodName,
        String buildingId,
        String buildingCode,
        String buildingName,
        String apartmentId,
        String apartmentCode,
        String feeTypeId,
        String feeTypeName,
        BigDecimal receivableAmount,
        BigDecimal collectedAmount,
        BigDecimal outstandingAmount,
        LocalDate dueDate,
        String status) {
}

package com.cnpmn22.backend.dto;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

import tools.jackson.databind.JsonNode;

public record ResidentPayablesResponse(BigDecimal totalAmount, List<ApartmentPayables> apartments) {
    public record ApartmentPayables(
            Long apartmentId,
            String apartmentCode,
            BigDecimal totalAmount,
            List<PeriodPayables> periods) {
    }

    public record PeriodPayables(
            Long periodId,
            String periodCode,
            LocalDate periodStart,
            LocalDate dueDate,
            BigDecimal totalAmount,
            List<FeePayable> fees) {
    }

    public record FeePayable(
            Long payableId,
            String feeCode,
            String feeName,
            BigDecimal quantity,
            BigDecimal unitPrice,
            BigDecimal amount,
            JsonNode calculationBasis) {
    }
}

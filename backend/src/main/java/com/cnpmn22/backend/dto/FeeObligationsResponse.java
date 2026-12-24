package com.cnpmn22.backend.dto;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

import tools.jackson.databind.JsonNode;
import tools.jackson.databind.annotation.JsonSerialize;
import tools.jackson.databind.ser.std.ToStringSerializer;

public record FeeObligationsResponse(
        @JsonSerialize(using = ToStringSerializer.class) Long periodId,
        String periodCode,
        LocalDate periodStart,
        LocalDate dueDate,
        BigDecimal totalAmount,
        BigDecimal paidAmount,
        BigDecimal remainingAmount,
        List<Obligation> obligations) {

    public record Obligation(
            @JsonSerialize(using = ToStringSerializer.class) Long payableId,
            @JsonSerialize(using = ToStringSerializer.class) Long apartmentId,
            String apartmentCode,
            String feeCode,
            String feeName,
            BigDecimal quantity,
            BigDecimal unitPrice,
            BigDecimal amount,
<<<<<<< HEAD
            BigDecimal paidAmount,
            BigDecimal remainingAmount,
            String paymentStatus,
            JsonNode calculationBasis) {
=======
            JsonNode calculationBasis,
            String group,
            BigDecimal paidAmount,
            String status) {
>>>>>>> origin/develop
    }
}

package com.cnpmn22.backend.dto;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

import tools.jackson.databind.JsonNode;
import tools.jackson.databind.annotation.JsonSerialize;
import tools.jackson.databind.ser.std.ToStringSerializer;

public record ResidentPayablesResponse(BigDecimal totalAmount, List<ApartmentPayables> apartments) {
    public record ApartmentPayables(
            @JsonSerialize(using = ToStringSerializer.class) Long apartmentId,
            String apartmentCode,
            BigDecimal totalAmount,
            BigDecimal paidAmount,
            BigDecimal remainingAmount,
            List<PeriodPayables> periods) {
    }

    public record PeriodPayables(
            @JsonSerialize(using = ToStringSerializer.class) Long periodId,
            String periodCode,
            String periodName,
            LocalDate periodStart,
            LocalDate dueDate,
            BigDecimal totalAmount,
            BigDecimal paidAmount,
            BigDecimal remainingAmount,
            List<FeePayable> fees) {
    }

    public record FeePayable(
            @JsonSerialize(using = ToStringSerializer.class) Long payableId,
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
            @JsonSerialize(using = ToStringSerializer.class) Long categoryId,
            @JsonSerialize(using = ToStringSerializer.class) Long configurationId,
            String group,
            BigDecimal paidAmount,
            String status) {
>>>>>>> origin/develop
    }
}

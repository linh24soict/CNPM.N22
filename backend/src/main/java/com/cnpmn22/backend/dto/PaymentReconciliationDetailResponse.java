package com.cnpmn22.backend.dto;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

import tools.jackson.databind.annotation.JsonSerialize;
import tools.jackson.databind.ser.std.ToStringSerializer;

public record PaymentReconciliationDetailResponse(
        PaymentEvidenceResponse evidence,
        List<Payable> openPayables) {
    public record Payable(
            @JsonSerialize(using = ToStringSerializer.class) Long payableId,
            String feeName,
            BigDecimal totalAmount,
            BigDecimal paidAmount,
            BigDecimal remainingAmount,
            LocalDate dueDate) {
    }
}

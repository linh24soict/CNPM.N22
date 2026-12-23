package com.cnpmn22.backend.dto;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;

import tools.jackson.databind.annotation.JsonSerialize;
import tools.jackson.databind.ser.std.ToStringSerializer;

public record PaymentReconciliationResponse(
        @JsonSerialize(using = ToStringSerializer.class) Long evidenceId,
        @JsonSerialize(using = ToStringSerializer.class) Long paymentId,
        @JsonSerialize(using = ToStringSerializer.class) Long receiptId,
        String receiptNumber,
        BigDecimal receivedAmount,
        List<AllocationResponse> allocations,
        LocalDateTime confirmedAt) {
    public record AllocationResponse(
            @JsonSerialize(using = ToStringSerializer.class) Long payableId,
            BigDecimal amount) {
    }
}

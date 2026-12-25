package com.cnpmn22.backend.dto;

import java.math.BigDecimal;
import java.time.LocalDateTime;

import tools.jackson.databind.annotation.JsonSerialize;
import tools.jackson.databind.ser.std.ToStringSerializer;

public record PaymentEvidenceResponse(
        @JsonSerialize(using = ToStringSerializer.class) Long evidenceId,
        @JsonSerialize(using = ToStringSerializer.class) Long apartmentId,
        String apartmentCode,
        String transactionSource,
        String externalTransactionId,
        BigDecimal declaredAmount,
        String transactionInfo,
        String filePath,
        String status,
        String rejectionReason,
        LocalDateTime submittedAt,
        @JsonSerialize(using = ToStringSerializer.class) Long payableId) {

    public PaymentEvidenceResponse(Long evidenceId, Long apartmentId, String apartmentCode, String transactionSource,
            String externalTransactionId, BigDecimal declaredAmount, String transactionInfo, String filePath,
            String status, String rejectionReason, LocalDateTime submittedAt) {
        this(evidenceId, apartmentId, apartmentCode, transactionSource, externalTransactionId, declaredAmount,
                transactionInfo, filePath, status, rejectionReason, submittedAt, null);
    }
}

package com.cnpmn22.backend.dto;

import java.math.BigDecimal;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.Size;

public record PaymentEvidenceRequest(
        @NotNull @Positive Long apartmentId,
        @NotBlank @Size(max = 80) String transactionSource,
        @Size(max = 120) String externalTransactionId,
        @NotNull @DecimalMin("0.01") BigDecimal declaredAmount,
        @Size(max = 255) String transactionInfo,
        @Size(max = 500) String filePath,
        @Positive Long payableId) {

    public PaymentEvidenceRequest(Long apartmentId, String transactionSource, String externalTransactionId,
            BigDecimal declaredAmount, String transactionInfo, String filePath) {
        this(apartmentId, transactionSource, externalTransactionId, declaredAmount, transactionInfo, filePath, null);
    }
}

package com.cnpmn22.backend.dto;

import java.math.BigDecimal;

public record AreaFeeTierCalculation(
        Integer order,
        BigDecimal from,
        BigDecimal to,
        BigDecimal quantity,
        BigDecimal unitPrice,
        BigDecimal amount) {
}

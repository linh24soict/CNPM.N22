package com.cnpmn22.backend.dto;

import java.math.BigDecimal;

public record FeeTierResponse(Integer order, BigDecimal from, BigDecimal to, BigDecimal unitPrice) {
}

package com.cnpmn22.backend.dto;

import java.math.BigDecimal;
import java.util.List;
import tools.jackson.databind.annotation.JsonSerialize;
import tools.jackson.databind.ser.std.ToStringSerializer;

public record AreaFeeLine(
        @JsonSerialize(using = ToStringSerializer.class) Long applicationId,
        @JsonSerialize(using = ToStringSerializer.class) Long apartmentId,
        String apartmentCode,
        String feeCode,
        @JsonSerialize(using = ToStringSerializer.class) Long configurationId,
        BigDecimal area,
        BigDecimal quantity,
        BigDecimal unitPrice,
        BigDecimal amount,
        @JsonSerialize(using = ToStringSerializer.class) Long payableId,
        List<AreaFeeTierCalculation> tierBreakdown) {
}

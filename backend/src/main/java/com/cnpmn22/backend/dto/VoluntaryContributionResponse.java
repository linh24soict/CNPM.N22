package com.cnpmn22.backend.dto;

import java.math.BigDecimal;
import java.time.LocalDateTime;

import tools.jackson.databind.annotation.JsonSerialize;
import tools.jackson.databind.ser.std.ToStringSerializer;

public record VoluntaryContributionResponse(
        @JsonSerialize(using = ToStringSerializer.class) Long contributionId,
        @JsonSerialize(using = ToStringSerializer.class) Long campaignId,
        @JsonSerialize(using = ToStringSerializer.class) Long apartmentId,
        String apartmentCode,
        @JsonSerialize(using = ToStringSerializer.class) Long payableId,
        BigDecimal amount,
        String source,
        LocalDateTime registeredAt) {
}

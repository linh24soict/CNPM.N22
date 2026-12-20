package com.cnpmn22.backend.dto;

import java.time.LocalDate;
import java.time.LocalDateTime;
import tools.jackson.databind.annotation.JsonSerialize;
import tools.jackson.databind.ser.std.ToStringSerializer;

public record FeePeriodResponse(
        @JsonSerialize(using = ToStringSerializer.class) Long id,
        String code,
        String name,
        LocalDate startDate,
        LocalDate endDate,
        LocalDate dueDate,
        String status,
        LocalDateTime closedAt) {
}

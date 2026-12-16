package com.cnpmn22.backend.dto;

import java.time.LocalDate;
import java.time.LocalDateTime;

public record FeePeriodResponse(
        Long id,
        String code,
        String name,
        LocalDate startDate,
        LocalDate endDate,
        LocalDate dueDate,
        String status,
        LocalDateTime closedAt) {
}

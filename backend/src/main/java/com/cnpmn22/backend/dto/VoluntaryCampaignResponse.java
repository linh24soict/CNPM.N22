package com.cnpmn22.backend.dto;

import java.time.LocalDate;

import tools.jackson.databind.annotation.JsonSerialize;
import tools.jackson.databind.ser.std.ToStringSerializer;

public record VoluntaryCampaignResponse(
        @JsonSerialize(using = ToStringSerializer.class) Long id,
        String code,
        String title,
        String description,
        LocalDate startDate,
        LocalDate endDate,
        LocalDate dueDate,
        String status) {
}

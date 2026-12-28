package com.cnpmn22.backend.dto;

import tools.jackson.databind.annotation.JsonSerialize;
import tools.jackson.databind.ser.std.ToStringSerializer;
import java.time.LocalDateTime;

public record FeeCategoryResponse(@JsonSerialize(using = ToStringSerializer.class) Long id,
        String code, String name, String group, String description, String status,
        String cancellationReason, LocalDateTime cancelledAt) {
    public FeeCategoryResponse(Long id, String code, String name, String group, String description) {
        this(id, code, name, group, description, "HOAT_DONG", null, null);
    }
}

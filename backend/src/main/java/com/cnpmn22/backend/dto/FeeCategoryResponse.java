package com.cnpmn22.backend.dto;

import tools.jackson.databind.annotation.JsonSerialize;
import tools.jackson.databind.ser.std.ToStringSerializer;

public record FeeCategoryResponse(@JsonSerialize(using = ToStringSerializer.class) Long id,
        String code, String name, String group, String description) {
}

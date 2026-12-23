package com.cnpmn22.backend.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record FeeCategoryRequest(
        @NotBlank @Size(max = 30) String code,
        @NotBlank @Size(max = 120) String name,
        @NotBlank @Size(max = 30) String group,
        @Size(max = 4000) String description) {
}

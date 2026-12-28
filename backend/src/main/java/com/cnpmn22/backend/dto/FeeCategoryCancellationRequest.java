package com.cnpmn22.backend.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record FeeCategoryCancellationRequest(@NotBlank @Size(max = 500) String reason) {
}

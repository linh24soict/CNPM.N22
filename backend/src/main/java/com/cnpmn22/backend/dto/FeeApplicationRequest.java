package com.cnpmn22.backend.dto;

import java.time.LocalDate;
import java.util.List;

import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public record FeeApplicationRequest(
        @NotEmpty @Size(max = 500) List<@NotNull Long> apartmentIds,
        @NotNull LocalDate validFrom,
        LocalDate validTo) {
}

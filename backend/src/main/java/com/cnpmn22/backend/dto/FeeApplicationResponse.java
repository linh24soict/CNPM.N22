package com.cnpmn22.backend.dto;

import java.time.LocalDate;
import java.util.List;
import tools.jackson.databind.annotation.JsonSerialize;
import tools.jackson.databind.ser.std.ToStringSerializer;

public record FeeApplicationResponse(
        @JsonSerialize(using = ToStringSerializer.class) Long configurationId,
        Integer appliedCount,
        @JsonSerialize(contentUsing = ToStringSerializer.class) List<Long> apartmentIds,
        LocalDate validFrom,
        LocalDate validTo) {
}

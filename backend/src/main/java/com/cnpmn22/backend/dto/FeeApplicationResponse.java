package com.cnpmn22.backend.dto;

import java.time.LocalDate;
import java.util.List;

public record FeeApplicationResponse(
        Long configurationId,
        Integer appliedCount,
        List<Long> apartmentIds,
        LocalDate validFrom,
        LocalDate validTo) {
}

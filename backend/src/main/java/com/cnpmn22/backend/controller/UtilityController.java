package com.cnpmn22.backend.controller;

import java.io.IOException;
import java.math.BigDecimal;
import java.nio.charset.StandardCharsets;
import java.util.List;
import java.util.Map;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;

import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

import com.cnpmn22.backend.service.UtilityService;

@RestController
@RequestMapping("/api/v1/utilities/periods/{periodId}")
@PreAuthorize("hasAnyRole('ADMIN', 'ACCOUNTANT')")
public class UtilityController {
    private final UtilityService service;

    public UtilityController(UtilityService service) {
        this.service = service;
    }

    public record RecordRequest(@NotNull Long apartmentId, @NotBlank String service, @NotBlank String provider,
            String customerCode, BigDecimal oldIndex, BigDecimal newIndex, @NotNull BigDecimal amount) {}

    @GetMapping("/records")
    @PreAuthorize("hasAnyRole('ADMIN', 'ACCOUNTANT', 'MANAGER')")
    public AuthController.ApiResponse<List<Map<String, Object>>> records(@PathVariable long periodId,
            @RequestParam(required = false, name = "service") String type,
            @RequestParam(required = false) String keyword) {
        return AuthController.ApiResponse.ok("Utility records loaded", service.records(periodId, type, keyword));
    }

    @PostMapping("/records")
    @ResponseStatus(HttpStatus.CREATED)
    public AuthController.ApiResponse<String> add(@PathVariable long periodId,
            @Valid @RequestBody RecordRequest r) {
        service.add(periodId, new UtilityService.Entry(r.apartmentId(), r.service(), r.provider(),
                r.customerCode(), r.oldIndex(), r.newIndex(), r.amount()));
        return AuthController.ApiResponse.ok("Utility record created", "NHAP_TAM");
    }

    @PostMapping(path = "/imports", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public AuthController.ApiResponse<Integer> importCsv(@PathVariable long periodId,
            @RequestParam("file") MultipartFile file) throws IOException {
        return AuthController.ApiResponse.ok("CSV imported",
                service.importCsv(periodId, new String(file.getBytes(), StandardCharsets.UTF_8)));
    }

    @PostMapping("/confirm")
    public AuthController.ApiResponse<Integer> confirm(@PathVariable long periodId) {
        return AuthController.ApiResponse.ok("Utility records confirmed", service.confirm(periodId));
    }
}

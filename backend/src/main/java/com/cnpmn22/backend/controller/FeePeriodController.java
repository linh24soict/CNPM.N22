package com.cnpmn22.backend.controller;

import java.util.List;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import jakarta.validation.Valid;

import com.cnpmn22.backend.dto.FeePeriodResponse;
import com.cnpmn22.backend.dto.FeePeriodRequest;
import com.cnpmn22.backend.service.FeePeriodService;

@RestController
@RequestMapping("/api/fee-periods")
@PreAuthorize("hasAnyRole('ACCOUNTANT', 'ADMIN')")
public class FeePeriodController {
    private final FeePeriodService service;

    public FeePeriodController(FeePeriodService service) {
        this.service = service;
    }

    @GetMapping
    public List<FeePeriodResponse> list() {
        return service.list();
    }

    @GetMapping("/{id}")
    public FeePeriodResponse get(@PathVariable long id) {
        return service.get(id);
    }

    @PostMapping
    public ResponseEntity<FeePeriodResponse> create(@Valid @RequestBody FeePeriodRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(service.create(request));
    }

    @PutMapping("/{id}")
    public FeePeriodResponse update(@PathVariable long id, @Valid @RequestBody FeePeriodRequest request) {
        return service.update(id, request);
    }

    @PostMapping("/{id}/close")
    public FeePeriodResponse close(@PathVariable long id) {
        return service.close(id);
    }
}

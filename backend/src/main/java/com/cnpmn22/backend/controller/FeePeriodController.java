package com.cnpmn22.backend.controller;

import java.util.List;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.cnpmn22.backend.dto.FeePeriodResponse;
import com.cnpmn22.backend.service.FeePeriodService;

@RestController
@RequestMapping("/api/fee-periods")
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
}

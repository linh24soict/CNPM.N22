package com.cnpmn22.backend.service;

import java.util.List;

import org.springframework.stereotype.Service;

import com.cnpmn22.backend.repository.FeeCategoryRepository;

@Service
public class FeeCategoryService {
    private final FeeCategoryRepository repository;

    public FeeCategoryService(FeeCategoryRepository repository) {
        this.repository = repository;
    }

    public List<Map<String, Object>> list() {
        return repository.findAll();
    }

}

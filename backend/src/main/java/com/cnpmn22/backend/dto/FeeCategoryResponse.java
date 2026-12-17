package com.cnpmn22.backend.dto;

public record FeeCategoryResponse(
        Long id,
        String code,
        String name,
        String group,
        String description) {
}
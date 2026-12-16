package com.cnpmn22.backend.repository;

import java.util.List;
import java.util.Map;

import org.springframework.jdbc.core.namedparam.NamedParameterJdbcTemplate;
import org.springframework.stereotype.Repository;

@Repository
public class FeeCategoryRepository {
    private final NamedParameterJdbcTemplate jdbc;

    public FeeCategoryRepository(NamedParameterJdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    public List<Map<String, Object>> findAll() {
        return jdbc.queryForList("""
                SELECT id_loai_thu AS id, ma_loai AS code, ten_loai AS name,
                       nhom_khoan_thu AS feeGroup, mo_ta AS description
                FROM LOAI_KHOAN_THU
                ORDER BY id_loai_thu
                """, Map.of());
    }

}

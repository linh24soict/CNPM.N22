package com.cnpmn22.backend.repository;

import java.util.List;
import java.util.Optional;

import org.springframework.jdbc.core.RowMapper;
import org.springframework.jdbc.core.namedparam.MapSqlParameterSource;
import org.springframework.jdbc.core.namedparam.NamedParameterJdbcTemplate;
import org.springframework.stereotype.Repository;

import com.cnpmn22.backend.dto.FeePeriodResponse;

@Repository
public class FeePeriodRepository {
    private static final RowMapper<FeePeriodResponse> ROW_MAPPER = (rs, row) -> {
        java.sql.Timestamp closedAt = rs.getTimestamp("chot_luc");
        return new FeePeriodResponse(rs.getLong("id_ky_thu"), rs.getString("ma_ky"), rs.getString("ten_ky"),
                rs.getDate("tu_ngay").toLocalDate(), rs.getDate("den_ngay").toLocalDate(),
                rs.getDate("han_nop").toLocalDate(), rs.getString("trang_thai"),
                closedAt == null ? null : closedAt.toLocalDateTime());
    };
    private final NamedParameterJdbcTemplate jdbc;

    public FeePeriodRepository(NamedParameterJdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    public List<FeePeriodResponse> findAll() {
        return jdbc.query("SELECT id_ky_thu, ma_ky, ten_ky, tu_ngay, den_ngay, han_nop, trang_thai, chot_luc "
                + "FROM KY_THU ORDER BY tu_ngay DESC, id_ky_thu DESC", ROW_MAPPER);
    }

    public Optional<FeePeriodResponse> findById(long id) {
        return jdbc.query("SELECT id_ky_thu, ma_ky, ten_ky, tu_ngay, den_ngay, han_nop, trang_thai, chot_luc "
                        + "FROM KY_THU WHERE id_ky_thu = :id",
                new MapSqlParameterSource("id", id), rs -> rs.next()
                        ? Optional.of(ROW_MAPPER.mapRow(rs, 0)) : Optional.empty());
    }
}

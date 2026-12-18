package com.cnpmn22.backend.repository;

import java.util.List;
import java.util.Optional;
import java.time.LocalDate;

import org.springframework.jdbc.core.RowMapper;
import org.springframework.jdbc.core.namedparam.MapSqlParameterSource;
import org.springframework.jdbc.core.namedparam.NamedParameterJdbcTemplate;
import org.springframework.jdbc.support.GeneratedKeyHolder;
import org.springframework.jdbc.support.KeyHolder;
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

    public boolean existsByCode(String code) {
        Integer count = jdbc.queryForObject("SELECT COUNT(*) FROM KY_THU WHERE ma_ky = :code",
                new MapSqlParameterSource("code", code), Integer.class);
        return count != null && count > 0;
    }

    public boolean overlaps(LocalDate startDate, LocalDate endDate) {
        Integer count = jdbc.queryForObject("SELECT COUNT(*) FROM KY_THU "
                        + "WHERE loai_ky = 'DINH_KY' AND tu_ngay < :endDate AND :startDate < den_ngay",
                new MapSqlParameterSource().addValue("startDate", startDate).addValue("endDate", endDate),
                Integer.class);
        return count != null && count > 0;
    }

    public long insert(String code, String name, LocalDate startDate, LocalDate endDate, LocalDate dueDate) {
        KeyHolder keyHolder = new GeneratedKeyHolder();
        jdbc.update("""
                INSERT INTO KY_THU(ma_ky, ten_ky, tu_ngay, den_ngay, han_nop, trang_thai)
                VALUES (:code, :name, :startDate, :endDate, :dueDate, 'DANG_LAP')
                """, new MapSqlParameterSource().addValue("code", code).addValue("name", name)
                .addValue("startDate", startDate).addValue("endDate", endDate).addValue("dueDate", dueDate),
                keyHolder, new String[] { "id_ky_thu" });
        Number key = keyHolder.getKey();
        if (key == null) throw new IllegalStateException("Không lấy được mã kỳ thu vừa tạo");
        return key.longValue();
    }

    public boolean existsByCode(String code, long exceptId) {
        Integer count = jdbc.queryForObject("SELECT COUNT(*) FROM KY_THU "
                        + "WHERE ma_ky = :code AND id_ky_thu <> :exceptId",
                new MapSqlParameterSource().addValue("code", code).addValue("exceptId", exceptId), Integer.class);
        return count != null && count > 0;
    }

    public boolean overlaps(LocalDate startDate, LocalDate endDate, long exceptId) {
        Integer count = jdbc.queryForObject("SELECT COUNT(*) FROM KY_THU "
                        + "WHERE loai_ky = 'DINH_KY' AND id_ky_thu <> :exceptId "
                        + "AND tu_ngay < :endDate AND :startDate < den_ngay",
                new MapSqlParameterSource().addValue("exceptId", exceptId)
                        .addValue("startDate", startDate).addValue("endDate", endDate), Integer.class);
        return count != null && count > 0;
    }

    public boolean isVoluntaryCampaignPeriod(long id) {
        Integer count = jdbc.queryForObject("""
                SELECT COUNT(*) FROM DOT_VAN_DONG_TU_NGUYEN WHERE id_ky_thu = :id
                """, new MapSqlParameterSource("id", id), Integer.class);
        return count != null && count > 0;
    }

    public boolean hasPayables(long id) {
        Integer count = jdbc.queryForObject("SELECT COUNT(*) FROM KHOAN_PHAI_NOP WHERE id_ky_thu = :id",
                new MapSqlParameterSource("id", id), Integer.class);
        return count != null && count > 0;
    }

    public int update(long id, String code, String name, LocalDate startDate, LocalDate endDate, LocalDate dueDate) {
        return jdbc.update("""
                UPDATE KY_THU SET ma_ky = :code, ten_ky = :name, tu_ngay = :startDate,
                    den_ngay = :endDate, han_nop = :dueDate
                WHERE id_ky_thu = :id
                """, new MapSqlParameterSource().addValue("id", id).addValue("code", code)
                .addValue("name", name).addValue("startDate", startDate).addValue("endDate", endDate)
                .addValue("dueDate", dueDate));
    }

    public Optional<FeePeriodResponse> findByIdForUpdate(long id) {
        return jdbc.query("SELECT id_ky_thu, ma_ky, ten_ky, tu_ngay, den_ngay, han_nop, trang_thai, chot_luc "
                        + "FROM KY_THU WHERE id_ky_thu = :id FOR UPDATE",
                new MapSqlParameterSource("id", id), rs -> rs.next()
                        ? Optional.of(ROW_MAPPER.mapRow(rs, 0)) : Optional.empty());
    }

    public int close(long id) {
        return jdbc.update("UPDATE KY_THU SET trang_thai = 'DA_CHOT', chot_luc = CURRENT_TIMESTAMP "
                + "WHERE id_ky_thu = :id AND chot_luc IS NULL", new MapSqlParameterSource("id", id));
    }

}

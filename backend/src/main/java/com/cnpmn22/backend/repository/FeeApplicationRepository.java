package com.cnpmn22.backend.repository;

import java.time.LocalDate;
import java.util.List;

import org.springframework.jdbc.core.namedparam.MapSqlParameterSource;
import org.springframework.jdbc.core.namedparam.NamedParameterJdbcTemplate;
import org.springframework.stereotype.Repository;

@Repository
public class FeeApplicationRepository {
    private final NamedParameterJdbcTemplate jdbc;

    public FeeApplicationRepository(NamedParameterJdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    public Configuration findConfiguration(long id) {
        return jdbc.query("""
                SELECT c.id_cau_hinh, c.tu_ngay, l.trang_thai,
                       COALESCE(c.den_ngay, (SELECT MIN(next_config.tu_ngay)
                         FROM CAU_HINH_PHI next_config
                         WHERE next_config.id_loai_thu = c.id_loai_thu
                           AND next_config.tu_ngay > c.tu_ngay)) AS den_ngay
                FROM CAU_HINH_PHI c
                JOIN LOAI_KHOAN_THU l ON l.id_loai_thu = c.id_loai_thu
                WHERE c.id_cau_hinh = :id
                FOR UPDATE
                """, new MapSqlParameterSource("id", id), rs -> {
                    if (!rs.next()) return null;
                    java.sql.Date validTo = rs.getDate("den_ngay");
                    return new Configuration(rs.getLong("id_cau_hinh"), rs.getDate("tu_ngay").toLocalDate(),
                            rs.getString("trang_thai"),
                            validTo == null ? null : validTo.toLocalDate());
                });
    }

    public List<Long> findMissingApartments(List<Long> apartmentIds) {
        return jdbc.query("SELECT id_can_ho FROM CAN_HO WHERE id_can_ho IN (:ids)",
                new MapSqlParameterSource("ids", apartmentIds), (rs, row) -> rs.getLong(1));
    }

    public boolean hasOverlappingApplication(long configurationId, long apartmentId,
            LocalDate validFrom, LocalDate validTo) {
        Integer count = jdbc.queryForObject("""
                SELECT COUNT(*)
                FROM AP_DUNG_PHI a
                JOIN CAU_HINH_PHI existing_config ON existing_config.id_cau_hinh = a.id_cau_hinh
                JOIN CAU_HINH_PHI new_config ON new_config.id_cau_hinh = :configurationId
                WHERE a.id_can_ho = :apartmentId
                  AND existing_config.id_loai_thu = new_config.id_loai_thu
                  AND a.tu_ngay < COALESCE(:validTo, '9999-12-31')
                  AND :validFrom < COALESCE(a.den_ngay, '9999-12-31')
                """, new MapSqlParameterSource().addValue("configurationId", configurationId)
                .addValue("apartmentId", apartmentId).addValue("validFrom", validFrom)
                .addValue("validTo", validTo), Integer.class);
        return count != null && count > 0;
    }

    public void insert(long configurationId, long apartmentId, LocalDate validFrom, LocalDate validTo) {
        jdbc.update("""
                INSERT INTO AP_DUNG_PHI(id_cau_hinh, id_can_ho, tu_ngay, den_ngay)
                VALUES (:configurationId, :apartmentId, :validFrom, :validTo)
                """, new MapSqlParameterSource().addValue("configurationId", configurationId)
                .addValue("apartmentId", apartmentId).addValue("validFrom", validFrom).addValue("validTo", validTo));
    }

    public record Configuration(long id, LocalDate validFrom, String categoryStatus, LocalDate validTo) {
    }
}

package com.cnpmn22.backend.repository;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

import org.springframework.jdbc.core.namedparam.MapSqlParameterSource;
import org.springframework.jdbc.core.namedparam.NamedParameterJdbcTemplate;
import org.springframework.stereotype.Repository;

import com.cnpmn22.backend.dto.AreaFeeLine;
import com.cnpmn22.backend.dto.AreaFeeTierCalculation;

@Repository
public class AreaFeeRepository {
    private final NamedParameterJdbcTemplate jdbc;

    public AreaFeeRepository(NamedParameterJdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    public Period findPeriod(long id, boolean lock) {
        String sql = "SELECT id_ky_thu, ma_ky, tu_ngay, den_ngay, chot_luc FROM KY_THU WHERE id_ky_thu = :id"
                + (lock ? " FOR UPDATE" : "");
        return jdbc.query(sql, new MapSqlParameterSource("id", id), rs -> {
            if (!rs.next()) return null;
            java.sql.Timestamp closedAt = rs.getTimestamp("chot_luc");
            return new Period(rs.getLong("id_ky_thu"), rs.getString("ma_ky"),
                    rs.getDate("tu_ngay").toLocalDate(), rs.getDate("den_ngay").toLocalDate(),
                    closedAt != null);
        });
    }

    public List<Candidate> findCandidates(long periodId, LocalDate periodStart) {
        List<Candidate> candidates = jdbc.query("""
                SELECT a.id_ap_dung, a.id_can_ho, h.ma_can_ho, l.ma_loai,
                       c.id_cau_hinh, c.cach_tinh, c.che_do_bac_thang, c.don_gia,
                       c.quy_tac_lam_tron, h.dien_tich, l.nhom_khoan_thu
                FROM AP_DUNG_PHI a
                JOIN CAN_HO h ON h.id_can_ho = a.id_can_ho
                JOIN CAU_HINH_PHI c ON c.id_cau_hinh = a.id_cau_hinh
                JOIN LOAI_KHOAN_THU l ON l.id_loai_thu = c.id_loai_thu
                WHERE a.tu_ngay <= :periodStart AND (a.den_ngay IS NULL OR a.den_ngay > :periodStart)
                  AND c.tu_ngay <= :periodStart AND (c.den_ngay IS NULL OR c.den_ngay > :periodStart)
                  AND c.cach_tinh IN ('DIEN_TICH', 'DIEN_TICH_BAC_THANG')
                ORDER BY h.id_can_ho, l.id_loai_thu
                """, new MapSqlParameterSource().addValue("periodStart", periodStart).addValue("periodId", periodId),
                (rs, row) -> {
                    long applicationId = rs.getLong("id_ap_dung");
                    long configurationId = rs.getLong("id_cau_hinh");
                    return new Candidate(applicationId, rs.getLong("id_can_ho"), rs.getString("ma_can_ho"),
                            rs.getString("ma_loai"), configurationId, rs.getString("cach_tinh"),
                            rs.getString("che_do_bac_thang"), rs.getBigDecimal("don_gia"),
                            rs.getString("quy_tac_lam_tron"), rs.getString("nhom_khoan_thu"),
                            rs.getBigDecimal("dien_tich"), findTiers(configurationId),
                            findExistingPayable(applicationId, periodId));
                });
        return candidates;
    }

    private List<Tier> findTiers(long configurationId) {
        return jdbc.query("SELECT thu_tu, tu_muc, den_muc, don_gia FROM CAU_HINH_PHI_BAC_THANG "
                        + "WHERE id_cau_hinh = :id ORDER BY thu_tu",
                new MapSqlParameterSource("id", configurationId), (rs, row) ->
                        new Tier(rs.getInt("thu_tu"), rs.getBigDecimal("tu_muc"),
                                rs.getBigDecimal("den_muc"), rs.getBigDecimal("don_gia")));
    }

    private Long findExistingPayable(long applicationId, long periodId) {
        return jdbc.query("""
                SELECT k.id_khoan_nop FROM KHOAN_PHAI_NOP k
                JOIN KY_THU y ON y.id_ky_thu = k.id_ky_thu
                WHERE k.id_ap_dung = :applicationId AND y.id_ky_thu = :periodId
                """, new MapSqlParameterSource().addValue("applicationId", applicationId)
                .addValue("periodId", periodId), rs -> rs.next() ? rs.getLong(1) : null);
    }

    public record Period(long id, String code, LocalDate start, LocalDate end, boolean closed) {
    }

    public record Candidate(long applicationId, long apartmentId, String apartmentCode, String feeCode,
            long configurationId, String method, String tierMode, BigDecimal unitPrice, String roundingRule,
            String feeGroup, BigDecimal area, List<Tier> tiers, Long existingPayableId) {
    }

    public record Tier(int order, BigDecimal from, BigDecimal to, BigDecimal unitPrice) {
    }
}

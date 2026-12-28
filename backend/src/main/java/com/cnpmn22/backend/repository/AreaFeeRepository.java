package com.cnpmn22.backend.repository;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

import org.springframework.jdbc.core.namedparam.MapSqlParameterSource;
import org.springframework.jdbc.core.namedparam.NamedParameterJdbcTemplate;
import org.springframework.jdbc.support.GeneratedKeyHolder;
import org.springframework.jdbc.support.KeyHolder;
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
        return findCandidates(periodId, periodStart, null);
    }

    public List<Candidate> findCandidates(long periodId, LocalDate periodStart, Long buildingId) {
        String buildingFilter = buildingId == null ? "" : " AND h.id_toa = :buildingId";
        List<Candidate> candidates = jdbc.query("""
                SELECT a.id_ap_dung, a.id_can_ho, h.ma_can_ho, l.ma_loai, l.id_loai_thu,
                       c.id_cau_hinh, c.cach_tinh, c.che_do_bac_thang, c.don_gia,
                       c.quy_tac_lam_tron, h.dien_tich, l.nhom_khoan_thu
                FROM AP_DUNG_PHI a
                JOIN CAN_HO h ON h.id_can_ho = a.id_can_ho
                JOIN CAU_HINH_PHI c ON c.id_cau_hinh = a.id_cau_hinh
                JOIN LOAI_KHOAN_THU l ON l.id_loai_thu = c.id_loai_thu
                WHERE a.tu_ngay <= :periodStart AND (a.den_ngay IS NULL OR a.den_ngay > :periodStart)
                  AND c.tu_ngay <= :periodStart AND (c.den_ngay IS NULL OR c.den_ngay > :periodStart)
                  AND l.trang_thai = 'HOAT_DONG'
                  AND c.cach_tinh IN ('DIEN_TICH', 'DIEN_TICH_BAC_THANG', 'CO_DINH')
                """ + buildingFilter + """
                ORDER BY h.id_can_ho, l.id_loai_thu
                """, new MapSqlParameterSource().addValue("periodStart", periodStart).addValue("periodId", periodId)
                        .addValue("buildingId", buildingId),
                (rs, row) -> {
                    long applicationId = rs.getLong("id_ap_dung");
                    long configurationId = rs.getLong("id_cau_hinh");
                    return new Candidate(applicationId, rs.getLong("id_can_ho"), rs.getString("ma_can_ho"),
                            rs.getString("ma_loai"), rs.getLong("id_loai_thu"), configurationId,
                            rs.getString("cach_tinh"),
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

    private ExistingPayable findExistingPayable(long applicationId, long periodId) {
        return jdbc.query("""
                SELECT k.id_khoan_nop, k.so_luong_chot, k.don_gia_chot, k.so_tien
                FROM KHOAN_PHAI_NOP k WHERE k.id_ap_dung = :applicationId AND k.id_ky_thu = :periodId
                """, new MapSqlParameterSource().addValue("applicationId", applicationId)
                .addValue("periodId", periodId), rs -> rs.next()
                        ? new ExistingPayable(rs.getLong("id_khoan_nop"), rs.getBigDecimal("so_luong_chot"),
                                rs.getBigDecimal("don_gia_chot"), rs.getBigDecimal("so_tien"))
                        : null);
    }

    public Long insertPayable(Candidate candidate, Period period, BigDecimal quantity, BigDecimal unitPrice,
            BigDecimal amount, String snapshot) {
        var parameters = new MapSqlParameterSource().addValue("applicationId", candidate.applicationId())
                .addValue("periodId", period.id()).addValue("quantity", quantity)
                .addValue("unitPrice", unitPrice).addValue("amount", amount)
                .addValue("feeGroup", candidate.feeGroup()).addValue("snapshot", snapshot);
        KeyHolder keyHolder = new GeneratedKeyHolder();
        jdbc.update("""
                INSERT INTO KHOAN_PHAI_NOP
                  (id_ap_dung, id_ky_thu, so_luong_chot, don_gia_chot, so_tien, nhom_thu_chot, can_cu_tinh_chot)
                VALUES (:applicationId, :periodId, :quantity, :unitPrice, :amount, :feeGroup, :snapshot)
                """, parameters, keyHolder, new String[] { "id_khoan_nop" });
        Number key = keyHolder.getKey();
        if (key == null) throw new IllegalStateException("Không lấy được mã khoản phải nộp vừa tạo");
        return key.longValue();
    }

    public boolean lockActiveCategory(long categoryId) {
        return jdbc.query("SELECT trang_thai FROM LOAI_KHOAN_THU WHERE id_loai_thu = :id FOR UPDATE",
                new MapSqlParameterSource("id", categoryId), rs -> rs.next() && "HOAT_DONG".equals(rs.getString(1)));
    }

    public record Period(long id, String code, LocalDate start, LocalDate end, boolean closed) {
    }

    public record Candidate(long applicationId, long apartmentId, String apartmentCode, String feeCode,
            long feeCategoryId, long configurationId, String method, String tierMode, BigDecimal unitPrice, String roundingRule,
            String feeGroup, BigDecimal area, List<Tier> tiers, ExistingPayable existingPayable) {
    }

    public record Tier(int order, BigDecimal from, BigDecimal to, BigDecimal unitPrice) {
    }

    public record ExistingPayable(long id, BigDecimal quantity, BigDecimal unitPrice, BigDecimal amount) {
    }
}

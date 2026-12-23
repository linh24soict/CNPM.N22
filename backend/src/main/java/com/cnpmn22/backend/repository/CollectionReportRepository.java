package com.cnpmn22.backend.repository;

import java.math.BigDecimal;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;

import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;

@Repository
public class CollectionReportRepository {
    private final JdbcTemplate jdbc;

    public CollectionReportRepository(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    public List<ReportRow> summarize(Long periodId, Long buildingId) {
        StringBuilder sql = new StringBuilder("""
                SELECT p.id_ky_thu, p.ma_ky, p.ten_ky, t.id_toa, t.ma_toa, t.ten_toa,
                       COUNT(DISTINCT h.id_can_ho) AS so_can_ho,
                       COALESCE(SUM(k.so_tien), 0) AS phai_thu,
                       COALESCE(SUM(COALESCE(pb.da_thanh_toan, 0)), 0) AS da_thu
                FROM KHOAN_PHAI_NOP k
                JOIN KY_THU p ON p.id_ky_thu = k.id_ky_thu
                JOIN AP_DUNG_PHI a ON a.id_ap_dung = k.id_ap_dung
                JOIN CAN_HO h ON h.id_can_ho = a.id_can_ho
                JOIN TOA_NHA t ON t.id_toa = h.id_toa
                LEFT JOIN (
                    SELECT id_khoan_nop, SUM(so_tien_phan_bo) AS da_thanh_toan
                    FROM PHAN_BO_THANH_TOAN
                    GROUP BY id_khoan_nop
                ) pb ON pb.id_khoan_nop = k.id_khoan_nop
                WHERE 1 = 1
                """);
        if (periodId != null) sql.append(" AND p.id_ky_thu = ?");
        if (buildingId != null) sql.append(" AND t.id_toa = ?");
        sql.append(" GROUP BY p.id_ky_thu, p.ma_ky, p.ten_ky, p.tu_ngay, t.id_toa, t.ma_toa, t.ten_toa")
                .append(" ORDER BY p.tu_ngay DESC, t.ma_toa");

        if (periodId != null && buildingId != null) {
            return jdbc.query(sql.toString(), this::mapRow, periodId, buildingId);
        }
        if (periodId != null) return jdbc.query(sql.toString(), this::mapRow, periodId);
        if (buildingId != null) return jdbc.query(sql.toString(), this::mapRow, buildingId);
        return jdbc.query(sql.toString(), this::mapRow);
    }

    public List<DetailedRow> findItems(Long periodId, Long buildingId, Long feeTypeId, Long apartmentId,
            String keyword) {
        StringBuilder sql = new StringBuilder("""
                SELECT k.id_khoan_nop, ky.id_ky_thu, ky.ma_ky, ky.ten_ky,
                       t.id_toa, t.ma_toa, t.ten_toa, h.id_can_ho, h.ma_can_ho,
                       l.id_loai_thu, l.ten_loai, k.so_tien AS phai_thu,
                       COALESCE(pb.da_thu, 0) AS da_thu, ky.han_nop
                FROM KHOAN_PHAI_NOP k
                JOIN AP_DUNG_PHI a ON a.id_ap_dung = k.id_ap_dung
                JOIN CAN_HO h ON h.id_can_ho = a.id_can_ho
                JOIN TOA_NHA t ON t.id_toa = h.id_toa
                JOIN CAU_HINH_PHI c ON c.id_cau_hinh = a.id_cau_hinh
                JOIN LOAI_KHOAN_THU l ON l.id_loai_thu = c.id_loai_thu
                JOIN KY_THU ky ON ky.id_ky_thu = k.id_ky_thu
                LEFT JOIN (
                    SELECT id_khoan_nop, SUM(so_tien_phan_bo) AS da_thu
                    FROM PHAN_BO_THANH_TOAN
                    GROUP BY id_khoan_nop
                ) pb ON pb.id_khoan_nop = k.id_khoan_nop
                WHERE 1 = 1
                """);
        List<Object> parameters = new ArrayList<>();
        if (periodId != null) {
            sql.append(" AND ky.id_ky_thu = ?");
            parameters.add(periodId);
        }
        if (buildingId != null) {
            sql.append(" AND t.id_toa = ?");
            parameters.add(buildingId);
        }
        if (feeTypeId != null) {
            sql.append(" AND l.id_loai_thu = ?");
            parameters.add(feeTypeId);
        }
        if (apartmentId != null) {
            sql.append(" AND h.id_can_ho = ?");
            parameters.add(apartmentId);
        }
        if (keyword != null && !keyword.isBlank()) {
            String escapedKeyword = keyword.replace("!", "!!").replace("%", "!%").replace("_", "!_");
            sql.append(" AND h.ma_can_ho LIKE ? ESCAPE '!' ");
            parameters.add("%" + escapedKeyword + "%");
        }
        sql.append(" ORDER BY ky.tu_ngay DESC, t.ma_toa, h.ma_can_ho, l.ten_loai, k.id_khoan_nop");
        return jdbc.query(sql.toString(), this::mapDetailedRow, parameters.toArray());
    }

    private ReportRow mapRow(ResultSet rs, int rowNumber) throws SQLException {
        BigDecimal receivable = rs.getBigDecimal("phai_thu");
        BigDecimal collected = rs.getBigDecimal("da_thu");
        return new ReportRow(rs.getLong("id_ky_thu"), rs.getString("ma_ky"), rs.getString("ten_ky"),
                rs.getLong("id_toa"), rs.getString("ma_toa"), rs.getString("ten_toa"),
                rs.getLong("so_can_ho"), receivable, collected,
                receivable.subtract(collected).max(BigDecimal.ZERO));
    }

    private DetailedRow mapDetailedRow(ResultSet rs, int rowNumber) throws SQLException {
        return new DetailedRow(rs.getLong("id_khoan_nop"), rs.getLong("id_ky_thu"),
                rs.getString("ma_ky"), rs.getString("ten_ky"), rs.getLong("id_toa"),
                rs.getString("ma_toa"), rs.getString("ten_toa"), rs.getLong("id_can_ho"),
                rs.getString("ma_can_ho"), rs.getLong("id_loai_thu"), rs.getString("ten_loai"),
                rs.getBigDecimal("phai_thu"), rs.getBigDecimal("da_thu"),
                rs.getDate("han_nop").toLocalDate());
    }

    public record ReportRow(long periodId, String periodCode, String periodName,
            long buildingId, String buildingCode, String buildingName, long apartmentCount,
            BigDecimal receivableAmount, BigDecimal collectedAmount, BigDecimal outstandingAmount) {
    }

    public record DetailedRow(long payableId, long periodId, String periodCode, String periodName,
            long buildingId, String buildingCode, String buildingName, long apartmentId, String apartmentCode,
            long feeTypeId, String feeTypeName, BigDecimal receivableAmount, BigDecimal collectedAmount,
            LocalDate dueDate) {
    }
}

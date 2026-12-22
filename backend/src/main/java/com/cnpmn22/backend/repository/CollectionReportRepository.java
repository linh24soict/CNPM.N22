package com.cnpmn22.backend.repository;

import java.math.BigDecimal;
import java.sql.ResultSet;
import java.sql.SQLException;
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

    private ReportRow mapRow(ResultSet rs, int rowNumber) throws SQLException {
        BigDecimal receivable = rs.getBigDecimal("phai_thu");
        BigDecimal collected = rs.getBigDecimal("da_thu");
        return new ReportRow(rs.getLong("id_ky_thu"), rs.getString("ma_ky"), rs.getString("ten_ky"),
                rs.getLong("id_toa"), rs.getString("ma_toa"), rs.getString("ten_toa"),
                rs.getLong("so_can_ho"), receivable, collected,
                receivable.subtract(collected).max(BigDecimal.ZERO));
    }

    public record ReportRow(long periodId, String periodCode, String periodName,
            long buildingId, String buildingCode, String buildingName, long apartmentCount,
            BigDecimal receivableAmount, BigDecimal collectedAmount, BigDecimal outstandingAmount) {
    }
}

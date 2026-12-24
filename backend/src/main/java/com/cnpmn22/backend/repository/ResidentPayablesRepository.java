package com.cnpmn22.backend.repository;

import java.math.BigDecimal;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.time.LocalDate;
import java.util.List;

import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;

import tools.jackson.core.JacksonException;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;

@Repository
public class ResidentPayablesRepository {
    private final JdbcTemplate jdbc;
    private final ObjectMapper objectMapper;

    public ResidentPayablesRepository(JdbcTemplate jdbc, ObjectMapper objectMapper) {
        this.jdbc = jdbc;
        this.objectMapper = objectMapper;
    }

    public List<PayableRow> findForAccount(long accountId, Long periodId) {
        boolean hasAllocationTable = hasTable("PHAN_BO_THANH_TOAN");
        String paidExpr = hasAllocationTable
                ? """
                  COALESCE((SELECT SUM(pb.so_tien_phan_bo) FROM PHAN_BO_THANH_TOAN pb
                            WHERE pb.id_khoan_nop = k.id_khoan_nop), 0) AS paid
                  """
                : "CAST(0 AS DECIMAL(14,2)) AS paid";

        String periodFilter = periodId == null ? "" : " AND p.id_ky_thu = ?";
        String sql = """
                SELECT h.id_can_ho, h.ma_can_ho, p.id_ky_thu, p.ma_ky, p.tu_ngay, p.han_nop,
                       k.id_khoan_nop, l.ma_loai, l.ten_loai, k.so_luong_chot, k.don_gia_chot,
                       k.so_tien, k.can_cu_tinh_chot,
<<<<<<< HEAD
                       (SELECT COALESCE(SUM(pb.so_tien_phan_bo), 0)
                        FROM PHAN_BO_THANH_TOAN pb WHERE pb.id_khoan_nop = k.id_khoan_nop) AS da_thanh_toan
=======
                       p.ten_ky, l.id_loai_thu, c.id_cau_hinh, k.nhom_thu_chot,
                       CASE WHEN p.han_nop < CURRENT_DATE THEN TRUE ELSE FALSE END AS overdue,
                """ + paidExpr + """
>>>>>>> origin/develop
                FROM QUYEN_CAN_HO q
                JOIN CAN_HO h ON h.id_can_ho = q.id_can_ho
                JOIN AP_DUNG_PHI a ON a.id_can_ho = h.id_can_ho
                JOIN KHOAN_PHAI_NOP k ON k.id_ap_dung = a.id_ap_dung
                JOIN KY_THU p ON p.id_ky_thu = k.id_ky_thu
                JOIN CAU_HINH_PHI c ON c.id_cau_hinh = a.id_cau_hinh
                JOIN LOAI_KHOAN_THU l ON l.id_loai_thu = c.id_loai_thu
                WHERE q.id_tai_khoan = ?
                  AND q.cap_luc <= CURRENT_TIMESTAMP
                  AND (q.thu_hoi_luc IS NULL OR q.thu_hoi_luc > CURRENT_TIMESTAMP)
                """ + periodFilter + " ORDER BY h.ma_can_ho, p.tu_ngay DESC, l.ten_loai, k.id_khoan_nop";

        if (periodId == null) {
            return jdbc.query(sql, this::mapRow, accountId);
        }
        return jdbc.query(sql, this::mapRow, accountId, periodId);
    }

    private boolean hasTable(String tableName) {
        Integer count = jdbc.queryForObject("""
                SELECT COUNT(*) FROM information_schema.tables
                WHERE UPPER(table_name) = UPPER(?)
                """, Integer.class, tableName);
        return count != null && count > 0;
    }
    private PayableRow mapRow(ResultSet rs, int rowNumber) throws SQLException {
        try {
            JsonNode details = objectMapper.readTree(rs.getString("can_cu_tinh_chot"));
            return new PayableRow(rs.getLong("id_can_ho"), rs.getString("ma_can_ho"),
                    rs.getLong("id_ky_thu"), rs.getString("ma_ky"), rs.getDate("tu_ngay").toLocalDate(),
                    rs.getDate("han_nop").toLocalDate(), rs.getLong("id_khoan_nop"), rs.getString("ma_loai"),
                    rs.getString("ten_loai"), rs.getBigDecimal("so_luong_chot"),
<<<<<<< HEAD
                    rs.getBigDecimal("don_gia_chot"), rs.getBigDecimal("so_tien"),
                    rs.getBigDecimal("da_thanh_toan"), details);
=======
                    rs.getBigDecimal("don_gia_chot"), rs.getBigDecimal("so_tien"), details,
                    rs.getString("ten_ky"), rs.getLong("id_loai_thu"), rs.getLong("id_cau_hinh"),
                    rs.getString("nhom_thu_chot"), rs.getBoolean("overdue"), rs.getBigDecimal("paid"));
>>>>>>> origin/develop
        } catch (JacksonException exception) {
            throw new IllegalStateException("Không thể đọc căn cứ tính khoản phải nộp", exception);
        }
    }

    public record PayableRow(
            Long apartmentId,
            String apartmentCode,
            Long periodId,
            String periodCode,
            LocalDate periodStart,
            LocalDate dueDate,
            Long payableId,
            String feeCode,
            String feeName,
            BigDecimal quantity,
            BigDecimal unitPrice,
            BigDecimal amount,
<<<<<<< HEAD
            BigDecimal paidAmount,
            JsonNode calculationBasis) {
=======
            JsonNode calculationBasis,
            String periodName,
            Long categoryId,
            Long configurationId,
            String group,
            boolean overdue,
            BigDecimal paidAmount) {
>>>>>>> origin/develop
    }
}

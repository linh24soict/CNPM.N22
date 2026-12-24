package com.cnpmn22.backend.repository;

import java.math.BigDecimal;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.util.List;

import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;

import tools.jackson.core.JacksonException;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;

@Repository
public class FeeObligationsRepository {
    private final JdbcTemplate jdbc;
    private final ObjectMapper objectMapper;

    public FeeObligationsRepository(JdbcTemplate jdbc, ObjectMapper objectMapper) {
        this.jdbc = jdbc;
        this.objectMapper = objectMapper;
    }

    public List<ObligationRow> findByPeriod(long periodId, Long buildingId) {
        String buildingFilter = buildingId == null ? "" : " AND h.id_toa = ?";
        String sql = """
                SELECT k.id_khoan_nop, h.id_can_ho, h.ma_can_ho, l.ma_loai, l.ten_loai,
                       k.so_luong_chot, k.don_gia_chot, k.so_tien, k.can_cu_tinh_chot,
<<<<<<< HEAD
                       (SELECT COALESCE(SUM(pb.so_tien_phan_bo), 0)
                        FROM PHAN_BO_THANH_TOAN pb WHERE pb.id_khoan_nop = k.id_khoan_nop) AS da_thanh_toan
=======
                       k.nhom_thu_chot, p.han_nop < CURRENT_DATE AS overdue,
                       COALESCE((SELECT SUM(pb.so_tien_phan_bo) FROM PHAN_BO_THANH_TOAN pb
                                 WHERE pb.id_khoan_nop = k.id_khoan_nop), 0) AS paid
>>>>>>> origin/develop
                FROM KHOAN_PHAI_NOP k
                JOIN KY_THU p ON p.id_ky_thu = k.id_ky_thu
                JOIN AP_DUNG_PHI a ON a.id_ap_dung = k.id_ap_dung
                JOIN CAN_HO h ON h.id_can_ho = a.id_can_ho
                JOIN CAU_HINH_PHI c ON c.id_cau_hinh = a.id_cau_hinh
                JOIN LOAI_KHOAN_THU l ON l.id_loai_thu = c.id_loai_thu
                WHERE p.id_ky_thu = ?
                """ + buildingFilter + """
                ORDER BY h.ma_can_ho, l.ten_loai, k.id_khoan_nop
                """;
        if (buildingId == null) {
            return jdbc.query(sql, this::mapRow, periodId);
        }
        return jdbc.query(sql, this::mapRow, periodId, buildingId);
    }

    private ObligationRow mapRow(ResultSet rs, int rowNumber) throws SQLException {
        try {
            JsonNode basis = objectMapper.readTree(rs.getString("can_cu_tinh_chot"));
            return new ObligationRow(rs.getLong("id_khoan_nop"), rs.getLong("id_can_ho"),
                    rs.getString("ma_can_ho"), rs.getString("ma_loai"), rs.getString("ten_loai"),
                    rs.getBigDecimal("so_luong_chot"), rs.getBigDecimal("don_gia_chot"),
<<<<<<< HEAD
                    rs.getBigDecimal("so_tien"), rs.getBigDecimal("da_thanh_toan"), basis);
=======
                    rs.getBigDecimal("so_tien"), basis, rs.getString("nhom_thu_chot"),
                    rs.getBoolean("overdue"), rs.getBigDecimal("paid"));
>>>>>>> origin/develop
        } catch (JacksonException exception) {
            throw new IllegalStateException("Không thể đọc căn cứ tính khoản phải nộp", exception);
        }
    }

    public record ObligationRow(long payableId, long apartmentId, String apartmentCode,
            String feeCode, String feeName, BigDecimal quantity, BigDecimal unitPrice,
<<<<<<< HEAD
            BigDecimal amount, BigDecimal paidAmount, JsonNode calculationBasis) {
=======
            BigDecimal amount, JsonNode calculationBasis, String group, boolean overdue,
            BigDecimal paidAmount) {
>>>>>>> origin/develop
    }
}

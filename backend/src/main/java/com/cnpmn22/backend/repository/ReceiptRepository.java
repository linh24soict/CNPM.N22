package com.cnpmn22.backend.repository;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Objects;
import java.util.Optional;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.core.RowMapper;
import org.springframework.jdbc.core.namedparam.MapSqlParameterSource;
import org.springframework.jdbc.core.namedparam.NamedParameterJdbcTemplate;
import org.springframework.stereotype.Repository;

@Repository
public class ReceiptRepository {
    public record Receipt(String receiptNumber, String paymentId, String apartmentId, String apartmentCode,
            String buildingName, BigDecimal receivedAmount, String source, String externalReference,
            LocalDateTime receivedAt, LocalDateTime confirmedAt, LocalDateTime issuedAt, String confirmedBy) {}
    public record Allocation(String periodId, String periodCode, String periodName, String feeName,
            BigDecimal amount) {}

    private static final String FROM = """
            FROM BIEN_NHAN r JOIN THANH_TOAN t ON t.id_thanh_toan=r.id_thanh_toan
            JOIN CAN_HO h ON h.id_can_ho=t.id_can_ho JOIN TOA_NHA b ON b.id_toa=h.id_toa
            JOIN TAI_KHOAN u ON u.id_tai_khoan=t.id_nguoi_xac_nhan
            WHERE 1=1
            """;
    private static final String SELECT = """
            SELECT r.so_bien_nhan,t.id_thanh_toan,h.id_can_ho,h.ma_can_ho,b.ten_toa,t.so_tien_thuc_nhan,
                   t.nguon_giao_dich,t.ma_giao_dich_ngoai,t.nhan_luc,t.xac_nhan_luc,r.phat_hanh_luc,u.ten_dang_nhap
            """ + FROM;
    private static final RowMapper<Receipt> RECEIPT = (rs, row) -> new Receipt(
            rs.getString(1), rs.getString(2), rs.getString(3), rs.getString(4), rs.getString(5),
            rs.getBigDecimal(6), rs.getString(7), rs.getString(8), rs.getObject(9, LocalDateTime.class),
            rs.getObject(10, LocalDateTime.class), rs.getObject(11, LocalDateTime.class), rs.getString(12));
    private static final String ACCESS = """
             AND EXISTS (SELECT 1 FROM QUYEN_CAN_HO q WHERE q.id_can_ho=h.id_can_ho
                   AND q.id_tai_khoan=:accountId AND q.cap_luc<=CURRENT_TIMESTAMP
                   AND (q.thu_hoi_luc IS NULL OR q.thu_hoi_luc>CURRENT_TIMESTAMP))
            """;
    private final NamedParameterJdbcTemplate jdbc;

    public ReceiptRepository(JdbcTemplate jdbc) {
        this.jdbc = new NamedParameterJdbcTemplate(jdbc);
    }

    public boolean apartmentVisible(long apartmentId, Long accountId) {
        return Objects.requireNonNull(jdbc.queryForObject("""
                SELECT EXISTS (SELECT 1 FROM CAN_HO h WHERE h.id_can_ho=:apartmentId
                """ + (accountId == null ? "" : ACCESS) + ")", parameters(accountId, apartmentId, null),
                Boolean.class));
    }

    public long count(Long accountId, Long apartmentId, Long periodId) {
        return Objects.requireNonNull(jdbc.queryForObject("SELECT COUNT(*) " + FROM
                + filters(accountId, apartmentId, periodId), parameters(accountId, apartmentId, periodId), Long.class));
    }

    public List<Receipt> list(Long accountId, Long apartmentId, Long periodId, int size, int offset) {
        return jdbc.query(SELECT + filters(accountId, apartmentId, periodId)
                + " ORDER BY r.phat_hanh_luc DESC,r.id_bien_nhan DESC LIMIT :size OFFSET :offset",
                parameters(accountId, apartmentId, periodId).addValue("size", size).addValue("offset", offset), RECEIPT);
    }

    public Optional<Receipt> find(String number, Long accountId) {
        return jdbc.query(SELECT + " AND r.so_bien_nhan=:number" + (accountId == null ? "" : ACCESS),
                new MapSqlParameterSource("number", number).addValue("accountId", accountId), RECEIPT)
                .stream().findFirst();
    }

    public List<Allocation> allocations(String paymentId) {
        return jdbc.query("""
                SELECT p.id_ky_thu,p.ma_ky,p.ten_ky,f.ten_loai,pb.so_tien_phan_bo
                FROM PHAN_BO_THANH_TOAN pb JOIN KHOAN_PHAI_NOP k ON k.id_khoan_nop=pb.id_khoan_nop
                JOIN KY_THU p ON p.id_ky_thu=k.id_ky_thu JOIN AP_DUNG_PHI a ON a.id_ap_dung=k.id_ap_dung
                JOIN CAU_HINH_PHI c ON c.id_cau_hinh=a.id_cau_hinh
                JOIN LOAI_KHOAN_THU f ON f.id_loai_thu=c.id_loai_thu
                WHERE pb.id_thanh_toan=:paymentId ORDER BY p.tu_ngay,k.id_khoan_nop
                """, new MapSqlParameterSource("paymentId", Long.parseLong(paymentId)),
                (rs,row) -> new Allocation(rs.getString(1), rs.getString(2), rs.getString(3),
                        rs.getString(4), rs.getBigDecimal(5)));
    }

    private static String filters(Long accountId, Long apartmentId, Long periodId) {
        return (accountId == null ? "" : ACCESS)
                + (apartmentId == null ? "" : " AND h.id_can_ho=:apartmentId")
                + (periodId == null ? "" : """
                     AND EXISTS (SELECT 1 FROM PHAN_BO_THANH_TOAN pb JOIN KHOAN_PHAI_NOP k
                                 ON k.id_khoan_nop=pb.id_khoan_nop WHERE pb.id_thanh_toan=t.id_thanh_toan
                                 AND k.id_ky_thu=:periodId)
                    """);
    }

    private static MapSqlParameterSource parameters(Long accountId, Long apartmentId, Long periodId) {
        return new MapSqlParameterSource("accountId", accountId).addValue("apartmentId", apartmentId)
                .addValue("periodId", periodId);
    }
}

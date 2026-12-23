package com.cnpmn22.backend.repository;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;
import java.util.Objects;
import java.util.Optional;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.core.RowMapper;
import org.springframework.jdbc.core.namedparam.MapSqlParameterSource;
import org.springframework.jdbc.core.namedparam.NamedParameterJdbcTemplate;
import org.springframework.stereotype.Repository;

@Repository
public class ReceiptRepository {
    public record Receipt(String receiptId, String receiptNumber, String paymentId, String apartmentId, String apartmentCode,
            String buildingId, String buildingName, BigDecimal receivedAmount, String source, String externalReference,
            LocalDateTime receivedAt, LocalDateTime confirmedAt, LocalDateTime issuedAt, String confirmedBy, String confirmedById,
            String householdHeadName) {}
    public record Allocation(String paymentItemId, String periodId, String periodCode, String periodName, String feeName,
            BigDecimal amount) {}

    public record Filters(Long accountId, Long apartmentId, Long periodId, String keyword) {}
    public record Totals(long count, BigDecimal receivedAmount) {}
    private record ReceiptAllocation(String paymentId, Allocation allocation) {}

    private static final String FROM = """
            FROM BIEN_NHAN r JOIN THANH_TOAN t ON t.id_thanh_toan=r.id_thanh_toan
            JOIN CAN_HO h ON h.id_can_ho=t.id_can_ho JOIN TOA_NHA b ON b.id_toa=h.id_toa
            JOIN TAI_KHOAN u ON u.id_tai_khoan=t.id_nguoi_xac_nhan
            WHERE 1=1
            """;
    private static final String SELECT = """
            SELECT r.id_bien_nhan,r.so_bien_nhan,t.id_thanh_toan,h.id_can_ho,h.ma_can_ho,b.id_toa,b.ten_toa,t.so_tien_thuc_nhan,
                   t.nguon_giao_dich,t.ma_giao_dich_ngoai,t.nhan_luc,t.xac_nhan_luc,r.phat_hanh_luc,u.ten_dang_nhap,
                   u.id_tai_khoan,
                   (SELECT MAX(p.ho_ten)
                    FROM HO_GIA_DINH ho JOIN THANH_VIEN_HO m ON m.id_ho=ho.id_ho
                    JOIN CA_NHAN p ON p.id_ca_nhan=m.id_ca_nhan
                    WHERE ho.id_can_ho=h.id_can_ho AND m.la_chu_ho=TRUE
                      AND ho.tu_ngay<=DATE(r.phat_hanh_luc)
                      AND (ho.den_ngay IS NULL OR ho.den_ngay>DATE(r.phat_hanh_luc))
                      AND m.tu_ngay<=DATE(r.phat_hanh_luc)
                      AND (m.den_ngay IS NULL OR m.den_ngay>DATE(r.phat_hanh_luc))
                    HAVING COUNT(DISTINCT m.id_ca_nhan)=1) AS household_head_name
            """ + FROM;
    private static final RowMapper<Receipt> RECEIPT = (rs, row) -> new Receipt(
            rs.getString(1), rs.getString(2), rs.getString(3), rs.getString(4), rs.getString(5),
            rs.getString(6), rs.getString(7), rs.getBigDecimal(8), rs.getString(9), rs.getString(10),
            rs.getObject(11, LocalDateTime.class), rs.getObject(12, LocalDateTime.class),
            rs.getObject(13, LocalDateTime.class), rs.getString(14), rs.getString(15), rs.getString(16));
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
                """ + (accountId == null ? "" : ACCESS) + ")", new MapSqlParameterSource("accountId", accountId).addValue("apartmentId", apartmentId),
                Boolean.class));
    }

    public Totals totals(Filters filters) {
        return Objects.requireNonNull(jdbc.queryForObject(
                "SELECT COUNT(*),COALESCE(SUM(t.so_tien_thuc_nhan),0) " + FROM + conditions(filters),
                parameters(filters), (rs, row) -> new Totals(rs.getLong(1), rs.getBigDecimal(2))));
    }

    public List<Receipt> list(Filters filters, int size, int offset) {
        return jdbc.query(SELECT + conditions(filters)
                + " ORDER BY r.phat_hanh_luc DESC,r.id_bien_nhan DESC LIMIT :size OFFSET :offset",
                parameters(filters).addValue("size", size).addValue("offset", offset), RECEIPT);
    }

    public Optional<Receipt> find(String number, Long accountId) {
        return jdbc.query(SELECT + " AND r.so_bien_nhan=:number" + (accountId == null ? "" : ACCESS),
                new MapSqlParameterSource("number", number).addValue("accountId", accountId), RECEIPT)
                .stream().findFirst();
    }

    public Map<String, List<Allocation>> allocations(List<String> paymentIds) {
        if (paymentIds.isEmpty()) return Map.of();
        return jdbc.query("""
                SELECT pb.id_thanh_toan,k.id_khoan_nop,p.id_ky_thu,p.ma_ky,p.ten_ky,f.ten_loai,pb.so_tien_phan_bo
                FROM PHAN_BO_THANH_TOAN pb JOIN KHOAN_PHAI_NOP k ON k.id_khoan_nop=pb.id_khoan_nop
                JOIN KY_THU p ON p.id_ky_thu=k.id_ky_thu JOIN AP_DUNG_PHI a ON a.id_ap_dung=k.id_ap_dung
                JOIN CAU_HINH_PHI c ON c.id_cau_hinh=a.id_cau_hinh
                JOIN LOAI_KHOAN_THU f ON f.id_loai_thu=c.id_loai_thu
                WHERE pb.id_thanh_toan IN (:paymentIds) ORDER BY p.tu_ngay,k.id_khoan_nop
                """, new MapSqlParameterSource("paymentIds", paymentIds.stream().map(Long::valueOf).toList()),
                (rs, row) -> new ReceiptAllocation(rs.getString(1), new Allocation(rs.getString(2), rs.getString(3),
                        rs.getString(4), rs.getString(5), rs.getString(6), rs.getBigDecimal(7))))
                .stream().collect(Collectors.groupingBy(ReceiptAllocation::paymentId,
                        Collectors.mapping(ReceiptAllocation::allocation, Collectors.toList())));
    }

    private static String conditions(Filters filters) {
        return (filters.accountId() == null ? "" : ACCESS)
                + (filters.apartmentId() == null ? "" : " AND h.id_can_ho=:apartmentId")
                + (filters.periodId() == null ? "" : """
                     AND EXISTS (SELECT 1 FROM PHAN_BO_THANH_TOAN pb JOIN KHOAN_PHAI_NOP k
                                 ON k.id_khoan_nop=pb.id_khoan_nop WHERE pb.id_thanh_toan=t.id_thanh_toan
                                 AND k.id_ky_thu=:periodId)
                    """)
                + (filters.keyword().isEmpty() ? "" : """
                     AND (LOCATE(LOWER(:keyword),LOWER(r.so_bien_nhan))>0
                       OR LOCATE(LOWER(:keyword),LOWER(COALESCE(t.ma_giao_dich_ngoai,'')))>0
                       OR LOCATE(LOWER(:keyword),LOWER(h.ma_can_ho))>0
                       OR LOCATE(LOWER(:keyword),LOWER(b.ten_toa))>0)
                    """);
    }

    private static MapSqlParameterSource parameters(Filters filters) {
        return new MapSqlParameterSource("accountId", filters.accountId()).addValue("apartmentId", filters.apartmentId())
                .addValue("periodId", filters.periodId()).addValue("keyword", filters.keyword());
    }
}

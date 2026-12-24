package com.cnpmn22.backend.repository;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Objects;
import java.util.Optional;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.core.namedparam.MapSqlParameterSource;
import org.springframework.jdbc.core.namedparam.NamedParameterJdbcTemplate;
import org.springframework.stereotype.Repository;

@Repository
public class ResidentFinanceRepository {
    public record Filters(Long accountId, Long apartmentId, Long periodId, String feeCode) {}
    public record Debt(String paymentItemId, String apartmentId, String apartmentCode, String periodId,
            String period, String feeCode, String feeName, BigDecimal amount, BigDecimal originalAmount,
            BigDecimal paidAmount, LocalDate dueDate, int daysOverdue, String status, String paymentStatus) {}
    public enum HistoryStatus { CONFIRMED, PENDING_CONFIRM, REJECTED }
    public record Payment(String entryId, String paymentId, String paymentItemId, String apartmentId, String apartmentCode,
            String periodId, String period, String feeCode, String feeName, BigDecimal amount,
            BigDecimal transactionAmount, String source, String externalReference, LocalDateTime paidAt,
            LocalDateTime confirmedAt, HistoryStatus status, String evidenceId, String periodName, String rejectionReason,
            String receiptNumber) {}

    private static final String ACTIVE_ACCESS = """
             AND EXISTS (SELECT 1 FROM QUYEN_CAN_HO q
                 WHERE q.id_can_ho=h.id_can_ho AND q.id_tai_khoan=:accountId
                   AND q.cap_luc<=CURRENT_TIMESTAMP
                   AND (q.thu_hoi_luc IS NULL OR q.thu_hoi_luc>CURRENT_TIMESTAMP))
            """;
    private static final String PAYABLES = """
            FROM CAN_HO h JOIN AP_DUNG_PHI a ON a.id_can_ho=h.id_can_ho
            JOIN KHOAN_PHAI_NOP k ON k.id_ap_dung=a.id_ap_dung
            JOIN KY_THU p ON p.id_ky_thu=k.id_ky_thu
            JOIN CAU_HINH_PHI c ON c.id_cau_hinh=a.id_cau_hinh
            JOIN LOAI_KHOAN_THU f ON f.id_loai_thu=c.id_loai_thu
            """;
    private static final String CONFIRMED_HISTORY = PAYABLES + """
            JOIN PHAN_BO_THANH_TOAN pb ON pb.id_khoan_nop=k.id_khoan_nop
            JOIN THANH_TOAN t ON t.id_thanh_toan=pb.id_thanh_toan
            LEFT JOIN BIEN_NHAN r ON r.id_thanh_toan=t.id_thanh_toan
            """;

    private final NamedParameterJdbcTemplate jdbc;

    public ResidentFinanceRepository(JdbcTemplate jdbc) {
        this.jdbc = new NamedParameterJdbcTemplate(jdbc);
    }

    public Optional<String> apartmentCode(long apartmentId, Long accountId) {
        var parameters = new MapSqlParameterSource("apartmentId", apartmentId).addValue("accountId", accountId);
        return jdbc.queryForList("SELECT h.ma_can_ho FROM CAN_HO h WHERE h.id_can_ho=:apartmentId"
                + (accountId == null ? "" : ACTIVE_ACCESS), parameters, String.class).stream().findFirst();
    }
    public List<Debt> debts(Filters filters, boolean overdueOnly) {
        String sql = """
                SELECT k.id_khoan_nop,h.id_can_ho,h.ma_can_ho,p.id_ky_thu,p.ma_ky,f.ma_loai,f.ten_loai,
                       k.so_tien, p.han_nop, GREATEST(DATEDIFF(CURRENT_DATE,p.han_nop),0) AS days_overdue,
                       COALESCE((SELECT SUM(pb.so_tien_phan_bo) FROM PHAN_BO_THANH_TOAN pb
                                 WHERE pb.id_khoan_nop=k.id_khoan_nop), 0) AS paid,
                       EXISTS (SELECT 1 FROM MINH_CHUNG m WHERE m.id_khoan_nop=k.id_khoan_nop
                               AND m.trang_thai='CHO_DOI_SOAT') AS pending
                """ + PAYABLES + where(filters)
                + " AND k.nhom_thu_chot <> 'TU_NGUYEN'"
                + (overdueOnly ? " AND p.han_nop<CURRENT_DATE" : "")
                + " HAVING k.so_tien>paid ORDER BY h.id_can_ho,p.han_nop,k.id_khoan_nop";

        return jdbc.query(sql, parameters(filters), (rs, row) -> {
            BigDecimal original = rs.getBigDecimal(8);
            BigDecimal paid = rs.getBigDecimal("paid");
            int days = rs.getInt("days_overdue");
            String status = days > 0 ? "OVERDUE" : "UNPAID";
            String paymentStatus = rs.getBoolean("pending") ? "PENDING_CONFIRM"
                    : paid.signum() > 0 ? "PARTIALLY_PAID" : "UNPAID";
            return new Debt(rs.getString(1), rs.getString(2), rs.getString(3), rs.getString(4),
                    rs.getString(5), rs.getString(6), rs.getString(7), original.subtract(paid), original,
                    paid, rs.getObject(9, LocalDate.class), days, status, paymentStatus);
        });
    }

    public boolean hasExtendedEvidence() {
        return Boolean.TRUE.equals(jdbc.queryForObject("""
                SELECT COUNT(*)=4 FROM information_schema.columns
                WHERE table_schema=DATABASE() AND table_name='MINH_CHUNG'
                  AND column_name IN ('id_can_ho','nguon_giao_dich','ma_giao_dich_ngoai','ly_do_tu_choi')
                """, new MapSqlParameterSource(), Boolean.class));
    }

    public long paymentCount(Filters filters, HistoryStatus status, boolean extendedEvidence) {
        return Objects.requireNonNull(jdbc.queryForObject(
                "SELECT COUNT(*) FROM (" + historyQuery(filters, status, extendedEvidence) + ") history",
                parameters(filters), Long.class));
    }

    public List<Payment> payments(Filters filters, HistoryStatus status, boolean extendedEvidence, int limit, int offset) {
        return jdbc.query("SELECT * FROM (" + historyQuery(filters, status, extendedEvidence) + ") history"
                + " ORDER BY event_at DESC,source_id DESC,payable_id DESC,entry_status LIMIT :limit OFFSET :offset",
                parameters(filters).addValue("limit", limit).addValue("offset", offset), (rs, row) -> {
                    HistoryStatus entryStatus = HistoryStatus.valueOf(rs.getString(15));
                    String sourceId = rs.getString(1);
                    boolean confirmed = entryStatus == HistoryStatus.CONFIRMED;
                    String entryId = confirmed ? "payment:" + sourceId + ":" + rs.getString(2)
                            : "evidence:" + sourceId;
                    return new Payment(entryId, confirmed ? sourceId : null, rs.getString(2), rs.getString(3),
                            rs.getString(4), rs.getString(5), rs.getString(6), rs.getString(7), rs.getString(8),
                            rs.getBigDecimal(9), rs.getBigDecimal(10), rs.getString(11), rs.getString(12),
                            rs.getObject(13, LocalDateTime.class), rs.getObject(14, LocalDateTime.class),
                            entryStatus, confirmed ? null : sourceId, rs.getString(16), rs.getString(17), rs.getString(18));
                });
    }

    private static String historyQuery(Filters filters, HistoryStatus status, boolean extendedEvidence) {
        String conditions = where(filters);
        String confirmed = """
                SELECT t.id_thanh_toan AS source_id,k.id_khoan_nop AS payable_id,h.id_can_ho,h.ma_can_ho,
                       p.id_ky_thu,p.ma_ky,f.ma_loai,f.ten_loai,pb.so_tien_phan_bo,t.so_tien_thuc_nhan,
                       t.nguon_giao_dich,t.ma_giao_dich_ngoai,t.nhan_luc AS event_at,t.xac_nhan_luc,
                       'CONFIRMED' AS entry_status,p.ten_ky,NULL AS rejection_reason,r.so_bien_nhan AS receipt_number
                """ + CONFIRMED_HISTORY + conditions;
        if (status == HistoryStatus.CONFIRMED) return confirmed;

        String evidenceStatus = switch (status == null ? HistoryStatus.CONFIRMED : status) {
            case PENDING_CONFIRM -> " AND m.trang_thai='CHO_DOI_SOAT'";
            case REJECTED -> " AND m.trang_thai='BI_TU_CHOI'";
            case CONFIRMED -> " AND m.trang_thai IN ('CHO_DOI_SOAT','BI_TU_CHOI')";
        };
        String submitter = filters.accountId() == null ? "" : " AND m.id_nguoi_gui=:accountId";
        String source = extendedEvidence ? "m.nguon_giao_dich" : "NULL";
        String reference = extendedEvidence ? "m.ma_giao_dich_ngoai" : "NULL";
        String rejectionReason = extendedEvidence
                ? "CASE WHEN m.trang_thai='BI_TU_CHOI' THEN m.ly_do_tu_choi END" : "NULL";
        String evidence = """
                SELECT m.id_minh_chung AS source_id,k.id_khoan_nop AS payable_id,h.id_can_ho,h.ma_can_ho,
                       p.id_ky_thu,p.ma_ky,f.ma_loai,f.ten_loai,NULL AS allocated_amount,m.so_tien_khai_bao,
                       %s AS payment_source,%s AS external_reference,m.gui_luc AS event_at,NULL AS confirmed_at,
                       CASE WHEN m.trang_thai='CHO_DOI_SOAT' THEN 'PENDING_CONFIRM' ELSE 'REJECTED' END AS entry_status,
                       p.ten_ky,%s AS rejection_reason,NULL AS receipt_number
                """.formatted(source, reference, rejectionReason)
                + PAYABLES + " JOIN MINH_CHUNG m ON m.id_khoan_nop=k.id_khoan_nop" + conditions
                + submitter + evidenceStatus;
        if (extendedEvidence && filters.periodId() == null && filters.feeCode() == null) {
            evidence += " UNION ALL " + """
                    SELECT m.id_minh_chung AS source_id,NULL AS payable_id,h.id_can_ho,h.ma_can_ho,
                           NULL AS period_id,NULL AS period_code,NULL AS fee_code,NULL AS fee_name,
                           NULL AS allocated_amount,m.so_tien_khai_bao,m.nguon_giao_dich,m.ma_giao_dich_ngoai,
                           m.gui_luc AS event_at,NULL AS confirmed_at,
                           CASE WHEN m.trang_thai='CHO_DOI_SOAT' THEN 'PENDING_CONFIRM' ELSE 'REJECTED' END AS entry_status,
                           NULL AS period_name,
                           CASE WHEN m.trang_thai='BI_TU_CHOI' THEN m.ly_do_tu_choi END AS rejection_reason,
                           NULL AS receipt_number
                    FROM MINH_CHUNG m JOIN CAN_HO h ON h.id_can_ho=m.id_can_ho
                    """ + conditions + " AND m.id_khoan_nop IS NULL" + submitter + evidenceStatus;
        }
        return status == null ? confirmed + " UNION ALL " + evidence : evidence;
    }

    private static String where(Filters filters) {
        return " WHERE 1=1" + (filters.accountId() == null ? "" : ACTIVE_ACCESS)
                + (filters.apartmentId() == null ? "" : " AND h.id_can_ho=:apartmentId")
                + (filters.periodId() == null ? "" : " AND p.id_ky_thu=:periodId")
                + (filters.feeCode() == null ? "" : " AND f.ma_loai=:feeCode");
    }

    private static MapSqlParameterSource parameters(Filters filters) {
        return new MapSqlParameterSource("accountId", filters.accountId())
                .addValue("apartmentId", filters.apartmentId()).addValue("periodId", filters.periodId())
                .addValue("feeCode", filters.feeCode());
    }
}

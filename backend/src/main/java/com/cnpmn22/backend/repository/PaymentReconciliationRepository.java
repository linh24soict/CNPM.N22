package com.cnpmn22.backend.repository;

import java.math.BigDecimal;
import java.sql.Statement;
import java.time.LocalDateTime;
import java.util.List;

import org.springframework.jdbc.core.namedparam.MapSqlParameterSource;
import org.springframework.jdbc.core.namedparam.NamedParameterJdbcTemplate;
import org.springframework.jdbc.support.GeneratedKeyHolder;
import org.springframework.jdbc.support.KeyHolder;
import org.springframework.stereotype.Repository;

import com.cnpmn22.backend.dto.PaymentEvidenceResponse;
import com.cnpmn22.backend.dto.PaymentReconciliationRequest.Allocation;
import com.cnpmn22.backend.dto.PaymentReconciliationResponse.AllocationResponse;

@Repository
public class PaymentReconciliationRepository {
    private final NamedParameterJdbcTemplate jdbc;

    public PaymentReconciliationRepository(NamedParameterJdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    public boolean residentCanAccess(long accountId, long apartmentId) {
        Integer count = jdbc.queryForObject("""
                SELECT COUNT(*) FROM QUYEN_CAN_HO
                WHERE id_tai_khoan = :accountId AND id_can_ho = :apartmentId
                  AND cap_luc <= CURRENT_TIMESTAMP
                  AND (thu_hoi_luc IS NULL OR thu_hoi_luc > CURRENT_TIMESTAMP)
                """, new MapSqlParameterSource().addValue("accountId", accountId)
                .addValue("apartmentId", apartmentId), Integer.class);
        return count != null && count > 0;
    }

    public boolean apartmentExists(long apartmentId) {
        Integer count = jdbc.queryForObject("SELECT COUNT(*) FROM CAN_HO WHERE id_can_ho = :id",
                new MapSqlParameterSource("id", apartmentId), Integer.class);
        return count != null && count > 0;
    }

    public boolean paymentAlreadyExists(String source, String externalId) {
        if (externalId == null) return false;
        Integer count = jdbc.queryForObject("""
                SELECT COUNT(*) FROM THANH_TOAN
                WHERE nguon_giao_dich = :source AND ma_giao_dich_ngoai = :externalId
                """, new MapSqlParameterSource().addValue("source", source).addValue("externalId", externalId),
                Integer.class);
        return count != null && count > 0;
    }

    public boolean pendingExternalReferenceExists(String source, String externalId) {
        if (externalId == null) return false;
        Integer count = jdbc.queryForObject("""
                SELECT COUNT(*) FROM MINH_CHUNG
                WHERE nguon_giao_dich = :source AND ma_giao_dich_ngoai = :externalId
                  AND trang_thai = 'CHO_DOI_SOAT'
                """, new MapSqlParameterSource().addValue("source", source).addValue("externalId", externalId),
                Integer.class);
        return count != null && count > 0;
    }

    public boolean payableBelongsToApartment(long payableId, long apartmentId) {
        Integer count = jdbc.queryForObject("""
                SELECT COUNT(*) FROM KHOAN_PHAI_NOP k JOIN AP_DUNG_PHI a ON a.id_ap_dung = k.id_ap_dung
                WHERE k.id_khoan_nop = :payableId AND a.id_can_ho = :apartmentId
                """, new MapSqlParameterSource().addValue("payableId", payableId)
                .addValue("apartmentId", apartmentId), Integer.class);
        return count != null && count > 0;
    }

    public long insertEvidence(long apartmentId, long accountId, String source, String externalId,
            BigDecimal amount, String info, String filePath) {
        return insertEvidence(apartmentId, accountId, source, externalId, amount, info, filePath, null);
    }

    public long insertEvidence(long apartmentId, long accountId, String source, String externalId,
            BigDecimal amount, String info, String filePath, Long payableId) {
        KeyHolder key = new GeneratedKeyHolder();
        jdbc.getJdbcTemplate().update(connection -> {
            var statement = connection.prepareStatement("""
                    INSERT INTO MINH_CHUNG
                      (id_khoan_nop, id_can_ho, id_nguoi_gui, thong_tin_giao_dich,
                       nguon_giao_dich, ma_giao_dich_ngoai, duong_dan_tep, so_tien_khai_bao,
                       trang_thai, gui_luc)
                    VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'CHO_DOI_SOAT', CURRENT_TIMESTAMP)
                    """, Statement.RETURN_GENERATED_KEYS);
            statement.setObject(1, payableId);
            statement.setLong(2, apartmentId);
            statement.setLong(3, accountId);
            statement.setString(4, info);
            statement.setString(5, source);
            statement.setString(6, externalId);
            statement.setString(7, filePath);
            statement.setBigDecimal(8, amount);
            return statement;
        }, key);
        Number generated = key.getKey();
        if (generated == null) throw new IllegalStateException("Không tạo được minh chứng giao dịch");
        return generated.longValue();
    }

    public List<PaymentEvidenceResponse> findPending() {
        return jdbc.query("""
                SELECT m.id_minh_chung, m.id_can_ho, h.ma_can_ho, m.nguon_giao_dich,
                       m.ma_giao_dich_ngoai, m.so_tien_khai_bao, m.thong_tin_giao_dich,
                       m.duong_dan_tep, m.trang_thai, m.ly_do_tu_choi, m.gui_luc, m.id_khoan_nop
                FROM MINH_CHUNG m JOIN CAN_HO h ON h.id_can_ho = m.id_can_ho
                WHERE m.trang_thai = 'CHO_DOI_SOAT'
                ORDER BY m.gui_luc, m.id_minh_chung
                """, new MapSqlParameterSource(), (rs, row) -> mapEvidence(rs));
    }
    public List<PaymentEvidenceResponse> findBySubmitter(long accountId) {
    return jdbc.query("""
            SELECT m.id_minh_chung, m.id_can_ho, h.ma_can_ho, m.nguon_giao_dich,
                   m.ma_giao_dich_ngoai, m.so_tien_khai_bao, m.thong_tin_giao_dich,
                   m.duong_dan_tep, m.trang_thai, m.ly_do_tu_choi, m.gui_luc, m.id_khoan_nop
            FROM MINH_CHUNG m
            JOIN CAN_HO h ON h.id_can_ho = m.id_can_ho
            WHERE m.id_nguoi_gui = :accountId
            ORDER BY m.gui_luc DESC, m.id_minh_chung DESC
            """, new MapSqlParameterSource("accountId", accountId),
            (rs, row) -> mapEvidence(rs));
}

    public boolean evidenceFileSubmittedBy(String filePath, long accountId) {
        Integer count = jdbc.queryForObject(
                "SELECT COUNT(*) FROM MINH_CHUNG WHERE duong_dan_tep = :path AND id_nguoi_gui = :accountId",
                new MapSqlParameterSource().addValue("path", filePath).addValue("accountId", accountId),
                Integer.class);
        return count != null && count > 0;
    }

    public boolean evidenceFileUsedByOtherAccount(String filePath, long accountId) {
        Integer count = jdbc.queryForObject(
                "SELECT COUNT(*) FROM MINH_CHUNG WHERE duong_dan_tep = :path AND id_nguoi_gui <> :accountId",
                new MapSqlParameterSource().addValue("path", filePath).addValue("accountId", accountId),
                Integer.class);
        return count != null && count > 0;
    }

    public Evidence findEvidenceForUpdate(long id) {
        return jdbc.query("""
                SELECT id_minh_chung, id_can_ho, id_nguoi_gui, id_thanh_toan,
                       nguon_giao_dich, ma_giao_dich_ngoai, so_tien_khai_bao,
                       trang_thai, gui_luc
                FROM MINH_CHUNG WHERE id_minh_chung = :id FOR UPDATE
                """, new MapSqlParameterSource("id", id), rs -> rs.next()
                ? new Evidence(rs.getLong("id_minh_chung"), rs.getLong("id_can_ho"),
                        rs.getLong("id_nguoi_gui"), rs.getObject("id_thanh_toan", Long.class),
                        rs.getString("nguon_giao_dich"), rs.getString("ma_giao_dich_ngoai"),
                        rs.getBigDecimal("so_tien_khai_bao"), rs.getString("trang_thai"),
                        rs.getTimestamp("gui_luc").toLocalDateTime()) : null);
    }

    public List<OutstandingPayable> lockOutstandingPayables(long apartmentId, List<Long> payableIds) {
        List<OutstandingPayable> locked = jdbc.query("""
                SELECT k.id_khoan_nop, k.so_tien
                FROM KHOAN_PHAI_NOP k JOIN AP_DUNG_PHI a ON a.id_ap_dung = k.id_ap_dung
                WHERE a.id_can_ho = :apartmentId AND k.id_khoan_nop IN (:ids)
                ORDER BY k.id_khoan_nop FOR UPDATE
                """, new MapSqlParameterSource().addValue("apartmentId", apartmentId).addValue("ids", payableIds),
                (rs, row) -> new OutstandingPayable(rs.getLong("id_khoan_nop"), rs.getBigDecimal("so_tien"),
                        BigDecimal.ZERO));
        return locked.stream().map(item -> {
            BigDecimal paid = jdbc.queryForObject("""
                    SELECT COALESCE(SUM(so_tien_phan_bo), 0) FROM PHAN_BO_THANH_TOAN
                    WHERE id_khoan_nop = :id
                    """, new MapSqlParameterSource("id", item.payableId()), BigDecimal.class);
            return new OutstandingPayable(item.payableId(), item.amount(), paid);
        }).toList();
    }

    public List<PayableSummary> findOpenPayables(long apartmentId) {
        return jdbc.query("""
                SELECT k.id_khoan_nop, l.ten_loai, k.so_tien,
                       COALESCE(SUM(p.so_tien_phan_bo), 0) AS da_thanh_toan, ky.han_nop
                FROM KHOAN_PHAI_NOP k
                JOIN AP_DUNG_PHI a ON a.id_ap_dung = k.id_ap_dung
                JOIN CAU_HINH_PHI c ON c.id_cau_hinh = a.id_cau_hinh
                JOIN LOAI_KHOAN_THU l ON l.id_loai_thu = c.id_loai_thu
                JOIN KY_THU ky ON ky.id_ky_thu = k.id_ky_thu
                LEFT JOIN PHAN_BO_THANH_TOAN p ON p.id_khoan_nop = k.id_khoan_nop
                WHERE a.id_can_ho = :apartmentId
                GROUP BY k.id_khoan_nop, l.ten_loai, k.so_tien, ky.han_nop
                HAVING COALESCE(SUM(p.so_tien_phan_bo), 0) < k.so_tien
                ORDER BY ky.han_nop, k.id_khoan_nop
                """, new MapSqlParameterSource("apartmentId", apartmentId), (rs, row) ->
                new PayableSummary(rs.getLong("id_khoan_nop"), rs.getString("ten_loai"),
                        rs.getBigDecimal("so_tien"), rs.getBigDecimal("da_thanh_toan"),
                        rs.getBigDecimal("so_tien").subtract(rs.getBigDecimal("da_thanh_toan")),
                        rs.getDate("han_nop").toLocalDate()));
    }

    public long insertPayment(long apartmentId, long accountantId, Evidence evidence,
            BigDecimal receivedAmount, LocalDateTime receivedAt) {
        KeyHolder key = new GeneratedKeyHolder();
        jdbc.getJdbcTemplate().update(connection -> {
            var statement = connection.prepareStatement("""
                    INSERT INTO THANH_TOAN
                      (id_can_ho, id_nguoi_xac_nhan, nguon_giao_dich, ma_giao_dich_ngoai,
                       so_tien_thuc_nhan, nhan_luc, xac_nhan_luc)
                    VALUES (?, ?, ?, ?, ?, ?, CURRENT_TIMESTAMP)
                    """, Statement.RETURN_GENERATED_KEYS);
            statement.setLong(1, apartmentId);
            statement.setLong(2, accountantId);
            statement.setString(3, evidence.source());
            statement.setString(4, evidence.externalId());
            statement.setBigDecimal(5, receivedAmount);
            statement.setObject(6, receivedAt);
            return statement;
        }, key);
        Number generated = key.getKey();
        if (generated == null) throw new IllegalStateException("Không tạo được giao dịch thanh toán");
        return generated.longValue();
    }

    public void insertAllocations(long paymentId, List<Allocation> allocations) {
        for (Allocation allocation : allocations) {
            jdbc.update("""
                    INSERT INTO PHAN_BO_THANH_TOAN(id_thanh_toan, id_khoan_nop, so_tien_phan_bo)
                    VALUES (:paymentId, :payableId, :amount)
                    """, new MapSqlParameterSource().addValue("paymentId", paymentId)
                    .addValue("payableId", allocation.payableId()).addValue("amount", allocation.amount()));
        }
    }

    public Receipt insertReceipt(long paymentId) {
        String receiptNumber = "PT-" + java.time.LocalDate.now().toString().replace("-", "") + "-" + paymentId;
        jdbc.update("""
                INSERT INTO BIEN_NHAN(id_thanh_toan, so_bien_nhan, duong_dan_tep, phat_hanh_luc)
                VALUES (:paymentId, :number, :path, CURRENT_TIMESTAMP)
                """, new MapSqlParameterSource().addValue("paymentId", paymentId)
                .addValue("number", receiptNumber).addValue("path", "/api/v1/receipts/" + receiptNumber));
        Long receiptId = jdbc.queryForObject("SELECT id_bien_nhan FROM BIEN_NHAN WHERE so_bien_nhan = :number",
                new MapSqlParameterSource("number", receiptNumber), Long.class);
        return new Receipt(receiptId, receiptNumber);
    }

    public boolean acceptEvidence(long evidenceId, long paymentId) {
        return jdbc.update("""
                UPDATE MINH_CHUNG SET id_thanh_toan = :paymentId, trang_thai = 'DA_CHAP_NHAN', ly_do_tu_choi = NULL
                WHERE id_minh_chung = :id AND trang_thai = 'CHO_DOI_SOAT'
                """, new MapSqlParameterSource().addValue("id", evidenceId).addValue("paymentId", paymentId)) == 1;
    }

    public boolean rejectEvidence(long evidenceId, String reason) {
        return jdbc.update("""
                UPDATE MINH_CHUNG SET trang_thai = 'BI_TU_CHOI', ly_do_tu_choi = :reason
                WHERE id_minh_chung = :id AND trang_thai = 'CHO_DOI_SOAT'
                """, new MapSqlParameterSource().addValue("id", evidenceId).addValue("reason", reason)) == 1;
    }

    public void logRejection(long accountantId, long evidenceId, String reason) {
        jdbc.update("""
                INSERT INTO NHAT_KY_HE_THONG
                  (id_tai_khoan, hanh_dong, loai_doi_tuong, ma_doi_tuong, du_lieu_sau, thoi_diem)
                VALUES (:accountantId, 'TU_CHOI_DOI_SOAT', 'MINH_CHUNG', :objectId,
                        JSON_OBJECT('ly_do', :reason), CURRENT_TIMESTAMP)
                """, new MapSqlParameterSource().addValue("accountantId", accountantId)
                .addValue("objectId", Long.toString(evidenceId)).addValue("reason", reason));
    }

    public ReceiptDetails findReceipt(String receiptNumber) {
        ReceiptDetails receipt = jdbc.query("""
                SELECT b.id_bien_nhan, b.so_bien_nhan, b.phat_hanh_luc, t.id_thanh_toan,
                       t.id_can_ho, h.ma_can_ho, t.nguon_giao_dich, t.ma_giao_dich_ngoai,
                       t.so_tien_thuc_nhan, t.nhan_luc, t.xac_nhan_luc
                FROM BIEN_NHAN b JOIN THANH_TOAN t ON t.id_thanh_toan = b.id_thanh_toan
                JOIN CAN_HO h ON h.id_can_ho = t.id_can_ho
                WHERE b.so_bien_nhan = :number
                """, new MapSqlParameterSource("number", receiptNumber), rs -> {
                    if (!rs.next()) return null;
                    return new ReceiptDetails(rs.getLong("id_bien_nhan"), rs.getString("so_bien_nhan"),
                            rs.getTimestamp("phat_hanh_luc").toLocalDateTime(), rs.getLong("id_thanh_toan"),
                            rs.getLong("id_can_ho"), rs.getString("ma_can_ho"), rs.getString("nguon_giao_dich"),
                            rs.getString("ma_giao_dich_ngoai"), rs.getBigDecimal("so_tien_thuc_nhan"),
                            rs.getTimestamp("nhan_luc").toLocalDateTime(),
                            rs.getTimestamp("xac_nhan_luc").toLocalDateTime(), List.of());
                });
        if (receipt == null) return null;
        return new ReceiptDetails(receipt.id(), receipt.number(), receipt.issuedAt(), receipt.paymentId(),
                receipt.apartmentId(), receipt.apartmentCode(), receipt.source(), receipt.externalId(),
                receipt.amount(), receipt.receivedAt(), receipt.confirmedAt(), allocations(receipt.paymentId()));
    }

    private List<AllocationResponse> allocations(long paymentId) {
        return jdbc.query("""
                SELECT p.id_khoan_nop, p.so_tien_phan_bo FROM PHAN_BO_THANH_TOAN p
                WHERE p.id_thanh_toan = :id ORDER BY p.id_khoan_nop
                """, new MapSqlParameterSource("id", paymentId), (rs, row) ->
                new AllocationResponse(rs.getLong("id_khoan_nop"), rs.getBigDecimal("so_tien_phan_bo")));
    }

    private PaymentEvidenceResponse mapEvidence(java.sql.ResultSet rs) throws java.sql.SQLException {
        var submitted = rs.getTimestamp("gui_luc");
        return new PaymentEvidenceResponse(rs.getLong("id_minh_chung"), rs.getLong("id_can_ho"),
                rs.getString("ma_can_ho"), rs.getString("nguon_giao_dich"), rs.getString("ma_giao_dich_ngoai"),
                rs.getBigDecimal("so_tien_khai_bao"), rs.getString("thong_tin_giao_dich"),
                rs.getString("duong_dan_tep"), rs.getString("trang_thai"), rs.getString("ly_do_tu_choi"),
                submitted == null ? null : submitted.toLocalDateTime(),
                rs.getObject("id_khoan_nop", Long.class));
    }

    public record Evidence(long id, long apartmentId, long submitterId, Long paymentId,
            String source, String externalId, BigDecimal declaredAmount, String status, LocalDateTime submittedAt) {}
    public record OutstandingPayable(long payableId, BigDecimal amount, BigDecimal paid) {
        public BigDecimal remaining() { return amount.subtract(paid); }
    }
    public record PayableSummary(long payableId, String feeName, BigDecimal totalAmount,
            BigDecimal paidAmount, BigDecimal remainingAmount, java.time.LocalDate dueDate) {}
    public record Receipt(Long id, String number) {}
    public record ReceiptDetails(long id, String number, LocalDateTime issuedAt, long paymentId,
            long apartmentId, String apartmentCode, String source, String externalId,
            BigDecimal amount, LocalDateTime receivedAt, LocalDateTime confirmedAt,
            List<AllocationResponse> allocations) {}
}

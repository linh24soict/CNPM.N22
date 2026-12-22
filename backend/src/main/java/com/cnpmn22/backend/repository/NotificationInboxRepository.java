package com.cnpmn22.backend.repository;

import com.cnpmn22.backend.service.PropertyService.Page;
import com.cnpmn22.backend.service.PropertyService.Pagination;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.core.RowMapper;
import org.springframework.jdbc.core.namedparam.MapSqlParameterSource;
import org.springframework.jdbc.core.namedparam.NamedParameterJdbcTemplate;
import org.springframework.stereotype.Repository;

@Repository
public class NotificationInboxRepository {
    public record Notice(String batchId, String billingCycleId, String cycleCode, String cycleName,
            String type, String title, String message, String createdBy, LocalDateTime createdAt) {}
    public record Batch(Notice notice, long recipientCount, long apartmentCount, long readRecipientCount,
            long readApartmentCount, long queuedDeliveries, long sentDeliveries, long failedDeliveries,
            String deliveryStatus) {}
    public record Summary(long batchCount, long overdueBatchCount, long targetApartmentCount,
            long readApartmentCount) {}
    public record InboxItem(Notice notice, String deliveryId, String apartmentId, String apartmentCode,
            boolean read, LocalDateTime readAt) {}
    public record Delivery(String deliveryId, String apartmentId, String apartmentCode,
            String accountId, String channel, String status, LocalDateTime sentAt, LocalDateTime readAt) {}
    public record Outbound(long id, String address, String title, String message, boolean eligible) {}

    private static final String NOTICE_COLUMNS = """
            n.id_thong_bao,n.id_ky_thu,p.ma_ky,p.ten_ky,n.loai_thong_bao,n.tieu_de,n.noi_dung,
            t.ten_dang_nhap,n.tao_luc
            """;
    private static final String NOTICE_TABLES = """
            FROM THONG_BAO n JOIN KY_THU p ON p.id_ky_thu=n.id_ky_thu
            JOIN TAI_KHOAN t ON t.id_tai_khoan=n.id_nguoi_tao
            """;
    private static final String ACTIVE_GRANT = """
            q.id_tai_khoan=g.id_nguoi_nhan AND q.id_can_ho=g.id_can_ho
            AND q.cap_luc<=CURRENT_TIMESTAMP AND (q.thu_hoi_luc IS NULL OR q.thu_hoi_luc>CURRENT_TIMESTAMP)
            """;
    private static final String INBOX_SCOPE = """
            g.id_nguoi_nhan=:accountId AND g.kenh_gui='IN_APP' AND g.trang_thai_gui='SENT'
            AND EXISTS (SELECT 1 FROM QUYEN_CAN_HO q WHERE
            """ + ACTIVE_GRANT + ")";
    private static final String INBOX_TABLES = NOTICE_TABLES + """
            JOIN GUI_THONG_BAO g ON g.id_thong_bao=n.id_thong_bao
            JOIN CAN_HO h ON h.id_can_ho=g.id_can_ho
            WHERE
            """ + INBOX_SCOPE;
    private static final String INBOX_SELECT = "SELECT " + NOTICE_COLUMNS + """
            ,g.id_luot_gui,g.id_can_ho,h.ma_can_ho,g.doc_luc
            """ + INBOX_TABLES;
    private static final String STAFF_SELECT = "SELECT " + NOTICE_COLUMNS + """
            , COUNT(DISTINCT g.id_nguoi_nhan),COUNT(DISTINCT g.id_can_ho),
              COUNT(DISTINCT CASE WHEN g.doc_luc IS NOT NULL THEN g.id_nguoi_nhan END),
              COUNT(DISTINCT CASE WHEN g.doc_luc IS NOT NULL THEN g.id_can_ho END),
              SUM(CASE WHEN g.trang_thai_gui='QUEUED' THEN 1 ELSE 0 END),
              SUM(CASE WHEN g.trang_thai_gui='SENT' THEN 1 ELSE 0 END),
              SUM(CASE WHEN g.trang_thai_gui='FAILED' THEN 1 ELSE 0 END)
            """ + NOTICE_TABLES + " LEFT JOIN GUI_THONG_BAO g ON g.id_thong_bao=n.id_thong_bao";
    private static final String STAFF_GROUP = """
             GROUP BY n.id_thong_bao,n.id_ky_thu,p.ma_ky,p.ten_ky,n.loai_thong_bao,
                      n.tieu_de,n.noi_dung,t.ten_dang_nhap,n.tao_luc
            """;
    private static final String PAGE = " ORDER BY n.tao_luc DESC,n.id_thong_bao DESC LIMIT :size OFFSET :offset";
    private final NamedParameterJdbcTemplate jdbc;

    public NotificationInboxRepository(JdbcTemplate jdbc) {
        this.jdbc = new NamedParameterJdbcTemplate(jdbc);
    }

    public Page<Batch> batches(Long cycleId, String type, int page, int size) {
        var parameters = paging(page, size).addValue("cycleId", cycleId).addValue("type", type);
        String filters = " WHERE 1=1" + (cycleId == null ? "" : " AND n.id_ky_thu=:cycleId")
                + (type == null ? "" : " AND n.loai_thong_bao=:type");
        long total = jdbc.queryForObject("SELECT COUNT(*) FROM THONG_BAO n" + filters, parameters, Long.class);
        return page(jdbc.query(STAFF_SELECT + filters + STAFF_GROUP + PAGE, parameters, BATCH), total, page, size);
    }

    public Summary summary(Long cycleId) {
        return jdbc.queryForObject("""
                SELECT COUNT(*),COALESCE(SUM(x.overdue),0),COALESCE(SUM(x.targets),0),COALESCE(SUM(x.read_targets),0)
                FROM (
                    SELECT n.id_thong_bao,CASE WHEN n.loai_thong_bao='NHAC_NO_QUA_HAN' THEN 1 ELSE 0 END AS overdue,
                           COUNT(DISTINCT g.id_can_ho) AS targets,
                           COUNT(DISTINCT CASE WHEN g.doc_luc IS NOT NULL THEN g.id_can_ho END) AS read_targets
                    FROM THONG_BAO n LEFT JOIN GUI_THONG_BAO g ON g.id_thong_bao=n.id_thong_bao
                """ + (cycleId == null ? "" : " WHERE n.id_ky_thu=:cycleId") + """
                    GROUP BY n.id_thong_bao,n.loai_thong_bao
                ) x
                """, new MapSqlParameterSource("cycleId", cycleId),
                (rs, row) -> new Summary(rs.getLong(1), rs.getLong(2), rs.getLong(3), rs.getLong(4)));
    }

    public Optional<Batch> batch(long id) {
        return jdbc.query(STAFF_SELECT + " WHERE n.id_thong_bao=:id" + STAFF_GROUP,
                new MapSqlParameterSource("id", id), BATCH).stream().findFirst();
    }

    public Page<Delivery> deliveries(long id, int page, int size) {
        var parameters = paging(page, size).addValue("id", id);
        long total = jdbc.queryForObject("SELECT COUNT(*) FROM GUI_THONG_BAO WHERE id_thong_bao=:id",
                parameters, Long.class);
        List<Delivery> rows = jdbc.query("""
                SELECT g.id_luot_gui,g.id_can_ho,h.ma_can_ho,g.id_nguoi_nhan,g.kenh_gui,g.trang_thai_gui,g.gui_luc,g.doc_luc
                FROM GUI_THONG_BAO g JOIN CAN_HO h ON h.id_can_ho=g.id_can_ho
                WHERE g.id_thong_bao=:id ORDER BY g.id_luot_gui LIMIT :size OFFSET :offset
                """, parameters, (rs, row) -> new Delivery(rs.getString(1), rs.getString(2), rs.getString(3),
                rs.getString(4), rs.getString(5), rs.getString(6), rs.getObject(7, LocalDateTime.class),
                rs.getObject(8, LocalDateTime.class)));
        return page(rows, total, page, size);
    }

    public Page<InboxItem> inbox(long accountId, Long apartmentId, String type, Boolean read, int page, int size) {
        var parameters = paging(page, size).addValue("accountId", accountId)
                .addValue("apartmentId", apartmentId).addValue("type", type);
        String filters = apartmentFilter(apartmentId)
                + (type == null ? "" : " AND n.loai_thong_bao=:type")
                + (read == null ? "" : read ? " AND g.doc_luc IS NOT NULL" : " AND g.doc_luc IS NULL");
        long total = jdbc.queryForObject("SELECT COUNT(*) " + INBOX_TABLES + filters, parameters, Long.class);
        List<InboxItem> rows = jdbc.query(INBOX_SELECT + filters
                + " ORDER BY n.tao_luc DESC,n.id_thong_bao DESC,g.id_luot_gui DESC LIMIT :size OFFSET :offset",
                parameters, ITEM);
        return page(rows, total, page, size);
    }

    public Optional<InboxItem> inboxItem(long accountId, long id, Long apartmentId) {
        return jdbc.query(INBOX_SELECT + " AND n.id_thong_bao=:id" + apartmentFilter(apartmentId)
                + " ORDER BY g.id_luot_gui LIMIT 1", new MapSqlParameterSource("accountId", accountId)
                .addValue("id", id).addValue("apartmentId", apartmentId), ITEM).stream().findFirst();
    }

    public int markRead(long accountId, Long id, Long apartmentId) {
        return jdbc.update("UPDATE GUI_THONG_BAO g SET doc_luc=CURRENT_TIMESTAMP(6)"
                + " WHERE g.doc_luc IS NULL AND " + INBOX_SCOPE
                + (id == null ? "" : " AND g.id_thong_bao=:id") + apartmentFilter(apartmentId),
                new MapSqlParameterSource("accountId", accountId).addValue("id", id).addValue("apartmentId", apartmentId));
    }

    private static String apartmentFilter(Long apartmentId) {
        return apartmentId == null ? "" : " AND g.id_can_ho=:apartmentId";
    }

    public Optional<Outbound> nextOutbound(String channel) {
        return jdbc.query("""
                SELECT g.id_luot_gui,g.dia_chi_nhan,n.tieu_de,n.noi_dung,
                       EXISTS (SELECT 1 FROM QUYEN_CAN_HO q JOIN TAI_KHOAN t ON t.id_tai_khoan=q.id_tai_khoan
                               WHERE t.trang_thai='HOAT_DONG' AND
                """ + ACTIVE_GRANT + """
                )
                FROM GUI_THONG_BAO g JOIN THONG_BAO n ON n.id_thong_bao=g.id_thong_bao
                WHERE g.kenh_gui=:channel AND g.trang_thai_gui='QUEUED'
                ORDER BY g.id_luot_gui LIMIT 1 FOR UPDATE OF g SKIP LOCKED
                """, new MapSqlParameterSource("channel", channel),
                (rs, row) -> new Outbound(rs.getLong(1), rs.getString(2), rs.getString(3), rs.getString(4),
                        rs.getBoolean(5))).stream().findFirst();
    }

    public void finishOutbound(long id, boolean success) {
        jdbc.update("""
                UPDATE GUI_THONG_BAO SET trang_thai_gui=:status,
                       gui_luc=CASE WHEN :success THEN CURRENT_TIMESTAMP END
                WHERE id_luot_gui=:id AND trang_thai_gui='QUEUED'
                """, new MapSqlParameterSource("id", id).addValue("status", success ? "SENT" : "FAILED")
                .addValue("success", success));
    }

    private static final RowMapper<Notice> NOTICE = (rs, row) -> new Notice(
            rs.getString(1), rs.getString(2), rs.getString(3), rs.getString(4), rs.getString(5),
            rs.getString(6), rs.getString(7), rs.getString(8), rs.getObject(9, LocalDateTime.class));
    private static final RowMapper<Batch> BATCH = (rs, row) -> {
        long queued = rs.getLong(14), sent = rs.getLong(15), failed = rs.getLong(16);
        String status = queued > 0 ? "QUEUED" : failed == 0 ? "SENT" : sent > 0 ? "PARTIAL_FAILED" : "FAILED";
        return new Batch(NOTICE.mapRow(rs, row), rs.getLong(10), rs.getLong(11), rs.getLong(12),
                rs.getLong(13), queued, sent, failed, status);
    };
    private static final RowMapper<InboxItem> ITEM = (rs, row) -> {
        LocalDateTime readAt = rs.getObject(13, LocalDateTime.class);
        return new InboxItem(NOTICE.mapRow(rs, row), rs.getString(10), rs.getString(11), rs.getString(12),
                readAt != null, readAt);
    };

    private static MapSqlParameterSource paging(int page, int size) {
        return new MapSqlParameterSource("size", size).addValue("offset", (page - 1) * size);
    }

    private static <T> Page<T> page(List<T> items, long total, int page, int size) {
        return new Page<>(items, new Pagination(page, size, total, (total + size - 1) / size));
    }
}

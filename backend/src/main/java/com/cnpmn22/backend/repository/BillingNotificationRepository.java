package com.cnpmn22.backend.repository;

import java.math.BigDecimal;
import java.sql.Statement;
import java.time.LocalDate;
import java.util.List;
import java.util.Objects;
import java.util.Optional;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.core.namedparam.MapSqlParameterSource;
import org.springframework.jdbc.core.namedparam.NamedParameterJdbcTemplate;
import org.springframework.jdbc.support.GeneratedKeyHolder;
import org.springframework.stereotype.Repository;

@Repository
public class BillingNotificationRepository {
    public record Cycle(String status, LocalDate dueDate, LocalDate today, boolean closed) {}
    public record Recipient(long apartmentId, long accountId, String apartmentCode, BigDecimal billed, BigDecimal remaining) {}
    public record Delivery(long apartmentId, long accountId, String message) {}

    private final JdbcTemplate jdbc;
    private final NamedParameterJdbcTemplate named;

    public BillingNotificationRepository(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
        this.named = new NamedParameterJdbcTemplate(jdbc);
    }

    public Optional<Cycle> lockCycle(long cycleId) {
        return jdbc.query("""
                SELECT trang_thai, han_nop, CURRENT_DATE, chot_luc IS NOT NULL
                FROM KY_THU WHERE id_ky_thu=? FOR UPDATE
                """, (rs, row) -> new Cycle(rs.getString(1), rs.getObject(2, LocalDate.class),
                rs.getObject(3, LocalDate.class), rs.getBoolean(4)), cycleId).stream().findFirst();
    }

    public List<Recipient> recipients(long cycleId, boolean unpaidOnly, Long buildingId, Long apartmentId) {
        var parameters = new MapSqlParameterSource("cycleId", cycleId);
        String scopeFilter = "";
        if (buildingId != null) {
            parameters.addValue("buildingId", buildingId);
            scopeFilter = " AND h.id_toa=:buildingId";
        } else if (apartmentId != null) {
            parameters.addValue("apartmentId", apartmentId);
            scopeFilter = " AND q.id_can_ho=:apartmentId";
        }
        String balanceFilter = unpaidOnly ? " AND balance.remaining > 0" : "";
        return named.query("""
                SELECT DISTINCT q.id_can_ho, q.id_tai_khoan, h.ma_can_ho, balance.billed, balance.remaining
                FROM QUYEN_CAN_HO q
                JOIN CAN_HO h ON h.id_can_ho=q.id_can_ho
                JOIN TAI_KHOAN t ON t.id_tai_khoan=q.id_tai_khoan
                JOIN CA_NHAN p ON p.id_ca_nhan=t.id_ca_nhan
                JOIN (
                    SELECT a.id_can_ho, SUM(k.so_tien) AS billed,
                           SUM(GREATEST(k.so_tien - COALESCE((
                               SELECT SUM(pb.so_tien_phan_bo) FROM PHAN_BO_THANH_TOAN pb
                               WHERE pb.id_khoan_nop=k.id_khoan_nop
                           ), 0), 0)) AS remaining
                    FROM AP_DUNG_PHI a JOIN KHOAN_PHAI_NOP k ON k.id_ap_dung=a.id_ap_dung
                    WHERE k.id_ky_thu=:cycleId
                    GROUP BY a.id_can_ho
                ) balance ON balance.id_can_ho=q.id_can_ho
                WHERE q.cap_luc<=CURRENT_TIMESTAMP
                  AND (q.thu_hoi_luc IS NULL OR q.thu_hoi_luc>CURRENT_TIMESTAMP)
                  AND t.trang_thai='HOAT_DONG' AND p.xoa_luc IS NULL
                  AND EXISTS (SELECT 1 FROM TAI_KHOAN_VAI_TRO tv
                              JOIN VAI_TRO v ON v.id_vai_tro=tv.id_vai_tro
                              WHERE tv.id_tai_khoan=t.id_tai_khoan AND v.ma_vai_tro='CU_DAN')
                """ + balanceFilter + scopeFilter + " ORDER BY q.id_can_ho,q.id_tai_khoan",
                parameters, (rs, row) -> new Recipient(rs.getLong(1), rs.getLong(2), rs.getString(3),
                        rs.getBigDecimal(4), rs.getBigDecimal(5)));
    }

    public long create(long cycleId, long actorId, String type, String title, String message) {
        var key = new GeneratedKeyHolder();
        jdbc.update(connection -> {
            var statement = connection.prepareStatement("""
                    INSERT INTO THONG_BAO(id_ky_thu,id_nguoi_tao,loai_thong_bao,tieu_de,noi_dung,tao_luc)
                    VALUES (?,?,?,?,?,CURRENT_TIMESTAMP)
                    """, Statement.RETURN_GENERATED_KEYS);
            statement.setLong(1, cycleId);
            statement.setLong(2, actorId);
            statement.setString(3, type);
            statement.setString(4, title);
            statement.setString(5, message);
            return statement;
        }, key);
        return Objects.requireNonNull(key.getKey()).longValue();
    }

    public void deliverInApp(long batchId, List<Delivery> deliveries) {
        jdbc.batchUpdate("""
                INSERT INTO GUI_THONG_BAO(id_thong_bao,id_can_ho,id_nguoi_nhan,kenh_gui,dia_chi_nhan,trang_thai_gui,gui_luc,noi_dung_gui)
                VALUES (?,?,?,'IN_APP',?,'SENT',CURRENT_TIMESTAMP,?)
                """, deliveries, 200, (statement, delivery) -> {
            statement.setLong(1, batchId);
            statement.setLong(2, delivery.apartmentId());
            statement.setLong(3, delivery.accountId());
            statement.setString(4, Long.toString(delivery.accountId()));
            statement.setString(5, delivery.message());
        });
    }
}

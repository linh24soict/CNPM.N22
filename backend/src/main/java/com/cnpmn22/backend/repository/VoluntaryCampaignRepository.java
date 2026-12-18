package com.cnpmn22.backend.repository;

import java.math.BigDecimal;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.sql.Statement;
import java.time.LocalDate;
import java.util.List;

import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.support.GeneratedKeyHolder;
import org.springframework.jdbc.support.KeyHolder;
import org.springframework.stereotype.Repository;

import com.cnpmn22.backend.dto.VoluntaryCampaignRequest;
import com.cnpmn22.backend.dto.VoluntaryCampaignResponse;
import com.cnpmn22.backend.dto.VoluntaryContributionResponse;

@Repository
public class VoluntaryCampaignRepository {
    private final JdbcTemplate jdbc;

    public VoluntaryCampaignRepository(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    public long create(VoluntaryCampaignRequest request, long accountId) {
        String code = request.code().trim().toUpperCase();
        long categoryId = insert("""
                INSERT INTO LOAI_KHOAN_THU(ma_loai, ten_loai, nhom_khoan_thu, mo_ta)
                VALUES (?, ?, 'TU_NGUYEN', ?)
                """, "TU_" + code, request.title().trim(), request.description());
        long configurationId = insert("""
                INSERT INTO CAU_HINH_PHI
                  (id_loai_thu, phien_ban, don_gia, cach_tinh, chu_ky, quy_tac_lam_tron, tu_ngay, den_ngay)
                VALUES (?, 1, 0, 'SO_TIEN_TU_NGUYEN', 'DOT', 'LAM_TRON_2_SO', ?, ?)
                """, categoryId, request.startDate(), request.endDate().plusDays(1));
        long periodId = insert("""
                INSERT INTO KY_THU(ma_ky, ten_ky, tu_ngay, den_ngay, han_nop, loai_ky, trang_thai)
                VALUES (?, ?, ?, ?, ?, 'TU_NGUYEN', 'DANG_LAP')
                """, "TU_" + code, request.title().trim(), request.startDate(), request.endDate().plusDays(1),
                request.dueDate());
        return insert("""
                INSERT INTO DOT_VAN_DONG_TU_NGUYEN
                  (ma_dot, id_loai_thu, id_cau_hinh, id_ky_thu, tieu_de, noi_dung, tao_boi)
                VALUES (?, ?, ?, ?, ?, ?, ?)
                """, code, categoryId, configurationId, periodId, request.title().trim(),
                request.description(), accountId);
    }

    private long insert(String sql, Object... args) {
        KeyHolder key = new GeneratedKeyHolder();
        jdbc.update(connection -> {
            var statement = connection.prepareStatement(sql, Statement.RETURN_GENERATED_KEYS);
            for (int index = 0; index < args.length; index++) statement.setObject(index + 1, args[index]);
            return statement;
        }, key);
        Number value = key.getKey();
        if (value == null) throw new IllegalStateException("Không lấy được mã bản ghi vừa tạo");
        return value.longValue();
    }

    public Campaign findCampaignForUpdate(long campaignId) {
        return jdbc.query("""
                SELECT d.id_dot, d.id_cau_hinh, d.id_ky_thu, d.trang_thai,
                       p.tu_ngay, p.den_ngay, p.han_nop, c.id_loai_thu
                FROM DOT_VAN_DONG_TU_NGUYEN d
                JOIN KY_THU p ON p.id_ky_thu = d.id_ky_thu
                JOIN CAU_HINH_PHI c ON c.id_cau_hinh = d.id_cau_hinh
                WHERE d.id_dot = ? FOR UPDATE
                """, rs -> rs.next() ? mapCampaign(rs) : null, campaignId);
    }

    public boolean hasApartment(long apartmentId) {
        Integer count = jdbc.queryForObject("SELECT COUNT(*) FROM CAN_HO WHERE id_can_ho = ?", Integer.class,
                apartmentId);
        return count != null && count > 0;
    }

    public boolean hasContribution(long campaignId, long apartmentId) {
        Integer count = jdbc.queryForObject("""
                SELECT COUNT(*) FROM DANG_KY_DONG_GOP_TU_NGUYEN
                WHERE id_dot = ? AND id_can_ho = ?
                """, Integer.class, campaignId, apartmentId);
        return count != null && count > 0;
    }

    public boolean codeExists(String code) {
        String campaignCode = code.toUpperCase();
        String feeCode = "TU_" + campaignCode;
        Integer count = jdbc.queryForObject("""
                SELECT (SELECT COUNT(*) FROM DOT_VAN_DONG_TU_NGUYEN WHERE ma_dot = ?)
                     + (SELECT COUNT(*) FROM LOAI_KHOAN_THU WHERE ma_loai = ?)
                     + (SELECT COUNT(*) FROM KY_THU WHERE ma_ky = ?)
                """, Integer.class, campaignCode, feeCode, feeCode);
        return count != null && count > 0;
    }

    public boolean residentCanAccess(long accountId, long apartmentId) {
        Integer count = jdbc.queryForObject("""
                SELECT COUNT(*) FROM QUYEN_CAN_HO
                WHERE id_tai_khoan = ? AND id_can_ho = ? AND cap_luc <= CURRENT_TIMESTAMP
                  AND (thu_hoi_luc IS NULL OR thu_hoi_luc > CURRENT_TIMESTAMP)
                """, Integer.class, accountId, apartmentId);
        return count != null && count > 0;
    }

    public long insertApplication(long configurationId, long apartmentId, LocalDate startDate, LocalDate endDate) {
        KeyHolder key = new GeneratedKeyHolder();
        jdbc.update(connection -> {
            var statement = connection.prepareStatement("""
                    INSERT INTO AP_DUNG_PHI(id_cau_hinh, id_can_ho, tu_ngay, den_ngay)
                    VALUES (?, ?, ?, ?)
                    """, new String[] { "id_ap_dung" });
            statement.setLong(1, configurationId);
            statement.setLong(2, apartmentId);
            statement.setObject(3, startDate);
            statement.setObject(4, endDate);
            return statement;
        }, key);
        return requiredKey(key);
    }

    public long insertPayable(long applicationId, long periodId, BigDecimal amount, String basis) {
        KeyHolder key = new GeneratedKeyHolder();
        jdbc.update(connection -> {
            var statement = connection.prepareStatement("""
                    INSERT INTO KHOAN_PHAI_NOP
                      (id_ap_dung, id_ky_thu, so_luong_chot, don_gia_chot, so_tien,
                       nhom_thu_chot, can_cu_tinh_chot)
                    VALUES (?, ?, 1, ?, ?, 'TU_NGUYEN', ?)
                    """, new String[] { "id_khoan_nop" });
            statement.setLong(1, applicationId);
            statement.setLong(2, periodId);
            statement.setBigDecimal(3, amount);
            statement.setBigDecimal(4, amount);
            statement.setString(5, basis);
            return statement;
        }, key);
        return requiredKey(key);
    }

    private long requiredKey(KeyHolder key) {
        Number value = key.getKey();
        if (value == null) throw new IllegalStateException("Không lấy được mã khoản thu vừa tạo");
        return value.longValue();
    }

    public long insertContribution(long campaignId, long apartmentId, long accountId, long applicationId,
            long payableId, BigDecimal amount, String source) {
        KeyHolder key = new GeneratedKeyHolder();
        jdbc.update(connection -> {
            var statement = connection.prepareStatement("""
                    INSERT INTO DANG_KY_DONG_GOP_TU_NGUYEN
                      (id_dot, id_can_ho, id_tai_khoan, id_ap_dung, id_khoan_nop, so_tien, nguon_dang_ky)
                    VALUES (?, ?, ?, ?, ?, ?, ?)
                    """, new String[] { "id_dang_ky" });
            statement.setLong(1, campaignId);
            statement.setLong(2, apartmentId);
            statement.setLong(3, accountId);
            statement.setLong(4, applicationId);
            statement.setLong(5, payableId);
            statement.setBigDecimal(6, amount);
            statement.setString(7, source);
            return statement;
        }, key);
        return requiredKey(key);
    }

    public List<VoluntaryCampaignResponse> listCampaigns() {
        return jdbc.query("""
                SELECT d.id_dot, d.ma_dot, d.tieu_de, d.noi_dung, p.tu_ngay,
                       DATE_SUB(p.den_ngay, INTERVAL 1 DAY) AS den_ngay, p.han_nop, d.trang_thai
                FROM DOT_VAN_DONG_TU_NGUYEN d JOIN KY_THU p ON p.id_ky_thu = d.id_ky_thu
                ORDER BY p.tu_ngay DESC, d.id_dot DESC
                """, (rs, row) -> mapResponse(rs));
    }

    public VoluntaryCampaignResponse getCampaign(long campaignId) {
        return jdbc.query("""
                SELECT d.id_dot, d.ma_dot, d.tieu_de, d.noi_dung, p.tu_ngay,
                       DATE_SUB(p.den_ngay, INTERVAL 1 DAY) AS den_ngay, p.han_nop, d.trang_thai
                FROM DOT_VAN_DONG_TU_NGUYEN d JOIN KY_THU p ON p.id_ky_thu = d.id_ky_thu
                WHERE d.id_dot = ?
                """, rs -> rs.next() ? mapResponse(rs) : null, campaignId);
    }

    public List<VoluntaryContributionResponse> listContributions(long campaignId) {
        return jdbc.query("""
                SELECT g.id_dang_ky, g.id_dot, g.id_can_ho, h.ma_can_ho, g.id_khoan_nop,
                       g.so_tien, g.nguon_dang_ky, g.dang_ky_luc
                FROM DANG_KY_DONG_GOP_TU_NGUYEN g JOIN CAN_HO h ON h.id_can_ho = g.id_can_ho
                WHERE g.id_dot = ? ORDER BY h.ma_can_ho
                """, (rs, row) -> new VoluntaryContributionResponse(rs.getLong("id_dang_ky"),
                rs.getLong("id_dot"), rs.getLong("id_can_ho"), rs.getString("ma_can_ho"),
                rs.getLong("id_khoan_nop"), rs.getBigDecimal("so_tien"), rs.getString("nguon_dang_ky"),
                rs.getTimestamp("dang_ky_luc").toLocalDateTime()), campaignId);
    }

    public boolean close(long campaignId) {
        return jdbc.update("UPDATE DOT_VAN_DONG_TU_NGUYEN SET trang_thai = 'DA_DONG' "
                + "WHERE id_dot = ? AND trang_thai = 'DANG_MO'", campaignId) == 1;
    }

    public int closePeriod(long campaignId) {
        return jdbc.update("""
                UPDATE KY_THU p JOIN DOT_VAN_DONG_TU_NGUYEN d ON d.id_ky_thu = p.id_ky_thu
                SET p.trang_thai = 'DA_CHOT', p.chot_luc = CURRENT_TIMESTAMP
                WHERE d.id_dot = ? AND p.chot_luc IS NULL
                """, campaignId);
    }

    private Campaign mapCampaign(ResultSet rs) throws SQLException {
        return new Campaign(rs.getLong("id_dot"), rs.getLong("id_cau_hinh"), rs.getLong("id_ky_thu"),
                rs.getLong("id_loai_thu"), rs.getString("trang_thai"), rs.getDate("tu_ngay").toLocalDate(),
                rs.getDate("den_ngay").toLocalDate(), rs.getDate("han_nop").toLocalDate());
    }

    private VoluntaryCampaignResponse mapResponse(ResultSet rs) throws SQLException {
        return new VoluntaryCampaignResponse(rs.getLong("id_dot"), rs.getString("ma_dot"),
                rs.getString("tieu_de"), rs.getString("noi_dung"), rs.getDate("tu_ngay").toLocalDate(),
                rs.getDate("den_ngay").toLocalDate(), rs.getDate("han_nop").toLocalDate(),
                rs.getString("trang_thai"));
    }

    public record Campaign(long id, long configurationId, long periodId, long categoryId, String status,
            LocalDate startDate, LocalDate endExclusive, LocalDate dueDate) {
    }
}

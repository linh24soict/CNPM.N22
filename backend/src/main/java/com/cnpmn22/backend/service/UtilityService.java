package com.cnpmn22.backend.service;

import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;

import org.springframework.dao.DataAccessException;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.namedparam.MapSqlParameterSource;
import org.springframework.jdbc.core.namedparam.NamedParameterJdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

@Service
public class UtilityService {
    private static final List<String> SERVICES = List.of("DIEN", "NUOC", "INTERNET");

    public record Entry(long apartmentId, String service, String provider, String customerCode,
            BigDecimal oldIndex, BigDecimal newIndex, BigDecimal amount) {}

    private final NamedParameterJdbcTemplate jdbc;

    public UtilityService(NamedParameterJdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    public List<Map<String, Object>> records(long periodId, String service, String keyword) {
        var params = new MapSqlParameterSource("periodId", periodId);
        var sql = new StringBuilder("""
                SELECT r.id_thu_ho AS id, r.id_ky_thu AS periodId, c.id_can_ho AS apartmentId,
                       c.ma_can_ho AS apartmentCode, t.ten_toa AS buildingName,
                       r.loai_dich_vu AS service, r.nha_cung_cap AS provider,
                       r.ma_khach_hang AS customerCode, r.chi_so_cu AS oldIndex, r.chi_so_moi AS newIndex,
                       r.chi_so_moi - r.chi_so_cu AS consumption, r.so_tien AS amount,
                       CASE WHEN r.id_khoan_nop IS NULL THEN 'NHAP_TAM' ELSE 'DA_CHOT_CONG_NO' END AS status
                  FROM THU_HO_TIEN_ICH r
                  JOIN CAN_HO c ON c.id_can_ho = r.id_can_ho
                  JOIN TOA_NHA t ON t.id_toa = c.id_toa
                 WHERE r.id_ky_thu = :periodId
                """);
        if (service != null && !service.isBlank()) {
            sql.append(" AND r.loai_dich_vu = :service");
            params.addValue("service", service.trim().toUpperCase());
        }
        if (keyword != null && !keyword.isBlank()) {
            sql.append(" AND (LOWER(c.ma_can_ho) LIKE :q OR LOWER(r.ma_khach_hang) LIKE :q)");
            params.addValue("q", "%" + keyword.trim().toLowerCase() + "%");
        }
        sql.append(" ORDER BY c.ma_can_ho, r.loai_dich_vu");
        return jdbc.queryForList(sql.toString(), params);
    }

    @Transactional
    public void add(long periodId, Entry entry) {
        requireOpenPeriod(periodId);
        insert(periodId, entry);
    }

    /** All or nothing: one invalid line rolls back the whole file. */
    @Transactional
    public int importCsv(long periodId, String csv) {
        requireOpenPeriod(periodId);
        String[] lines = csv.replace("\uFEFF", "").split("\\r?\\n");
        int count = 0;
        for (int i = 1; i < lines.length; i++) {
            if (lines[i].isBlank()) continue;
            try {
                List<String> cols = split(lines[i]);
                if (cols.size() != 7) throw bad("phải có đúng 7 cột");
                insert(periodId, new Entry(apartmentId(cols.get(0)), cols.get(1), cols.get(2), cols.get(3),
                        number(cols.get(4)), number(cols.get(5)), number(cols.get(6))));
                count++;
            } catch (ResponseStatusException error) {
                throw new ResponseStatusException(error.getStatusCode(),
                        "Dòng " + (i + 1) + ": " + error.getReason());
            }
        }
        if (count == 0) throw bad("Tệp CSV không có dòng dữ liệu");
        return count;
    }

    /** Turns every draft record of the period into a payable. */
    @Transactional
    public int confirm(long periodId) {
        requireOpenPeriod(periodId);
        var drafts = jdbc.queryForList("""
                SELECT id_thu_ho AS id, id_can_ho AS apartmentId, loai_dich_vu AS service,
                       so_tien AS amount, nha_cung_cap AS provider
                  FROM THU_HO_TIEN_ICH
                 WHERE id_ky_thu = :periodId AND id_khoan_nop IS NULL
                 ORDER BY id_can_ho, id_thu_ho FOR UPDATE
                """, Map.of("periodId", periodId));
        try {
            for (var draft : drafts) {
                var params = new MapSqlParameterSource(draft).addValue("periodId", periodId)
                        .addValue("code", "TH_" + draft.get("service"));
                Long categoryId = jdbc.query("SELECT id_loai_thu FROM LOAI_KHOAN_THU "
                        + "WHERE ma_loai = :code AND trang_thai = 'HOAT_DONG' FOR UPDATE",
                        params, rs -> rs.next() ? rs.getLong(1) : null);
                if (categoryId == null) throw conflict("Khoản thu tiện ích đã bị hủy hoặc không tồn tại");
                long configId = jdbc.queryForObject("SELECT p.id_cau_hinh FROM CAU_HINH_PHI p "
                        + "JOIN LOAI_KHOAN_THU l ON l.id_loai_thu = p.id_loai_thu "
                        + "WHERE l.id_loai_thu = :categoryId AND p.phien_ban = 1",
                        params.addValue("categoryId", categoryId), Long.class);
                params.addValue("configId", configId);
                jdbc.update("""
                        INSERT INTO AP_DUNG_PHI(id_cau_hinh, id_can_ho, tu_ngay)
                        SELECT :configId, :apartmentId, '2000-01-01' FROM DUAL
                         WHERE NOT EXISTS (
                               SELECT 1 FROM AP_DUNG_PHI
                                WHERE id_cau_hinh = :configId AND id_can_ho = :apartmentId)
                        """, params);
                params.addValue("applicationId", jdbc.queryForObject("SELECT id_ap_dung FROM AP_DUNG_PHI "
                        + "WHERE id_cau_hinh = :configId AND id_can_ho = :apartmentId "
                        + "ORDER BY tu_ngay LIMIT 1", params, Long.class));
                jdbc.update("""
                        INSERT INTO KHOAN_PHAI_NOP(id_ap_dung, id_ky_thu, so_luong_chot, don_gia_chot,
                               so_tien, nhom_thu_chot, can_cu_tinh_chot)
                        VALUES (:applicationId, :periodId, 1, :amount, :amount, 'THU_HO',
                               JSON_OBJECT('nguon', 'THU_HO_TIEN_ICH', 'id_thu_ho', :id,
                                           'nha_cung_cap', :provider))
                        """, params);
                jdbc.update("""
                        UPDATE THU_HO_TIEN_ICH SET id_khoan_nop =
                               (SELECT id_khoan_nop FROM KHOAN_PHAI_NOP
                                 WHERE id_ap_dung = :applicationId AND id_ky_thu = :periodId)
                         WHERE id_thu_ho = :id
                        """, params);
            }
        } catch (DataAccessException error) {
            throw conflict(error.getMostSpecificCause().getMessage());
        }
        return drafts.size();
    }

    private void requireOpenPeriod(long periodId) {
        var rows = jdbc.queryForList("SELECT chot_luc AS closedAt FROM KY_THU WHERE id_ky_thu = :id FOR UPDATE",
                Map.of("id", periodId));
        if (rows.isEmpty()) throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Không tìm thấy kỳ thu");
        if (rows.get(0).get("closedAt") != null) throw conflict("Kỳ thu đã chốt");
    }

    private void insert(long periodId, Entry e) {
        String service = e.service() == null ? "" : e.service().trim().toUpperCase();
        if (!SERVICES.contains(service)) throw bad("Dịch vụ phải là DIEN, NUOC hoặc INTERNET");
        if (e.provider() == null || e.provider().isBlank() || e.provider().length() > 120) {
            throw bad("Nhà cung cấp bắt buộc, tối đa 120 ký tự");
        }
        if (e.customerCode() != null && e.customerCode().length() > 60) throw bad("Mã khách hàng tối đa 60 ký tự");
        if (e.amount() == null || e.amount().signum() < 0) throw bad("Số tiền phải từ 0 trở lên");
        boolean metered = !"INTERNET".equals(service);
        if (metered && (e.oldIndex() == null || e.newIndex() == null || e.oldIndex().signum() < 0
                || e.newIndex().compareTo(e.oldIndex()) < 0)) {
            throw bad("Cần chỉ số cũ và chỉ số mới, chỉ số mới không được nhỏ hơn");
        }
        var params = new MapSqlParameterSource("periodId", periodId)
                .addValue("apartmentId", e.apartmentId()).addValue("service", service)
                .addValue("provider", e.provider().trim()).addValue("customerCode", e.customerCode())
                .addValue("oldIndex", metered ? e.oldIndex() : null)
                .addValue("newIndex", metered ? e.newIndex() : null)
                .addValue("amount", e.amount());
        try {
            jdbc.update("""
                    INSERT INTO THU_HO_TIEN_ICH(id_ky_thu, id_can_ho, loai_dich_vu, nha_cung_cap,
                           ma_khach_hang, chi_so_cu, chi_so_moi, so_tien)
                    VALUES (:periodId, :apartmentId, :service, :provider, :customerCode,
                           :oldIndex, :newIndex, :amount)
                    """, params);
        } catch (DataAccessException error) {
            throw conflict("Trùng bản ghi trong kỳ, căn hộ không tồn tại hoặc số liệu quá lớn");
        }
    }

    private long apartmentId(String code) {
        var ids = jdbc.queryForList("SELECT id_can_ho FROM CAN_HO WHERE UPPER(ma_can_ho) = :code",
                Map.of("code", code.toUpperCase()), Long.class);
        if (ids.size() != 1) {
            throw bad(ids.isEmpty() ? "Không tìm thấy căn hộ " + code : "Mã căn hộ " + code + " trùng ở nhiều tòa");
        }
        return ids.get(0);
    }

    private static BigDecimal number(String value) {
        if (value.isEmpty()) return null;
        try {
            return new BigDecimal(value);
        } catch (NumberFormatException error) {
            throw bad("Giá trị số không hợp lệ: " + value);
        }
    }

    private static List<String> split(String line) {
        var cols = new ArrayList<String>();
        var current = new StringBuilder();
        boolean quoted = false;
        for (char ch : line.toCharArray()) {
            if (ch == '"') quoted = !quoted;
            else if (ch == ',' && !quoted) {
                cols.add(current.toString().trim());
                current.setLength(0);
            } else current.append(ch);
        }
        cols.add(current.toString().trim());
        return cols;
    }

    private static ResponseStatusException bad(String message) {
        return new ResponseStatusException(HttpStatus.BAD_REQUEST, message);
    }

    private static ResponseStatusException conflict(String message) {
        return new ResponseStatusException(HttpStatus.CONFLICT, message);
    }
}

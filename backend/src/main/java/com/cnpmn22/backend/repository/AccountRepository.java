package com.cnpmn22.backend.repository;

import java.util.List;
import java.util.Optional;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;

@Repository
public class AccountRepository {
    public record Account(long id, String username, String passwordHash, String status) {
        public boolean active() { return "HOAT_DONG".equals(status); }
    }

    public record Contact(Long personId, String fullName, String email, String phone) {}
    private final JdbcTemplate jdbc;

    public AccountRepository(JdbcTemplate jdbc) { this.jdbc = jdbc; }

    public Optional<Account> findByUsername(String username) {
        return find("ten_dang_nhap", username, true);
    }

    public Optional<Account> findById(long id) { return find("id_tai_khoan", id, false); }

    private Optional<Account> find(String column, Object value, boolean lock) {
        // Column names are internal constants; user input is always bound as a parameter.
        return jdbc.query("SELECT id_tai_khoan, ten_dang_nhap, mat_khau_bam, trang_thai "
                + "FROM TAI_KHOAN WHERE " + column + " = ?" + (lock ? " FOR UPDATE" : ""),
                (rs, row) -> new Account(rs.getLong(1), rs.getString(2), rs.getString(3), rs.getString(4)),
                value).stream().findFirst();
    }

    public void registerFailedLogin(long id) {
        jdbc.update("""
                UPDATE TAI_KHOAN
                SET trang_thai = CASE WHEN so_lan_dang_nhap_sai >= 4 THEN 'BI_KHOA' ELSE trang_thai END,
                    so_lan_dang_nhap_sai = so_lan_dang_nhap_sai + 1
                WHERE id_tai_khoan = ? AND trang_thai = 'HOAT_DONG'
                """, id);
    }

    public void resetFailedLogins(long id) {
        jdbc.update("UPDATE TAI_KHOAN SET so_lan_dang_nhap_sai = 0 WHERE id_tai_khoan = ?", id);
    }

    public Optional<Contact> contact(long id) {
        return jdbc.query("""
                SELECT c.id_ca_nhan, c.ho_ten, c.email, c.dien_thoai
                FROM TAI_KHOAN t JOIN CA_NHAN c ON c.id_ca_nhan = t.id_ca_nhan
                WHERE t.id_tai_khoan = ?
                """, (rs, row) -> new Contact(rs.getLong(1), rs.getString(2),
                        rs.getString(3), rs.getString(4)), id).stream().findFirst();
    }

    public List<String> activeApartments(long id) {
        return jdbc.queryForList("""
                SELECT c.ma_can_ho FROM QUYEN_CAN_HO q
                JOIN CAN_HO c ON c.id_can_ho = q.id_can_ho
                WHERE q.id_tai_khoan = ? AND q.cap_luc <= CURRENT_TIMESTAMP
                  AND (q.thu_hoi_luc IS NULL OR q.thu_hoi_luc > CURRENT_TIMESTAMP)
                ORDER BY c.ma_can_ho
                """, String.class, id);
    }

    public List<String> roles(long id) {
        return jdbc.queryForList("""
                SELECT v.ma_vai_tro FROM VAI_TRO v
                JOIN TAI_KHOAN_VAI_TRO t ON t.id_vai_tro = v.id_vai_tro
                WHERE t.id_tai_khoan = ? ORDER BY v.ma_vai_tro
                """, String.class, id).stream()
                .map(role -> switch (role) {
                    case "ADMIN" -> "ADMIN";
                    case "MANAGER", "QUAN_LY" -> "MANAGER";
                    case "ACCOUNTANT", "KE_TOAN" -> "ACCOUNTANT";
                    case "RESIDENT", "CU_DAN" -> "RESIDENT";
                    default -> null;
                })
                .filter(java.util.Objects::nonNull).distinct().sorted().toList();
    }
}

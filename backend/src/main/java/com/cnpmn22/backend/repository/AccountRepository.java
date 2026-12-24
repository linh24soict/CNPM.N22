package com.cnpmn22.backend.repository;

import java.sql.Statement;
import java.sql.Timestamp;
import java.time.Instant;
import java.util.List;
import java.util.Optional;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;
import org.springframework.jdbc.support.GeneratedKeyHolder;

@Repository
public class AccountRepository {
    public record Account(long id, String username, String passwordHash, String status) {
        public boolean active() { return "HOAT_DONG".equals(status); }
    }

    public record DirectoryEntry(long id, String username, Long personId, String personName, String status) {}

    public record PersonOption(String id, String fullName) {}
  public record ApartmentOption(String id, String code) {}

    public record Contact(Long personId, String fullName, String email, String phone) {}
    private final JdbcTemplate jdbc;

    public AccountRepository(JdbcTemplate jdbc) { this.jdbc = jdbc; }

    public Optional<Account> findByUsername(String username) {
        return find("ten_dang_nhap", username, true);
    }

    public Optional<Account> findById(long id) { return find("id_tai_khoan", id, false); }

    public Optional<Account> lockById(long id) { return find("id_tai_khoan", id, true); }

    public void changePassword(long id, String passwordHash) {
        jdbc.update("UPDATE TAI_KHOAN SET mat_khau_bam = ?, so_lan_dang_nhap_sai = 0 WHERE id_tai_khoan = ?",
                passwordHash, id);
    }

    public boolean lockPerson(long personId) {
        return !jdbc.queryForList("SELECT id_ca_nhan FROM CA_NHAN WHERE id_ca_nhan = ? AND xoa_luc IS NULL FOR UPDATE",
                Long.class, personId).isEmpty();
    }

    public long createAccount(Long personId, String username, String passwordHash, Instant createdAt) {
        return insert("""
                INSERT INTO TAI_KHOAN (id_ca_nhan, ten_dang_nhap, mat_khau_bam, trang_thai, tao_luc)
                VALUES (?, ?, ?, 'HOAT_DONG', ?)
                """, personId, username, passwordHash, Timestamp.from(createdAt));
    }

    public List<PersonOption> personOptions(int limit, int offset) {
        return jdbc.query("SELECT id_ca_nhan, ho_ten FROM CA_NHAN WHERE xoa_luc IS NULL ORDER BY id_ca_nhan LIMIT ? OFFSET ?",
                (rs, row) -> new PersonOption(rs.getString(1), rs.getString(2)), limit, offset);
    }

    public List<ApartmentOption> apartmentOptions() {
        return jdbc.query("SELECT id_can_ho, ma_can_ho FROM CAN_HO ORDER BY id_can_ho",
                (rs, row) -> new ApartmentOption(rs.getString(1), rs.getString(2)));
    }

    public List<DirectoryEntry> directory(int offset, int limit) {
        return jdbc.query("""
                SELECT t.id_tai_khoan, t.ten_dang_nhap, t.id_ca_nhan, c.ho_ten, t.trang_thai
                FROM TAI_KHOAN t LEFT JOIN CA_NHAN c ON c.id_ca_nhan = t.id_ca_nhan
                ORDER BY t.id_tai_khoan LIMIT ? OFFSET ?
                """, (rs, row) -> new DirectoryEntry(rs.getLong(1), rs.getString(2),
                        rs.getObject(3, Long.class), rs.getString(4), rs.getString(5)), limit, offset);
    }

    public long accountCount() {
        return java.util.Objects.requireNonNull(jdbc.queryForObject("SELECT COUNT(*) FROM TAI_KHOAN", Long.class));
    }
        public List<DirectoryEntry> directory(int offset, int limit, Boolean active) {
        return jdbc.query("""
                SELECT t.id_tai_khoan, t.ten_dang_nhap, t.id_ca_nhan, c.ho_ten, t.trang_thai
                FROM TAI_KHOAN t LEFT JOIN CA_NHAN c ON c.id_ca_nhan = t.id_ca_nhan
                """ + statusClause(active) + """
                ORDER BY t.id_tai_khoan LIMIT ? OFFSET ?
                """, (rs, row) -> new DirectoryEntry(rs.getLong(1), rs.getString(2),
                        rs.getObject(3, Long.class), rs.getString(4), rs.getString(5)), limit, offset);
    }

    public long accountCount(Boolean active) {
        return java.util.Objects.requireNonNull(jdbc.queryForObject(
                "SELECT COUNT(*) FROM TAI_KHOAN t " + statusClause(active), Long.class));
    }

    private static String statusClause(Boolean active) {
        if (active == null) {
            return "";
        }
        return active ? "WHERE t.trang_thai = 'HOAT_DONG'\n" : "WHERE t.trang_thai <> 'HOAT_DONG'\n";
    }

    public void lockAdminRole() {
        jdbc.queryForList("SELECT id_vai_tro FROM VAI_TRO WHERE ma_vai_tro = 'ADMIN' FOR UPDATE", Long.class);
    }

    public void linkPerson(long accountId, Long personId) {
        jdbc.update("UPDATE TAI_KHOAN SET id_ca_nhan = ? WHERE id_tai_khoan = ?", personId, accountId);
    }

    public void replaceRole(long accountId, long roleId) {
        jdbc.update("DELETE FROM TAI_KHOAN_VAI_TRO WHERE id_tai_khoan = ?", accountId);
        assignRole(accountId, roleId);
    }

    public void setActive(long accountId, boolean active) {
        jdbc.update("""
                UPDATE TAI_KHOAN SET trang_thai = ?, so_lan_dang_nhap_sai = 0 WHERE id_tai_khoan = ?
                """, active ? "HOAT_DONG" : "BI_KHOA", accountId);
    }

    public List<Long> activeApartmentIds(long accountId) {
        return jdbc.queryForList("""
                SELECT id_can_ho FROM QUYEN_CAN_HO
                WHERE id_tai_khoan = ? AND cap_luc <= CURRENT_TIMESTAMP
                  AND (thu_hoi_luc IS NULL OR thu_hoi_luc > CURRENT_TIMESTAMP)
                ORDER BY id_can_ho
                """, Long.class, accountId);
    }

    public boolean apartmentExists(long apartmentId) {
        return !jdbc.queryForList("SELECT id_can_ho FROM CAN_HO WHERE id_can_ho = ?", Long.class, apartmentId).isEmpty();
    }

    public void replaceApartmentAccess(long accountId, java.util.Set<Long> apartmentIds, Instant now) {
        var timestamp = Timestamp.from(now);
        var current = java.util.Set.copyOf(activeApartmentIds(accountId));
        var outstanding = jdbc.queryForList("""
                SELECT id_can_ho FROM QUYEN_CAN_HO
                WHERE id_tai_khoan=? AND (thu_hoi_luc IS NULL OR thu_hoi_luc > CURRENT_TIMESTAMP)
                """, Long.class, accountId);
        for (long id : outstanding) {
            if (!apartmentIds.contains(id)) {
                jdbc.update("UPDATE QUYEN_CAN_HO SET thu_hoi_luc = GREATEST(cap_luc, ?) WHERE id_tai_khoan = ? AND id_can_ho = ?",
                        timestamp, accountId, id);
            }
        }
        for (long id : apartmentIds) {
            if (!current.contains(id)) {
                int updated = jdbc.update("""
                        UPDATE QUYEN_CAN_HO SET cap_luc = ?, thu_hoi_luc = NULL
                        WHERE id_tai_khoan = ? AND id_can_ho = ?
                        """, timestamp, accountId, id);
                if (updated == 0) {
                    jdbc.update("INSERT INTO QUYEN_CAN_HO (id_tai_khoan, id_can_ho, cap_luc) VALUES (?, ?, ?)",
                            accountId, id, timestamp);
                }
            }
        }
    }

    public Optional<Long> roleId(String role, String seedCode) {
        return jdbc.queryForList("""
                SELECT id_vai_tro FROM VAI_TRO WHERE ma_vai_tro IN (?, ?)
                ORDER BY CASE WHEN ma_vai_tro = ? THEN 0 ELSE 1 END
                """, Long.class, role, seedCode, seedCode).stream().findFirst();
    }

    public void assignRole(long accountId, long roleId) {
        jdbc.update("INSERT INTO TAI_KHOAN_VAI_TRO (id_tai_khoan, id_vai_tro) VALUES (?, ?)", accountId, roleId);
    }

    private long insert(String sql, Object... values) {
        var keys = new GeneratedKeyHolder();
        jdbc.update(connection -> {
            var statement = connection.prepareStatement(sql, Statement.RETURN_GENERATED_KEYS);
            for (int i = 0; i < values.length; i++) {
                statement.setObject(i + 1, values[i]);
            }
            return statement;
        }, keys);
        return java.util.Objects.requireNonNull(keys.getKey()).longValue();
    }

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

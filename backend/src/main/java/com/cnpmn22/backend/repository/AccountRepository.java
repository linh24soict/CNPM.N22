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

    private final JdbcTemplate jdbc;

    public AccountRepository(JdbcTemplate jdbc) { this.jdbc = jdbc; }

    public Optional<Account> findByUsername(String username) {
        return find("ten_dang_nhap", username);
    }

    public Optional<Account> findById(long id) { return find("id_tai_khoan", id); }

    private Optional<Account> find(String column, Object value) {
        // Column names are internal constants; user input is always bound as a parameter.
        return jdbc.query("SELECT id_tai_khoan, ten_dang_nhap, mat_khau_bam, trang_thai "
                + "FROM TAI_KHOAN WHERE " + column + " = ?",
                (rs, row) -> new Account(rs.getLong(1), rs.getString(2), rs.getString(3), rs.getString(4)),
                value).stream().findFirst();
    }

    public List<String> roles(long id) {
        return jdbc.queryForList("""
                SELECT v.ma_vai_tro FROM VAI_TRO v
                JOIN TAI_KHOAN_VAI_TRO t ON t.id_vai_tro = v.id_vai_tro
                WHERE t.id_tai_khoan = ? ORDER BY v.ma_vai_tro
                """, String.class, id);
    }
}

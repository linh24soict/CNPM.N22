package com.cnpmn22.backend.repository;

import java.sql.Timestamp;
import java.time.Instant;
import java.util.Optional;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;

@Repository
public class SessionRepository {
    public record Session(String id, long accountId, Instant expires, boolean revoked) {}
    public record RefreshToken(String hash, String sessionId, boolean used) {}
    private final JdbcTemplate jdbc;

    public SessionRepository(JdbcTemplate jdbc) { this.jdbc = jdbc; }

    public void create(String id, long accountId, Instant now, Instant expires) {
        jdbc.update("INSERT INTO PHIEN_DANG_NHAP(id_phien,id_tai_khoan,tao_luc,het_han_luc) VALUES (?,?,?,?)",
                id, accountId, Timestamp.from(now), Timestamp.from(expires));
    }

    public void storeToken(String hash, String sessionId, Instant now) {
        jdbc.update("INSERT INTO TOKEN_LAM_MOI(bam_token,id_phien,tao_luc) VALUES (?,?,?)",
                hash, sessionId, Timestamp.from(now));
    }

    public Optional<RefreshToken> token(String hash, boolean lock) {
        return jdbc.query("SELECT bam_token,id_phien,da_dung_luc FROM TOKEN_LAM_MOI WHERE bam_token=?"
                + (lock ? " FOR UPDATE" : ""), (rs, row) -> new RefreshToken(
                        rs.getString(1), rs.getString(2), rs.getTimestamp(3) != null), hash).stream().findFirst();
    }

    public Optional<Session> lockSession(String id) {
        return jdbc.query("""
                SELECT id_phien,id_tai_khoan,het_han_luc,thu_hoi_luc
                FROM PHIEN_DANG_NHAP WHERE id_phien=? FOR UPDATE
                """, (rs, row) -> new Session(rs.getString(1), rs.getLong(2),
                        rs.getTimestamp(3).toInstant(), rs.getTimestamp(4) != null), id).stream().findFirst();
    }

    public boolean active(String id, long accountId, Instant now) {
        return Boolean.TRUE.equals(jdbc.queryForObject("""
                SELECT COUNT(*) > 0 FROM PHIEN_DANG_NHAP
                WHERE id_phien=? AND id_tai_khoan=? AND thu_hoi_luc IS NULL AND het_han_luc>?
                """, Boolean.class, id, accountId, Timestamp.from(now)));
    }

    public void consume(String hash, Instant now) {
        jdbc.update("UPDATE TOKEN_LAM_MOI SET da_dung_luc=? WHERE bam_token=?", Timestamp.from(now), hash);
    }

    public void revokeAllForAccount(long accountId, Instant now) {
        jdbc.update("UPDATE PHIEN_DANG_NHAP SET thu_hoi_luc = ? WHERE id_tai_khoan = ? AND thu_hoi_luc IS NULL",
                Timestamp.from(now), accountId);
    }

    public void revoke(String id, Instant now) {
        jdbc.update("UPDATE PHIEN_DANG_NHAP SET thu_hoi_luc=COALESCE(thu_hoi_luc,?) WHERE id_phien=?",
                Timestamp.from(now), id);
    }
}

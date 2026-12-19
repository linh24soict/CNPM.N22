package com.cnpmn22.backend.repository;

import com.fasterxml.jackson.annotation.JsonProperty;
import java.math.BigDecimal;
import java.sql.Statement;
import java.sql.Timestamp;
import java.time.Instant;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Optional;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.core.RowMapper;
import org.springframework.jdbc.core.namedparam.NamedParameterJdbcTemplate;
import org.springframework.jdbc.support.GeneratedKeyHolder;
import org.springframework.stereotype.Repository;

@Repository
public class PropertyRepository {
    public record Building(String buildingId, String buildingCode, String name, String address, Integer totalFloors, String status,
            long totalApartments, long occupiedApartments, long vacantApartments, String description,
            Instant createdAt, Instant updatedAt) {}
    public record BuildingSummary(String id, String code, String name, String address, String status) {}
    public record Apartment(String apartmentId, String buildingId, String buildingCode, String apartmentCode,
            int floor, BigDecimal area, String apartmentType, String status, String note, String ownerName,
            Instant createdAt, Instant updatedAt, BuildingSummary building, Instant grantedAt) {
        @JsonProperty("id")
        public String selectorId() { return apartmentId; }

        @JsonProperty("code")
        public String selectorCode() { return apartmentCode; }
    }
    public record Resident(String residentId, String fullName, String relationship, String phone) {}

    private static final String BUILDINGS = """
            SELECT t.*, (SELECT COUNT(*) FROM CAN_HO a WHERE a.id_toa=t.id_toa) AS total,
            (SELECT COUNT(*) FROM CAN_HO a WHERE a.id_toa=t.id_toa AND a.trang_thai IN
                ('OCCUPIED','DANG_SU_DUNG','RENTED','CHO_THUE')) AS occupied,
            (SELECT COUNT(*) FROM CAN_HO a WHERE a.id_toa=t.id_toa AND a.trang_thai IN ('VACANT','TRONG')) AS vacant
            FROM TOA_NHA t
            """;
    private static final String APARTMENTS = """
            SELECT a.*, t.ma_toa, t.ten_toa, t.dia_chi, t.trang_thai AS building_status,
                CASE a.trang_thai WHEN 'DANG_SU_DUNG' THEN 'OCCUPIED' WHEN 'TRONG' THEN 'VACANT'
                    WHEN 'BAO_TRI' THEN 'MAINTENANCE' WHEN 'CHO_THUE' THEN 'OCCUPIED'
                    WHEN 'RENTED' THEN 'OCCUPIED'
                    ELSE a.trang_thai END AS api_status,
                (SELECT p.ho_ten FROM SO_HUU_CAN_HO o JOIN CA_NHAN p ON p.id_ca_nhan=o.id_ca_nhan
                 WHERE o.id_can_ho=a.id_can_ho AND o.tu_ngay<=CURRENT_DATE
                   AND (o.den_ngay IS NULL OR o.den_ngay>CURRENT_DATE)
                 ORDER BY o.tu_ngay DESC, o.id_so_huu DESC LIMIT 1) AS owner_name
            FROM CAN_HO a JOIN TOA_NHA t ON t.id_toa=a.id_toa
            """;
    private static final String ACTIVE_GRANT_CONDITION = """
            g.cap_luc <= CURRENT_TIMESTAMP
              AND (g.thu_hoi_luc IS NULL OR g.thu_hoi_luc > CURRENT_TIMESTAMP)
            """;
    private static final String ACTIVE_APARTMENT_GRANT = "FROM QUYEN_CAN_HO g WHERE " + ACTIVE_GRANT_CONDITION;
    private static final String RESIDENTS = """
            FROM HO_GIA_DINH h JOIN THANH_VIEN_HO m ON m.id_ho=h.id_ho
            JOIN CA_NHAN p ON p.id_ca_nhan=m.id_ca_nhan
            WHERE h.id_can_ho=? AND h.tu_ngay<=CURRENT_DATE AND (h.den_ngay IS NULL OR h.den_ngay>CURRENT_DATE)
              AND m.tu_ngay<=CURRENT_DATE AND (m.den_ngay IS NULL OR m.den_ngay>CURRENT_DATE)
            """;
    private static final RowMapper<Building> BUILDING = (rs, row) -> new Building(
            rs.getString("id_toa"), rs.getString("ma_toa"), rs.getString("ten_toa"), rs.getString("dia_chi"),
            rs.getObject("tong_so_tang", Integer.class), rs.getString("trang_thai"), rs.getLong("total"), rs.getLong("occupied"),
            rs.getLong("vacant"), rs.getString("mo_ta"), instant(rs.getTimestamp("tao_luc")),
            instant(rs.getTimestamp("cap_nhat_luc")));
    private static final RowMapper<Apartment> APARTMENT = (rs, row) -> new Apartment(
            rs.getString("id_can_ho"), rs.getString("id_toa"), rs.getString("ma_toa"), rs.getString("ma_can_ho"),
            rs.getInt("so_tang"), rs.getBigDecimal("dien_tich"), rs.getString("loai_can_ho"),
            rs.getString("api_status"), rs.getString("ghi_chu"), rs.getString("owner_name"),
            instant(rs.getTimestamp("tao_luc")), instant(rs.getTimestamp("cap_nhat_luc")),
            new BuildingSummary(rs.getString("id_toa"), rs.getString("ma_toa"), rs.getString("ten_toa"),
                    rs.getString("dia_chi"), rs.getString("building_status")), instant(rs.getTimestamp("granted_at")));

    private final JdbcTemplate jdbc;
    private final NamedParameterJdbcTemplate named;

    public PropertyRepository(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
        this.named = new NamedParameterJdbcTemplate(jdbc);
    }

    public List<Building> buildings(String keyword, int limit, int offset) {
        return named.query(BUILDINGS + buildingFilter() + " ORDER BY t.id_toa LIMIT :limit OFFSET :offset",
                Map.of("keyword", keyword, "limit", limit, "offset", offset), BUILDING);
    }

    public long buildingCount(String keyword) {
        return Objects.requireNonNull(named.queryForObject("SELECT COUNT(*) FROM TOA_NHA t" + buildingFilter(),
                Map.of("keyword", keyword), Long.class));
    }

    private static String buildingFilter() {
        return " WHERE (LOCATE(LOWER(:keyword),LOWER(t.ma_toa))>0 OR LOCATE(LOWER(:keyword),LOWER(t.ten_toa))>0)";
    }

    public Optional<Building> building(long id) {
        return jdbc.query(BUILDINGS + " WHERE t.id_toa=?", BUILDING, id).stream().findFirst();
    }

    public boolean lockBuilding(long id) {
        return !jdbc.queryForList("SELECT id_toa FROM TOA_NHA WHERE id_toa=? FOR UPDATE", Long.class, id).isEmpty();
    }

    public int highestFloor(long id) {
        return Objects.requireNonNull(jdbc.queryForObject(
                "SELECT COALESCE(MAX(so_tang),0) FROM CAN_HO WHERE id_toa=?", Integer.class, id));
    }

    public long createBuilding(String code, String name, String address, Integer floors, String description, String status) {
        return insert("""
                INSERT INTO TOA_NHA (ma_toa,ten_toa,dia_chi,tong_so_tang,mo_ta,trang_thai,tao_luc,cap_nhat_luc)
                VALUES (?,?,?,?,?,?,CURRENT_TIMESTAMP(6),CURRENT_TIMESTAMP(6))
                """, code, name, address, floors, description, status);
    }

    public void updateBuilding(long id, String code, String name, String address, Integer floors, String description, String status) {
        jdbc.update("""
                UPDATE TOA_NHA SET ma_toa=?,ten_toa=?,dia_chi=?,tong_so_tang=?,mo_ta=?,trang_thai=?,cap_nhat_luc=CURRENT_TIMESTAMP(6)
                WHERE id_toa=?
                """, code, name, address, floors, description, status, id);
    }

    public int deleteBuilding(long id) {
        return jdbc.update("DELETE FROM TOA_NHA WHERE id_toa=?", id);
    }

    public List<Apartment> apartments(Map<String, Object> filters, int limit, int offset) {
        var params = new java.util.HashMap<>(filters);
        params.put("limit", limit);
        params.put("offset", offset);
        String grant = filters.containsKey("accountId")
                ? "(SELECT g.cap_luc " + ACTIVE_APARTMENT_GRANT
                    + " AND g.id_tai_khoan=:accountId AND g.id_can_ho=q.id_can_ho)"
                : "NULL";
        return named.query("SELECT q.*, " + grant + " AS granted_at FROM (" + APARTMENTS + ") q" + apartmentFilter(filters)
                + " ORDER BY q.id_can_ho LIMIT :limit OFFSET :offset", params, APARTMENT);
    }

    public long apartmentCount(Map<String, Object> filters) {
        return Objects.requireNonNull(named.queryForObject("SELECT COUNT(*) FROM (" + APARTMENTS + ") q"
                + apartmentFilter(filters), filters, Long.class));
    }

    private static String apartmentFilter(Map<String, Object> filters) {
        return " WHERE LOCATE(LOWER(:keyword),LOWER(q.ma_can_ho))>0"
                + (filters.containsKey("buildingId") ? " AND q.id_toa=:buildingId" : "")
                + (filters.containsKey("floor") ? " AND q.so_tang=:floor" : "")
                + (filters.containsKey("status") ? " AND q.api_status=:status" : "")
                + (filters.containsKey("accountId")
                    ? " AND EXISTS (SELECT 1 " + ACTIVE_APARTMENT_GRANT
                        + " AND g.id_tai_khoan=:accountId AND g.id_can_ho=q.id_can_ho)"
                    : "");
    }

    public Optional<Apartment> apartment(long id) {
        return jdbc.query("SELECT q.*, NULL AS granted_at FROM (" + APARTMENTS + " WHERE a.id_can_ho=?) q",
                APARTMENT, id).stream().findFirst();
    }

    public Optional<Apartment> grantedApartment(long id, long accountId) {
        return jdbc.query("""
                SELECT q.*, g.cap_luc AS granted_at FROM (
                """ + APARTMENTS + """
                WHERE a.id_can_ho=?) q JOIN QUYEN_CAN_HO g ON g.id_can_ho=q.id_can_ho
                WHERE g.id_tai_khoan=? AND
                """ + ACTIVE_GRANT_CONDITION, APARTMENT, id, accountId).stream().findFirst();
    }

    public boolean lockApartment(long id) {
        return !jdbc.queryForList("SELECT id_can_ho FROM CAN_HO WHERE id_can_ho=? FOR UPDATE", Long.class, id).isEmpty();
    }

    public List<Resident> residents(long id) {
        return jdbc.query("SELECT p.id_ca_nhan,p.ho_ten,m.quan_he_voi_chu_ho,p.dien_thoai "
                + RESIDENTS + " ORDER BY p.id_ca_nhan,m.id_thanh_vien",
                (rs, row) -> new Resident(rs.getString(1), rs.getString(2), rs.getString(3), rs.getString(4)), id);
    }

    public boolean hasResidents(long id) {
        return Boolean.TRUE.equals(jdbc.queryForObject("SELECT COUNT(*)>0 " + RESIDENTS, Boolean.class, id));
    }

    public long createApartment(long building, String code, int floor, BigDecimal area, String type,
            String status, String note) {
        return insert("""
                INSERT INTO CAN_HO (id_toa,ma_can_ho,so_tang,dien_tich,loai_can_ho,trang_thai,ghi_chu,tao_luc,cap_nhat_luc)
                VALUES (?,?,?,?,?,?,?,CURRENT_TIMESTAMP(6),CURRENT_TIMESTAMP(6))
                """, building, code, floor, area, type, status, note);
    }

    public void updateApartment(long id, long building, String code, int floor, BigDecimal area, String type,
            String status, String note) {
        jdbc.update("""
                UPDATE CAN_HO SET id_toa=?,ma_can_ho=?,so_tang=?,dien_tich=?,loai_can_ho=?,trang_thai=?,ghi_chu=?,
                    cap_nhat_luc=CURRENT_TIMESTAMP(6) WHERE id_can_ho=?
                """, building, code, floor, area, type, status, note, id);
    }

    public int deleteApartment(long id) {
        return jdbc.update("DELETE FROM CAN_HO WHERE id_can_ho=?", id);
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
        return Objects.requireNonNull(keys.getKey()).longValue();
    }

    private static Instant instant(Timestamp timestamp) {
        return timestamp == null ? null : timestamp.toInstant();
    }
}

package com.cnpmn22.backend.repository;

import java.sql.Statement;
import java.time.LocalDate;
import java.time.LocalDateTime;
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
public class ResidencyRepository {
    public record Profile(String residentId, String householdId, String apartmentId, String apartmentCode,
            String fullName, String nationalId, LocalDate dateOfBirth, String gender, String phone, String email,
            String relationship, boolean isHead, LocalDate moveInDate, LocalDate moveOutDate, String status, String residencyStatus) {}
    public record Household(String id, String householdCode, String apartmentId, String apartmentCode,
            String buildingName, LocalDate registrationDate, LocalDate endDate,
            String headPersonId, String headFullName, long memberCount) {}
    public record Ownership(String ownershipId, String apartmentId, String personId, String fullName,
            String nationalId, String phone, String email, LocalDate startDate, LocalDate endDate, String status) {}
    public record Membership(long id, long householdId, long personId, LocalDate start, LocalDate end, String relationship, boolean head) {}
    public record Apartment(long id, String status, String buildingStatus) {}
    public record Event(String changeId, String residentId, String householdId, String apartmentId, String apartmentCode,
            String fullName, String changeType, LocalDateTime effectiveDate, LocalDateTime recordedAt,
            String reason, String residencyStatus, String endDate, String recordedBy,
            String previousRelationship, String relationship, Boolean previousHead, Boolean head,
            String householdCode, String nationalId) {}

    private static final String RESIDENCY_STATUS = """
            CASE WHEN q.id_thanh_vien IS NULL OR q.tu_ngay>CURRENT_DATE
                   OR (q.den_ngay IS NOT NULL AND q.den_ngay<=CURRENT_DATE) THEN 'DA_CHUYEN_DI'
                 ELSE COALESCE((
                     SELECT JSON_UNQUOTE(JSON_EXTRACT(e.noi_dung_thay_doi,'$.residencyStatus'))
                     FROM BIEN_DONG_CU_TRU e JOIN THANH_VIEN_HO segment ON segment.id_thanh_vien=e.id_thanh_vien
                     WHERE segment.id_ca_nhan=q.id_ca_nhan AND segment.id_ho=q.id_ho
                       AND e.ngay_hieu_luc>=COALESCE((
                           SELECT MAX(start_event.ngay_hieu_luc)
                           FROM BIEN_DONG_CU_TRU start_event
                           JOIN THANH_VIEN_HO start_segment ON start_segment.id_thanh_vien=start_event.id_thanh_vien
                           WHERE start_segment.id_ca_nhan=q.id_ca_nhan AND start_segment.id_ho=q.id_ho
                             AND start_event.loai_bien_dong='MOVE_IN' AND start_event.ngay_hieu_luc<=q.tu_ngay
                       ), q.tu_ngay)
                       AND e.ngay_hieu_luc<CURRENT_DATE + INTERVAL 1 DAY
                       AND JSON_TYPE(JSON_EXTRACT(e.noi_dung_thay_doi,'$.residencyStatus'))='STRING'
                       AND (JSON_TYPE(JSON_EXTRACT(e.noi_dung_thay_doi,'$.endDate')) IS NULL
                            OR JSON_TYPE(JSON_EXTRACT(e.noi_dung_thay_doi,'$.endDate'))='NULL'
                            OR JSON_UNQUOTE(JSON_EXTRACT(e.noi_dung_thay_doi,'$.endDate'))>CURRENT_DATE)
                     ORDER BY e.ngay_hieu_luc DESC,e.id_bien_dong DESC LIMIT 1
                 ),'THUONG_TRU') END AS residency_status
            """;
    private static final String PROFILE = """
            SELECT p.*, m.id_thanh_vien, m.id_ho, m.quan_he_voi_chu_ho, m.la_chu_ho, m.tu_ngay, m.den_ngay,
                   a.id_can_ho, a.ma_can_ho, a.id_toa,
                   CASE WHEN m.tu_ngay<=CURRENT_DATE AND (m.den_ngay IS NULL OR m.den_ngay>CURRENT_DATE)
                        THEN 'ACTIVE' ELSE 'INACTIVE' END AS api_status
            FROM CA_NHAN p
            LEFT JOIN THANH_VIEN_HO m ON m.id_thanh_vien=(
                SELECT m2.id_thanh_vien FROM THANH_VIEN_HO m2 WHERE m2.id_ca_nhan=p.id_ca_nhan
                ORDER BY (m2.tu_ngay<=CURRENT_DATE) DESC, m2.tu_ngay DESC, m2.id_thanh_vien DESC LIMIT 1
            )
            LEFT JOIN HO_GIA_DINH h ON h.id_ho=m.id_ho
            LEFT JOIN CAN_HO a ON a.id_can_ho=h.id_can_ho
            WHERE p.xoa_luc IS NULL
            """;
    private static final RowMapper<Profile> PROFILE_ROW = (rs, row) -> new Profile(
            rs.getString("id_ca_nhan"), rs.getString("id_ho"), rs.getString("id_can_ho"), rs.getString("ma_can_ho"),
            rs.getString("ho_ten"), rs.getString("so_dinh_danh"), rs.getObject("ngay_sinh", LocalDate.class),
            rs.getString("gioi_tinh"), rs.getString("dien_thoai"), rs.getString("email"),
            rs.getString("quan_he_voi_chu_ho"), rs.getBoolean("la_chu_ho"), rs.getObject("tu_ngay", LocalDate.class),
            rs.getObject("den_ngay", LocalDate.class), rs.getString("api_status"), rs.getString("residency_status"));
    private static final String HOUSEHOLD = """
            SELECT h.*, a.ma_can_ho, t.ten_toa, head.id_ca_nhan AS head_person_id, head.ho_ten AS head_name,
                   (SELECT COUNT(*) FROM THANH_VIEN_HO m
                    WHERE m.id_ho=h.id_ho AND m.tu_ngay<=CURRENT_DATE
                      AND (m.den_ngay IS NULL OR m.den_ngay>CURRENT_DATE)) AS member_count
            FROM HO_GIA_DINH h
            JOIN CAN_HO a ON a.id_can_ho=h.id_can_ho JOIN TOA_NHA t ON t.id_toa=a.id_toa
            LEFT JOIN THANH_VIEN_HO head_member ON head_member.id_ho=h.id_ho AND head_member.la_chu_ho=1
                     AND head_member.tu_ngay<=CURRENT_DATE
                     AND (head_member.den_ngay IS NULL OR head_member.den_ngay>CURRENT_DATE)
            LEFT JOIN CA_NHAN head ON head.id_ca_nhan=head_member.id_ca_nhan
            """;
    private static final RowMapper<Household> HOUSEHOLD_ROW = (rs, row) -> new Household(
            rs.getString("id_ho"), rs.getString("ma_ho"), rs.getString("id_can_ho"), rs.getString("ma_can_ho"),
            rs.getString("ten_toa"), rs.getObject("tu_ngay", LocalDate.class), rs.getObject("den_ngay", LocalDate.class),
            rs.getString("head_person_id"), rs.getString("head_name"), rs.getLong("member_count"));
    private static final String OWNERSHIP = """
            SELECT o.id_so_huu, o.id_can_ho, o.id_ca_nhan, p.ho_ten, p.so_dinh_danh, p.dien_thoai, p.email,
                   o.tu_ngay, o.den_ngay,
                   CASE WHEN o.tu_ngay>CURRENT_DATE THEN 'SCHEDULED'
                        WHEN o.den_ngay<=CURRENT_DATE THEN 'ENDED' ELSE 'ACTIVE' END AS ownership_status
            FROM SO_HUU_CAN_HO o JOIN CA_NHAN p ON p.id_ca_nhan=o.id_ca_nhan
            WHERE o.id_can_ho=?
            """;
    private static final RowMapper<Ownership> OWNERSHIP_ROW = (rs, row) -> new Ownership(
            rs.getString(1), rs.getString(2), rs.getString(3), rs.getString(4), rs.getString(5),
            rs.getString(6), rs.getString(7), rs.getObject(8, LocalDate.class),
            rs.getObject(9, LocalDate.class), rs.getString(10));
    private final JdbcTemplate jdbc;
    private final NamedParameterJdbcTemplate named;

    public ResidencyRepository(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
        this.named = new NamedParameterJdbcTemplate(jdbc);
    }

    public List<Profile> profiles(Map<String,Object> filters) {
        String page = "SELECT q.* FROM (" + PROFILE + ") q " + profileFilter(filters)
                + " ORDER BY q.id_ca_nhan LIMIT :size OFFSET :offset";
        return named.query(withResidencyStatus(page) + " ORDER BY q.id_ca_nhan", filters, PROFILE_ROW);
    }

    public long profileCount(Map<String,Object> filters) {
        return Objects.requireNonNull(named.queryForObject("SELECT COUNT(*) FROM (" + PROFILE + ") q "
                + profileFilter(filters), filters, Long.class));
    }

    private static String profileFilter(Map<String,Object> filters) {
        return """
                WHERE q.id_ho IS NOT NULL AND (LOCATE(LOWER(:keyword),LOWER(q.ho_ten))>0
                    OR LOCATE(:keyword,COALESCE(q.so_dinh_danh,''))>0
                    OR LOCATE(:keyword,COALESCE(q.dien_thoai,''))>0)
                """
                + (filters.containsKey("buildingId") ? " AND q.id_toa=:buildingId" : "")
                + (filters.containsKey("apartmentId") ? " AND q.id_can_ho=:apartmentId" : "")
                + (filters.containsKey("status") ? " AND q.api_status=:status" : "");
    }

    public Optional<Profile> profile(long id) {
        return jdbc.query(withResidencyStatus(PROFILE + " AND p.id_ca_nhan=?"), PROFILE_ROW, id)
                .stream().findFirst();
    }

    public List<Household> households(Long apartmentId, int size, int offset) {
        if (apartmentId == null) {
            return jdbc.query(HOUSEHOLD + " ORDER BY h.id_ho LIMIT ? OFFSET ?", HOUSEHOLD_ROW, size, offset);
        }
        return jdbc.query(HOUSEHOLD + " WHERE h.id_can_ho=? ORDER BY h.id_ho LIMIT ? OFFSET ?",
                HOUSEHOLD_ROW, apartmentId, size, offset);
    }

    public Optional<Household> household(long id) {
        return jdbc.query(HOUSEHOLD + " WHERE h.id_ho=?", HOUSEHOLD_ROW, id).stream().findFirst();
    }

    public List<Profile> householdMembers(long id) {
        String members = """
                SELECT p.*, m.id_thanh_vien,m.id_ho,m.quan_he_voi_chu_ho,m.la_chu_ho,m.tu_ngay,m.den_ngay,
                       a.id_can_ho,a.ma_can_ho,
                       CASE WHEN m.tu_ngay<=CURRENT_DATE AND (m.den_ngay IS NULL OR m.den_ngay>CURRENT_DATE)
                            THEN 'ACTIVE' ELSE 'INACTIVE' END AS api_status
                FROM THANH_VIEN_HO m JOIN CA_NHAN p ON p.id_ca_nhan=m.id_ca_nhan
                JOIN HO_GIA_DINH h ON h.id_ho=m.id_ho JOIN CAN_HO a ON a.id_can_ho=h.id_can_ho
                WHERE m.id_ho=? AND p.xoa_luc IS NULL
                """;
        return jdbc.query(withResidencyStatus(members) + " ORDER BY q.tu_ngay,q.id_thanh_vien", PROFILE_ROW, id);
    }

    private static String withResidencyStatus(String profiles) {
        return "SELECT q.*, " + RESIDENCY_STATUS + " FROM (" + profiles + ") q";
    }

    public List<Ownership> owners(long apartment, LocalDate asOf) {
        return asOf == null
                ? jdbc.query(OWNERSHIP + " ORDER BY o.tu_ngay DESC, o.id_so_huu DESC", OWNERSHIP_ROW, apartment)
                : jdbc.query(OWNERSHIP + """
                         AND o.tu_ngay<=? AND (o.den_ngay IS NULL OR o.den_ngay>?)
                         ORDER BY o.tu_ngay DESC, o.id_so_huu DESC
                        """, OWNERSHIP_ROW, apartment, asOf, asOf);
    }

    public Optional<Ownership> ownership(long apartment, long ownership) {
        return jdbc.query(OWNERSHIP + " AND o.id_so_huu=?", OWNERSHIP_ROW, apartment, ownership).stream().findFirst();
    }

    public boolean apartmentExists(long apartment) {
        return exists("SELECT COUNT(*) FROM CAN_HO WHERE id_can_ho=?", apartment);
    }

    public boolean overlapsOwnership(long apartment, long person, LocalDate start, LocalDate end) {
        return exists("""
                SELECT COUNT(*) FROM SO_HUU_CAN_HO WHERE id_can_ho=? AND id_ca_nhan=?
                  AND tu_ngay<COALESCE(?, DATE '9999-12-31') AND (den_ngay IS NULL OR den_ngay>?)
                """, apartment, person, end, start);
    }

    public boolean hasCurrentOrFutureOwnership(long person, LocalDate date) {
        return exists("""
                SELECT COUNT(*) FROM SO_HUU_CAN_HO WHERE id_ca_nhan=? AND (den_ngay IS NULL OR den_ngay>?)
                """, person, date);
    }

    public long createOwnership(long apartment, long person, LocalDate start, LocalDate end) {
        return insert("""
                INSERT INTO SO_HUU_CAN_HO(id_can_ho,id_ca_nhan,tu_ngay,den_ngay) VALUES (?,?,?,?)
                """, apartment, person, start, end);
    }

    public void endOwnership(long ownership, LocalDate end) {
        jdbc.update("UPDATE SO_HUU_CAN_HO SET den_ngay=? WHERE id_so_huu=?", end, ownership);
    }

    public LocalDate today() {
        return Objects.requireNonNull(jdbc.queryForObject("SELECT CURRENT_DATE", LocalDate.class));
    }

    public void endHousehold(long id, LocalDate date) {
        jdbc.update("UPDATE HO_GIA_DINH SET den_ngay=? WHERE id_ho=?", date, id);
    }

    public List<Membership> activeHouseholdMemberships(long id, LocalDate date) {
        return jdbc.query("""
                SELECT id_thanh_vien,id_ho,id_ca_nhan,tu_ngay,den_ngay,quan_he_voi_chu_ho,la_chu_ho FROM THANH_VIEN_HO
                WHERE id_ho=? AND tu_ngay<=? AND (den_ngay IS NULL OR den_ngay>?) ORDER BY id_ca_nhan
                """, (rs,row)->new Membership(rs.getLong(1),rs.getLong(2),rs.getLong(3),
                rs.getObject(4,LocalDate.class),rs.getObject(5,LocalDate.class),rs.getString(6),rs.getBoolean(7)), id,date,date);
    }

    public boolean householdHasMembersAfter(long id, LocalDate date) {
        return exists("SELECT COUNT(*) FROM THANH_VIEN_HO WHERE id_ho=? AND (den_ngay IS NULL OR den_ngay>?)", id,date);
    }

    public boolean ownsProfile(long accountId, long personId) {
        return exists("SELECT COUNT(*) FROM TAI_KHOAN WHERE id_tai_khoan=? AND id_ca_nhan=?", accountId, personId);
    }

    public boolean lockPerson(long id) {
        return !jdbc.queryForList("SELECT id_ca_nhan FROM CA_NHAN WHERE id_ca_nhan=? AND xoa_luc IS NULL FOR UPDATE",
                Long.class, id).isEmpty();
    }

    public Optional<Apartment> lockApartment(long id) {
        return jdbc.query("""
                SELECT a.id_can_ho,a.trang_thai,t.trang_thai FROM CAN_HO a
                JOIN TOA_NHA t ON t.id_toa=a.id_toa WHERE a.id_can_ho=? FOR UPDATE
                """, (rs, row) -> new Apartment(rs.getLong(1),rs.getString(2),rs.getString(3)), id)
                .stream().findFirst();
    }

    public List<Long> activeHouseholds(long apartmentId, LocalDate date) {
        return jdbc.queryForList("""
                SELECT id_ho FROM HO_GIA_DINH WHERE id_can_ho=? AND tu_ngay<=?
                AND (den_ngay IS NULL OR den_ngay>?) ORDER BY id_ho LIMIT 2
                """, Long.class, apartmentId, date, date);
    }

    public Optional<Membership> activeMembership(long person, long apartment, LocalDate date) {
        return jdbc.query("""
                SELECT m.id_thanh_vien,m.id_ho,m.id_ca_nhan,m.tu_ngay,m.den_ngay,
                       m.quan_he_voi_chu_ho,m.la_chu_ho FROM THANH_VIEN_HO m
                JOIN HO_GIA_DINH h ON h.id_ho=m.id_ho
                WHERE m.id_ca_nhan=? AND h.id_can_ho=? AND m.tu_ngay<=?
                  AND (m.den_ngay IS NULL OR m.den_ngay>?)
                ORDER BY m.tu_ngay DESC LIMIT 1
                """, (rs, row) -> new Membership(rs.getLong(1),rs.getLong(2),rs.getLong(3),
                rs.getObject(4,LocalDate.class),rs.getObject(5,LocalDate.class),rs.getString(6),rs.getBoolean(7)), person, apartment, date, date)
                .stream().findFirst();
    }

    public boolean hasOverlappingMembership(long person, LocalDate date) {
        return exists("SELECT COUNT(*) FROM THANH_VIEN_HO WHERE id_ca_nhan=? AND (den_ngay IS NULL OR den_ngay>?)",
                person,date);
    }

    public boolean hasLaterMembershipInHousehold(Membership membership, LocalDate date) {
        return exists("""
                SELECT COUNT(*) FROM THANH_VIEN_HO
                WHERE id_ho=? AND id_ca_nhan=? AND tu_ngay>?
                """, membership.householdId(), membership.personId(), date);
    }

    public int applyEffectiveOccupancy() {
        return jdbc.update("""
                UPDATE CAN_HO a JOIN TOA_NHA b ON b.id_toa=a.id_toa
                SET a.trang_thai=CASE WHEN EXISTS (
                    SELECT 1 FROM HO_GIA_DINH h JOIN THANH_VIEN_HO m ON m.id_ho=h.id_ho
                    WHERE h.id_can_ho=a.id_can_ho AND m.tu_ngay<=CURRENT_DATE
                      AND (m.den_ngay IS NULL OR m.den_ngay>CURRENT_DATE)
                ) THEN 'OCCUPIED' ELSE 'VACANT' END,
                a.cap_nhat_luc=CURRENT_TIMESTAMP(6)
                WHERE a.trang_thai IN ('VACANT','TRONG','OCCUPIED','DANG_SU_DUNG','RENTED','CHO_THUE')
                  AND b.trang_thai='DANG_HOAT_DONG'
                  AND EXISTS (
                      SELECT 1 FROM HO_GIA_DINH h
                      JOIN THANH_VIEN_HO m ON m.id_ho=h.id_ho
                      JOIN BIEN_DONG_CU_TRU e ON e.id_thanh_vien=m.id_thanh_vien
                      WHERE h.id_can_ho=a.id_can_ho AND (
                          (e.loai_bien_dong IN ('MOVE_IN','MOVE_OUT')
                           AND e.ngay_hieu_luc<=CURRENT_DATE
                           AND (a.cap_nhat_luc IS NULL OR e.ngay_hieu_luc>a.cap_nhat_luc))
                          OR (m.den_ngay<=CURRENT_DATE
                              AND (a.cap_nhat_luc IS NULL OR m.den_ngay>a.cap_nhat_luc))
                      )
                  )
                """);
    }

    public boolean activeApartmentMembers(long apartment, LocalDate date) {
        return exists("""
                SELECT COUNT(*) FROM THANH_VIEN_HO m JOIN HO_GIA_DINH h ON h.id_ho=m.id_ho
                WHERE h.id_can_ho=? AND m.tu_ngay<=? AND (m.den_ngay IS NULL OR m.den_ngay>?)
                """,apartment,date,date);
    }

    public boolean activeHead(long household, LocalDate date) {
        return exists("""
                SELECT COUNT(*) FROM THANH_VIEN_HO WHERE id_ho=? AND la_chu_ho=1 AND tu_ngay<=?
                AND (den_ngay IS NULL OR den_ngay>?)
                """,household,date,date);
    }

    public boolean hasAccountOrPendingProof(long person) {
        return exists("""
                SELECT COUNT(*) FROM TAI_KHOAN t WHERE t.id_ca_nhan=? AND
                 (t.trang_thai='HOAT_DONG' OR EXISTS(SELECT 1 FROM MINH_CHUNG m
                   WHERE m.id_nguoi_gui=t.id_tai_khoan AND m.trang_thai='CHO_DOI_SOAT'))
                """,person);
    }

    public long createPerson(String name,String nationalId,LocalDate birth,String gender,String phone,String email) {
        return insert("""
                INSERT INTO CA_NHAN(ho_ten,so_dinh_danh,ngay_sinh,gioi_tinh,dien_thoai,email) VALUES(?,?,?,?,?,?)
                """,name,nationalId,birth,gender,phone,email);
    }

    public void updatePerson(long id,String name,String nationalId,LocalDate birth,String gender,String phone,String email) {
        jdbc.update("""
                UPDATE CA_NHAN SET ho_ten=?,so_dinh_danh=?,ngay_sinh=?,gioi_tinh=?,dien_thoai=?,email=?
                WHERE id_ca_nhan=?
                """,name,nationalId,birth,gender,phone,email,id);
    }

    public void softDelete(long id) {
        jdbc.update("UPDATE CA_NHAN SET xoa_luc=CURRENT_TIMESTAMP(6) WHERE id_ca_nhan=?",id);
    }

    public long createHousehold(long apartment,String code,LocalDate date) {
        return insert("INSERT INTO HO_GIA_DINH(id_can_ho,ma_ho,tu_ngay) VALUES(?,?,?)",apartment,code,date);
    }

    public long addMember(long household,long person,String relationship,boolean head,LocalDate start,LocalDate end) {
        return insert("""
                INSERT INTO THANH_VIEN_HO(id_ho,id_ca_nhan,quan_he_voi_chu_ho,la_chu_ho,tu_ngay,den_ngay)
                VALUES(?,?,?,?,?,?)
                """,household,person,relationship,head,start,end);
    }

    public void endMembership(long membership,LocalDate date) {
        jdbc.update("UPDATE THANH_VIEN_HO SET den_ngay=? WHERE id_thanh_vien=?",date,membership);
    }

    public void updateMembership(long membership, String relationship, boolean head) {
        jdbc.update("""
                UPDATE THANH_VIEN_HO SET quan_he_voi_chu_ho=?, la_chu_ho=? WHERE id_thanh_vien=?
                """, relationship, head, membership);
    }

    public long recordMemberChange(long membership, long actor, String type, LocalDate date, String reason,
            Membership previous, String relationship, boolean head) {
        return insert("""
                INSERT INTO BIEN_DONG_CU_TRU
                    (id_thanh_vien,id_nguoi_ghi_nhan,loai_bien_dong,ngay_hieu_luc,noi_dung_thay_doi,ghi_nhan_luc)
                VALUES(?,?,?,?,JSON_OBJECT('reason',?,'previousRelationship',?,'relationship',?,
                         'previousHead',?,'head',?),CURRENT_TIMESTAMP)
                """, membership, actor, type, date.atStartOfDay(), reason,
                previous.relationship(), relationship, previous.head() ? 1 : 0, head ? 1 : 0);
    }

    public LocalDateTime recordedAt(long event) {
        return jdbc.queryForObject("SELECT ghi_nhan_luc FROM BIEN_DONG_CU_TRU WHERE id_bien_dong=?",
                LocalDateTime.class, event);
    }

    public void setApartmentStatus(long id,String status) {
        jdbc.update("UPDATE CAN_HO SET trang_thai=?,cap_nhat_luc=CURRENT_TIMESTAMP(6) WHERE id_can_ho=?",status,id);
    }

    public long recordEvent(long membership,long actor,String type,LocalDate date,String reason,String residencyStatus,LocalDate end) {
        return insert("""
                INSERT INTO BIEN_DONG_CU_TRU
                    (id_thanh_vien,id_nguoi_ghi_nhan,loai_bien_dong,ngay_hieu_luc,noi_dung_thay_doi,ghi_nhan_luc)
                VALUES(?,?,?,?,JSON_OBJECT('reason',?,'residencyStatus',?,'endDate',?),CURRENT_TIMESTAMP)
                """,membership,actor,type,date.atStartOfDay(),reason,residencyStatus,end == null ? null : end.toString());
    }

    public List<Event> events(Map<String,Object> filters) {
        boolean allMembers = !filters.containsKey("residentId") && !filters.containsKey("householdId")
                && !filters.containsKey("apartmentId") && !filters.containsKey("type");
        // Start with the ordered event index for global history, and let scoped filters choose a join order.
        String select = allMembers ? "SELECT /*+ JOIN_PREFIX(e) */ " : "SELECT ";
        String sql = select + """
                e.id_bien_dong,p.id_ca_nhan,h.id_ho,a.id_can_ho,a.ma_can_ho,p.ho_ten,
                       e.loai_bien_dong,e.ngay_hieu_luc,e.ghi_nhan_luc,t.ten_dang_nhap,
                       CASE WHEN JSON_TYPE(JSON_EXTRACT(e.noi_dung_thay_doi,'$.reason'))='STRING' THEN JSON_UNQUOTE(JSON_EXTRACT(e.noi_dung_thay_doi,'$.reason')) END AS event_reason,
                       CASE WHEN JSON_TYPE(JSON_EXTRACT(e.noi_dung_thay_doi,'$.residencyStatus'))='STRING' THEN JSON_UNQUOTE(JSON_EXTRACT(e.noi_dung_thay_doi,'$.residencyStatus')) END AS event_status,
                       CASE WHEN JSON_TYPE(JSON_EXTRACT(e.noi_dung_thay_doi,'$.endDate'))='STRING' THEN JSON_UNQUOTE(JSON_EXTRACT(e.noi_dung_thay_doi,'$.endDate')) END AS event_end,
                       JSON_UNQUOTE(JSON_EXTRACT(e.noi_dung_thay_doi,'$.previousRelationship')) AS previous_relationship,
                       JSON_UNQUOTE(JSON_EXTRACT(e.noi_dung_thay_doi,'$.relationship')) AS relationship,
                       JSON_EXTRACT(e.noi_dung_thay_doi,'$.previousHead') + 0 AS previous_head,
                       JSON_EXTRACT(e.noi_dung_thay_doi,'$.head') + 0 AS head,
                       h.ma_ho, p.so_dinh_danh
                FROM BIEN_DONG_CU_TRU e JOIN THANH_VIEN_HO m ON m.id_thanh_vien=e.id_thanh_vien
                JOIN CA_NHAN p ON p.id_ca_nhan=m.id_ca_nhan JOIN HO_GIA_DINH h ON h.id_ho=m.id_ho
                JOIN CAN_HO a ON a.id_can_ho=h.id_can_ho JOIN TAI_KHOAN t ON t.id_tai_khoan=e.id_nguoi_ghi_nhan
                WHERE 1=1
                """;
        if(filters.containsKey("residentId")) sql += " AND p.id_ca_nhan=:residentId";
        if(filters.containsKey("householdId")) sql += " AND h.id_ho=:householdId";
        if(filters.containsKey("apartmentId")) sql += " AND a.id_can_ho=:apartmentId";
        if(filters.containsKey("type")) sql += " AND e.loai_bien_dong=:type";
        if(filters.containsKey("from")) sql += " AND e.ngay_hieu_luc>=:from";
        if(filters.containsKey("to")) sql += " AND e.ngay_hieu_luc<:to";
        return named.query(sql+" ORDER BY e.ngay_hieu_luc DESC,e.id_bien_dong DESC LIMIT :size OFFSET :offset",
                filters,(rs,row)->new Event(rs.getString(1),rs.getString(2),rs.getString(3),rs.getString(4),
                        rs.getString(5),rs.getString(6),rs.getString(7),rs.getObject(8,LocalDateTime.class),
                        rs.getObject(9,LocalDateTime.class),rs.getString(11),rs.getString(12),rs.getString(13),rs.getString(10),
                        rs.getString(14),rs.getString(15),rs.getObject(16,Boolean.class),rs.getObject(17,Boolean.class),
                        rs.getString(18),rs.getString(19)));
    }

    private boolean exists(String sql,Object... args) {
        return Objects.requireNonNull(jdbc.queryForObject(sql,Long.class,args))>0;
    }

    private long insert(String sql,Object... args) {
        var key=new GeneratedKeyHolder();
        jdbc.update(connection->{
            var statement=connection.prepareStatement(sql,Statement.RETURN_GENERATED_KEYS);
            for(int i=0;i<args.length;i++) statement.setObject(i+1,args[i]);
            return statement;
        },key);
        return Objects.requireNonNull(key.getKey()).longValue();
    }
}

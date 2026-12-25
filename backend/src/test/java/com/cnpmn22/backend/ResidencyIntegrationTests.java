package com.cnpmn22.backend;

import static org.assertj.core.api.Assertions.assertThat;

import com.cnpmn22.backend.repository.ResidencyRepository;

import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.time.LocalDate;
import java.util.List;
import java.util.UUID;
import java.util.regex.Pattern;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.condition.EnabledIfEnvironmentVariable;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.web.server.LocalServerPort;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.context.ActiveProfiles;

@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT)
@ActiveProfiles("test")
@EnabledIfEnvironmentVariable(named = "RUN_MYSQL_TESTS", matches = "true")
class ResidencyIntegrationTests {
    @LocalServerPort int port;
    @Autowired JdbcTemplate jdbc;
    @Autowired ResidencyRepository residency;
    @Autowired PasswordEncoder passwords;
    private final HttpClient client = HttpClient.newHttpClient();

    @Test
    void registersAndMovesOutHouseholdWithHistoryAndOccupancy() throws Exception {
        String runId = UUID.randomUUID().toString().substring(0, 8);
        String nationalId = "S02-" + runId;
        String admin = seedAndLogin("residency.admin." + runId, "ADMIN", null);
        String building = field(call(201, "POST", "/buildings", """
                {"buildingCode":"S02-%s","name":"Residency Test","totalFloors":5,"status":"DANG_HOAT_DONG"}
                """.formatted(runId), admin), "buildingId");
        String apartment = field(call(201, "POST", "/apartments", """
                {"buildingId":%s,"apartmentCode":"S02-201","floor":2,"area":78.5}
                """.formatted(building), admin), "apartmentId");
        LocalDate today = jdbc.queryForObject("SELECT CURRENT_DATE", LocalDate.class);
        String registration = """
                {"apartmentId":%s,"fullName":"Residency Example","nationalId":"%s",
                 "gender":"FEMALE","relationship":"SELF","moveInDate":"%s"}
                """.formatted(apartment, nationalId, today.minusDays(5));
        String registered = call(201, "POST", "/residents", registration, admin);
        String resident = field(registered, "residentId");
        String household = field(registered, "householdId");
        String residentToken = seedAndLogin("residency.self." + runId, "CU_DAN", resident);
        call(409, "POST", "/residents", registration, admin);
        call(409, "DELETE", "/residents/" + resident, null, admin);
        call(403, "GET", "/residents", null, residentToken);
        call(403, "GET", "/residents/" + (Long.parseLong(resident) + 1), null, residentToken);
        assertThat(call(200, "GET", "/residents/" + resident, null, residentToken)).contains(nationalId);
        assertThat(call(200, "GET", "/residents?keyword=" + nationalId + "&status=ACTIVE", null, admin))
                .contains(nationalId, "THUONG_TRU");
        assertThat(call(200, "GET", "/apartments/" + apartment, null, admin)).contains("OCCUPIED");
        assertThat(call(200, "PATCH", "/residents/" + resident, """
                {"phone":"0123456789"}
                """, admin)).contains("0123456789");
        call(201, "POST", "/residency-changes", """
                {"residentId":%s,"apartmentId":%s,"changeType":"TEMP_ABSENCE",
                 "effectiveDate":"%s","endDate":"%s","reason":"Travel"}
                """.formatted(resident, apartment, today.minusDays(2), today.plusDays(2)), admin);
        assertThat(call(200, "GET", "/residents/" + resident, null, admin)).contains("TAM_VANG");
        call(201, "POST", "/households/" + household + "/move-out", """
                {"effectiveDate":"%s","reason":"Relocated"}
                """.formatted(today.minusDays(1)), admin);
        assertThat(call(200, "GET", "/apartments/" + apartment, null, admin)).contains("VACANT");
        assertThat(call(200, "GET", "/residents/" + resident + "/residency-changes", null, residentToken))
                .contains("MOVE_IN", "TEMPORARY_ABSENCE", "MOVE_OUT", "Relocated", "householdCode", nationalId);
    }

    @Test
    void auditsMemberChangesAndAppliesScheduledOccupancyOnlyWhenDue() throws Exception {
        String runId = UUID.randomUUID().toString().substring(0, 8);
        String admin = seedAndLogin("residency.audit." + runId, "ADMIN", null);
        String building = field(call(201, "POST", "/buildings", """
                {"buildingCode":"AUD-%s","name":"Audit Test","totalFloors":5,"status":"DANG_HOAT_DONG"}
                """.formatted(runId), admin), "buildingId");
        String apartment = field(call(201, "POST", "/apartments", """
                {"buildingId":%s,"apartmentCode":"AUD-201","floor":2,"area":78.5}
                """.formatted(building), admin), "apartmentId");
        LocalDate today = jdbc.queryForObject("SELECT CURRENT_DATE", LocalDate.class);
        String first = call(201, "POST", "/residents", """
                {"apartmentId":%s,"fullName":"Former Head","nationalId":"AUD-A-%s",
                 "relationship":"SELF","moveInDate":"%s"}
                """.formatted(apartment, runId, today.minusDays(5)), admin);
        String firstId = field(first, "residentId");
        String household = field(first, "householdId");
        String second = call(201, "POST", "/residents", """
                {"apartmentId":%s,"householdId":%s,"fullName":"New Head","nationalId":"AUD-B-%s",
                 "relationship":"CHILD","moveInDate":"%s"}
                """.formatted(apartment, household, runId, today.minusDays(4)), admin);
        String secondId = field(second, "residentId");
        assertThat(call(200, "GET", "/households?apartmentId=" + apartment, null, admin))
                .contains("\"headFullName\":\"Former Head\"", "\"memberCount\":2");
        String activeProfiles = "/residents?apartmentId=" + apartment + "&status=ACTIVE&size=1";
        assertThat(call(200, "GET", activeProfiles, null, admin))
                .contains("Former Head", "\"totalItems\":2", "THUONG_TRU").doesNotContain("New Head");
        assertThat(call(200, "GET", activeProfiles + "&page=2", null, admin))
                .contains("New Head", "\"totalItems\":2", "THUONG_TRU").doesNotContain("Former Head");
        assertThat(call(200, "GET", "/households/" + household, null, admin))
                .contains("Former Head", "New Head", "THUONG_TRU");
        assertThat(call(200, "GET", "/residency-changes?from=" + today.minusDays(10) + "&size=1", null, admin))
                .contains("\"changeId\"");
        call(201, "POST", "/residency-changes", """
                {"residentId":%s,"apartmentId":%s,"changeType":"CHANGE_HEAD","effectiveDate":"%s",
                 "relationship":"SELF","previousHeadRelationship":"PARENT"}
                """.formatted(secondId, apartment, today.minusDays(2)), admin);
        assertThat(call(200, "GET", "/residents/" + firstId, null, admin))
                .contains("\"isHead\":false", "\"relationship\":\"PARENT\"");
        assertThat(call(200, "GET", "/residents/" + secondId, null, admin))
                .contains("\"isHead\":true", "\"relationship\":\"SELF\"");
        assertThat(jdbc.queryForObject("""
                SELECT COUNT(*) FROM THANH_VIEN_HO WHERE id_ca_nhan=? AND la_chu_ho=TRUE AND den_ngay=?
                """, Integer.class, firstId, today.minusDays(2))).isEqualTo(1);
        String departure = """
                {"residentId":%s,"apartmentId":%s,"changeType":"MOVE_OUT","effectiveDate":"%s"%s}
                """;
        call(400, "POST", "/residency-changes",
                departure.formatted(secondId, apartment, today.minusDays(1), ""), admin);
        call(201, "POST", "/residency-changes",
                departure.formatted(secondId, apartment, today.minusDays(1), ",\"replacementHeadId\":" + firstId), admin);
        assertThat(call(200, "GET", "/residents/" + firstId, null, admin)).contains("\"isHead\":true");
        assertThat(call(200, "GET", "/residents/" + secondId, null, admin)).contains("\"status\":\"INACTIVE\"");
        call(201, "POST", "/residency-changes", """
                {"residentId":%s,"apartmentId":%s,"changeType":"UPDATE_MEMBER","effectiveDate":"%s",
                 "relationship":"FAMILY_MEMBER"}
                """.formatted(firstId, apartment, today.minusDays(1)), admin);
        assertThat(call(200, "GET", "/residents/" + firstId + "/residency-changes", null, admin))
                .contains("UPDATE_MEMBER", "CHANGE_HEAD", "previousRelationship", "FAMILY_MEMBER");
        call(201, "POST", "/households/" + household + "/move-out", """
                {"effectiveDate":"%s"}
                """.formatted(today.plusDays(1)), admin);
        residency.applyEffectiveOccupancy();
        assertThat(call(200, "GET", "/residents/" + firstId, null, admin)).contains("\"status\":\"ACTIVE\"");
        assertThat(call(200, "GET", "/apartments/" + apartment, null, admin)).contains("OCCUPIED");

        // Model a restart after a due membership transition with a stale apartment timestamp.
        jdbc.update("""
                UPDATE THANH_VIEN_HO SET den_ngay=?
                WHERE id_ho=? AND den_ngay=?
                """, today, household, today.plusDays(1));
        jdbc.update("UPDATE CAN_HO SET cap_nhat_luc=? WHERE id_can_ho=?", today.minusDays(1).atStartOfDay(), apartment);
        assertThat(residency.applyEffectiveOccupancy()).isPositive();
        assertThat(call(200, "GET", "/apartments/" + apartment, null, admin)).contains("VACANT");
    }

    @Test
    void keepsOwnershipIndependentAndTransfersAtomically() throws Exception {
        String runId = UUID.randomUUID().toString().substring(0, 8);
        String manager = seedAndLogin("ownership.manager." + runId, "QUAN_LY", null);
        String resident = seedAndLogin("ownership.resident." + runId, "CU_DAN", null);
        String building = field(call(201, "POST", "/buildings", """
                {"buildingCode":"OWN-%s","name":"Ownership Test","totalFloors":5,"status":"DANG_HOAT_DONG"}
                """.formatted(runId), manager), "buildingId");
        String apartment = field(call(201, "POST", "/apartments", """
                {"buildingId":%s,"apartmentCode":"OWN-201","floor":2,"area":78.5}
                """.formatted(building), manager), "apartmentId");
        String owners = "/apartments/" + apartment + "/owners";
        LocalDate today = jdbc.queryForObject("SELECT CURRENT_DATE", LocalDate.class);
        String firstBody = """
                {"person":{"fullName":"First Owner","nationalId":"OWN-A-%s"},"startDate":"%s"}
                """.formatted(runId, today.minusDays(10));
        call(401, "GET", owners, null, null);
        call(403, "GET", owners, null, resident);
        call(403, "POST", owners, firstBody, resident);
        String first = call(201, "POST", owners, firstBody, manager);
        String firstId = field(first, "ownershipId");
        String firstPerson = field(first, "personId");
        assertThat(call(200, "GET", "/apartments/" + apartment, null, manager)).contains("VACANT", "First Owner");
        assertThat(call(200, "GET", "/residents?keyword=OWN-A-" + runId, null, manager))
                .contains("\"items\":[]");
        call(409, "DELETE", "/residents/" + firstPerson, null, manager);
        call(409, "POST", owners, """
                {"personId":%s,"startDate":"%s"}
                """.formatted(firstPerson, today.minusDays(5)), manager);

        String coOwner = call(201, "POST", owners, """
                {"person":{"fullName":"Co Owner","nationalId":"OWN-B-%s"},"startDate":"%s"}
                """.formatted(runId, today.minusDays(5)), manager);
        String coOwnerId = field(coOwner, "ownershipId");
        String coOwnerPerson = field(coOwner, "personId");
        call(409, "POST", owners, """
                {"personId":%s,"replacesOwnershipId":%s,"startDate":"%s"}
                """.formatted(coOwnerPerson, firstId, today), manager);
        assertThat(call(200, "GET", owners + "/" + firstId, null, manager)).contains("\"status\":\"ACTIVE\"");

        String transfer = call(201, "POST", owners, """
                {"person":{"fullName":"New Owner","nationalId":"OWN-C-%s"},
                 "replacesOwnershipId":%s,"startDate":"%s"}
                """.formatted(runId, firstId, today), manager);
        assertThat(transfer).contains("New Owner", "\"status\":\"ACTIVE\"");
        assertThat(call(200, "GET", owners + "/" + firstId, null, manager))
                .contains("First Owner", "\"status\":\"ENDED\"");
        assertThat(call(200, "GET", owners + "?asOf=" + today, null, manager))
                .contains("Co Owner", "New Owner").doesNotContain("First Owner");
        assertThat(call(200, "GET", owners + "?asOf=" + today.minusDays(1), null, manager))
                .contains("First Owner", "Co Owner").doesNotContain("New Owner");
        call(400, "PATCH", owners + "/" + coOwnerId, """
                {"endDate":"%s"}
                """.formatted(today.minusDays(5)), manager);
        call(200, "PATCH", owners + "/" + coOwnerId, """
                {"endDate":"%s"}
                """.formatted(today), manager);
        assertThat(call(200, "GET", owners, null, manager)).contains("Co Owner", "First Owner", "New Owner");
        assertThat(jdbc.queryForObject("""
                SELECT COUNT(*) FROM THANH_VIEN_HO m JOIN HO_GIA_DINH h ON h.id_ho=m.id_ho WHERE h.id_can_ho=?
                """, Integer.class, apartment)).isZero();
    }

    @Test
    void showsAllocatedPaymentsAndPendingEvidenceWithinApartmentGrants() throws Exception {
        String runId = UUID.randomUUID().toString().substring(0, 8);
        String staffUsername = "finance.staff." + runId;
        String accountant = seedAndLogin(staffUsername, "KE_TOAN", null);
        String residentUsername = "finance.resident." + runId;
        String nationalId = "FIN-" + runId;
        jdbc.update("INSERT INTO CA_NHAN(ho_ten,so_dinh_danh) VALUES ('Finance Resident',?)", nationalId);
        String person = jdbc.queryForObject("SELECT id_ca_nhan FROM CA_NHAN WHERE so_dinh_danh=?", String.class, nationalId);
        String resident = seedAndLogin(residentUsername, "CU_DAN", person);
        long account = jdbc.queryForObject("SELECT id_tai_khoan FROM TAI_KHOAN WHERE ten_dang_nhap=?",
                Long.class, residentUsername);
        LocalDate today = jdbc.queryForObject("SELECT CURRENT_DATE", LocalDate.class);
        String periodCode = "FIN-" + runId;
        jdbc.update("""
                INSERT INTO KY_THU(ma_ky,ten_ky,tu_ngay,den_ngay,han_nop,trang_thai)
                VALUES (?, 'Finance test', ?, ?, ?, 'DANG_LAP')
                """, periodCode, today.minusDays(10), today.plusDays(1), today.minusDays(2));
        long period = jdbc.queryForObject("SELECT id_ky_thu FROM KY_THU WHERE ma_ky=?", Long.class, periodCode);

        var apartments = jdbc.queryForList("""
                SELECT DISTINCT a.id_can_ho FROM AP_DUNG_PHI a JOIN CAU_HINH_PHI c ON c.id_cau_hinh=a.id_cau_hinh
                JOIN LOAI_KHOAN_THU f ON f.id_loai_thu=c.id_loai_thu WHERE f.ma_loai='PHI_QUAN_LY'
                ORDER BY a.id_can_ho LIMIT 2
                """, Long.class);
        long visible = apartments.getFirst();
        long hidden = apartments.getLast();
        jdbc.update("""
                INSERT INTO QUYEN_CAN_HO(id_tai_khoan,id_can_ho,cap_luc)
                VALUES (?,?,CURRENT_TIMESTAMP)
                """, account, visible);
        for (long apartment : apartments) {
            long application = jdbc.queryForObject("""
                    SELECT a.id_ap_dung FROM AP_DUNG_PHI a JOIN CAU_HINH_PHI c ON c.id_cau_hinh=a.id_cau_hinh
                    JOIN LOAI_KHOAN_THU f ON f.id_loai_thu=c.id_loai_thu
                    WHERE a.id_can_ho=? AND f.ma_loai='PHI_QUAN_LY' AND c.phien_ban=1
                    """, Long.class, apartment);
            String feeGroup = jdbc.queryForObject(
                    "SELECT nhom_khoan_thu FROM LOAI_KHOAN_THU WHERE ma_loai='PHI_QUAN_LY'", String.class);
            jdbc.update("""
                    INSERT INTO KHOAN_PHAI_NOP(id_ap_dung,id_ky_thu,so_luong_chot,don_gia_chot,so_tien,
                                              nhom_thu_chot,can_cu_tinh_chot)
                    VALUES (?,?,1,100,100,?,JSON_OBJECT())
                    """, application, period, feeGroup);
        }
        long payable = jdbc.queryForObject("""
                SELECT k.id_khoan_nop FROM KHOAN_PHAI_NOP k JOIN AP_DUNG_PHI a ON a.id_ap_dung=k.id_ap_dung
                WHERE a.id_can_ho=? AND k.id_ky_thu=?
                """, Long.class, visible, period);
        jdbc.update("""
                INSERT INTO THANH_TOAN(id_can_ho,id_nguoi_xac_nhan,nguon_giao_dich,ma_giao_dich_ngoai,
                                      so_tien_thuc_nhan,nhan_luc,xac_nhan_luc)
                SELECT ?,id_tai_khoan,'TEST',?,30,CURRENT_TIMESTAMP,CURRENT_TIMESTAMP
                FROM TAI_KHOAN WHERE ten_dang_nhap=?
                """, visible, periodCode, staffUsername);
        long payment = jdbc.queryForObject("SELECT id_thanh_toan FROM THANH_TOAN WHERE ma_giao_dich_ngoai=?",
                Long.class, periodCode);
        jdbc.update("""
                INSERT INTO PHAN_BO_THANH_TOAN(id_thanh_toan,id_khoan_nop,so_tien_phan_bo) VALUES (?,?,30)
                """, payment, payable);
        boolean extendedEvidence = Boolean.TRUE.equals(jdbc.queryForObject("""
                SELECT COUNT(*) = 1 FROM information_schema.columns
                WHERE table_schema=DATABASE() AND table_name='MINH_CHUNG' AND column_name='ly_do_tu_choi'
                """, Boolean.class));
        String rejectionReason = "Amount does not match proof";
        if (extendedEvidence) {
            jdbc.update("""
                    INSERT INTO MINH_CHUNG(id_khoan_nop,id_can_ho,id_nguoi_gui,thong_tin_giao_dich,
                                           so_tien_khai_bao,trang_thai,gui_luc)
                    VALUES (?,?,?,'Pending transfer',70,'CHO_DOI_SOAT',CURRENT_TIMESTAMP)
                    """, payable, visible, account);
        } else {
            jdbc.update("""
                    INSERT INTO MINH_CHUNG(id_khoan_nop,id_nguoi_gui,thong_tin_giao_dich,
                                           so_tien_khai_bao,trang_thai,gui_luc)
                    VALUES (?,?,'Pending transfer',70,'CHO_DOI_SOAT',CURRENT_TIMESTAMP)
                    """, payable, account);
        }
        String debt = "/resident/debt?periodId=" + period;
        String history = "/resident/payment-history?periodId=" + period;
        call(401, "GET", debt, null, null);
        call(403, "GET", debt + "&apartmentId=" + hidden, null, resident);
        call(403, "GET", history + "&apartmentId=" + hidden, null, resident);
        assertThat(call(200, "GET", debt + "&overdueOnly=true&feeCode=PHI_QUAN_LY", null, resident))
                .contains("\"totalDebt\":70", "\"overdueDebt\":70", "\"paidAmount\":30",
                        "\"daysOverdue\":2", "PENDING_CONFIRM")
                .doesNotContain("\"apartmentId\":\"" + hidden + "\"");
        assertThat(call(200, "GET", debt, null, accountant)).contains("\"totalDebt\":170");
        String confirmedHistory = history + "&feeCode=PHI_QUAN_LY&status=CONFIRMED&size=1";
        assertThat(call(200, "GET", confirmedHistory, null, resident))
                .contains("\"totalItems\":1", "\"amount\":30", "CONFIRMED", periodCode, "\"receiptNumber\":null");
        String receiptNumber = "PT-" + runId;
        jdbc.update("""
                INSERT INTO BIEN_NHAN(id_thanh_toan,so_bien_nhan,duong_dan_tep,phat_hanh_luc)
                VALUES (?,?,?,CURRENT_TIMESTAMP)
                """, payment, receiptNumber, "/api/v1/receipts/" + receiptNumber);
        assertThat(call(200, "GET", confirmedHistory, null, resident))
                .contains("\"totalItems\":1", "\"receiptNumber\":\"" + receiptNumber + "\"")
                .doesNotContain("Pending transfer");
        if (extendedEvidence) {
            jdbc.update("""
                    INSERT INTO MINH_CHUNG(id_khoan_nop,id_can_ho,id_nguoi_gui,thong_tin_giao_dich,
                                           so_tien_khai_bao,trang_thai,ly_do_tu_choi,gui_luc)
                    VALUES (?,?,?,'Rejected transfer',70,'BI_TU_CHOI',?,CURRENT_TIMESTAMP)
                    """, payable, visible, account, rejectionReason);
        } else {
            jdbc.update("""
                    INSERT INTO MINH_CHUNG(id_khoan_nop,id_nguoi_gui,thong_tin_giao_dich,
                                           so_tien_khai_bao,trang_thai,gui_luc)
                    VALUES (?,?,'Rejected transfer',70,'BI_TU_CHOI',CURRENT_TIMESTAMP)
                    """, payable, account);
        }
        assertThat(call(200, "GET", history + "&status=PENDING_CONFIRM", null, resident))
                .contains("\"totalItems\":1", "PENDING_CONFIRM", "\"amount\":null", "\"transactionAmount\":70")
                .doesNotContain("Pending transfer", "REJECTED");
        assertThat(call(200, "GET", history + "&status=REJECTED", null, resident))
                .contains("\"totalItems\":1", "REJECTED", "\"receiptNumber\":null",
                        extendedEvidence ? "\"rejectionReason\":\"" + rejectionReason + "\"" : "\"rejectionReason\":null")
                .doesNotContain("Rejected transfer");
        assertThat(call(200, "GET", history + "&size=1", null, resident))
                .contains("\"totalItems\":3", "\"totalPages\":3");
        assertThat(call(200, "GET", history + "&feeCode=UNKNOWN", null, resident)).contains("\"totalItems\":0");
        jdbc.update("UPDATE KY_THU SET han_nop=? WHERE id_ky_thu=?", today, period);
        assertThat(call(200, "GET", debt + "&overdueOnly=true", null, resident)).contains("\"debts\":[]");
        jdbc.update("UPDATE QUYEN_CAN_HO SET thu_hoi_luc=CURRENT_TIMESTAMP WHERE id_tai_khoan=?", account);
        assertThat(call(200, "GET", debt, null, resident)).contains("\"debts\":[]");
        assertThat(call(200, "GET", history, null, resident)).contains("\"totalItems\":0");
    }

    @Test
    void queuesOverdueRemindersOnlyForEligibleResidents() throws Exception {
        String runId = UUID.randomUUID().toString().substring(0, 8);
        String actor = "billing.accountant." + runId;
        String accountant = seedAndLogin(actor, "KE_TOAN", null);
        LocalDate today = jdbc.queryForObject("SELECT CURRENT_DATE", LocalDate.class);
        String code = "REM-" + runId;
        jdbc.update("""
                INSERT INTO KY_THU(ma_ky,ten_ky,tu_ngay,den_ngay,han_nop,trang_thai)
                VALUES (?, 'Billing reminder test', ?, ?, ?, 'DANG_LAP')
                """, code, today.minusDays(14), today.plusDays(1), today.minusDays(1));
        long cycle = jdbc.queryForObject("SELECT id_ky_thu FROM KY_THU WHERE ma_ky=?", Long.class, code);
        String feeGroup = jdbc.queryForObject(
                "SELECT nhom_khoan_thu FROM LOAI_KHOAN_THU WHERE ma_loai='PHI_QUAN_LY'", String.class);
        String secondBuildingCode = code + "-T";
        jdbc.update("INSERT INTO TOA_NHA(ma_toa,ten_toa) VALUES (?, 'Reminder scope test')", secondBuildingCode);
        long secondBuilding = jdbc.queryForObject("SELECT id_toa FROM TOA_NHA WHERE ma_toa=?", Long.class, secondBuildingCode);
        long firstBuilding = jdbc.queryForObject("SELECT MIN(id_toa) FROM TOA_NHA", Long.class);
        for (int index = 0; index < 3; index++) {
            String apartmentCode = code + "-" + index;
            jdbc.update("""
                    INSERT INTO CAN_HO(id_toa,ma_can_ho,dien_tich,trang_thai,so_tang)
                    VALUES (?,?,75,'VACANT',1)
                    """, index == 2 ? secondBuilding : firstBuilding, apartmentCode);
            long apartment = jdbc.queryForObject("SELECT id_can_ho FROM CAN_HO WHERE ma_can_ho=?",
                    Long.class, apartmentCode);
            jdbc.update("""
                    INSERT INTO AP_DUNG_PHI(id_cau_hinh,id_can_ho,tu_ngay)
                    SELECT c.id_cau_hinh,?,c.tu_ngay FROM CAU_HINH_PHI c
                    JOIN LOAI_KHOAN_THU l ON l.id_loai_thu=c.id_loai_thu
                    WHERE l.ma_loai='PHI_QUAN_LY' AND c.phien_ban=1
                    """, apartment);
            long application = jdbc.queryForObject("SELECT id_ap_dung FROM AP_DUNG_PHI WHERE id_can_ho=?",
                    Long.class, apartment);
            jdbc.update("""
                    INSERT INTO KHOAN_PHAI_NOP(id_ap_dung,id_ky_thu,so_luong_chot,don_gia_chot,so_tien,
                                              nhom_thu_chot,can_cu_tinh_chot)
                    VALUES (?,?,1,100,100,?,JSON_OBJECT())
                    """, application, cycle, feeGroup);
        }
        var apartments = jdbc.queryForList("""
                SELECT DISTINCT a.id_can_ho FROM AP_DUNG_PHI a
                JOIN KHOAN_PHAI_NOP k ON k.id_ap_dung=a.id_ap_dung WHERE k.id_ky_thu=? ORDER BY a.id_can_ho
                """, Long.class, cycle);
        assertThat(apartments).hasSize(3);
        String eligible = null;
        for (int index = 0; index < apartments.size(); index++) {
            String name = "billing.resident." + runId + "." + index;
            String nationalId = "REM-" + runId + "-" + index;
            jdbc.update("INSERT INTO CA_NHAN(ho_ten,so_dinh_danh,email) VALUES('Billing Resident',?,?)",
                    nationalId, nationalId + "@example.test");
            String person = jdbc.queryForObject("SELECT id_ca_nhan FROM CA_NHAN WHERE so_dinh_danh=?",
                    String.class, nationalId);
            String token = seedAndLogin(name, "CU_DAN", person);
            if (index == 0) eligible = token;
            jdbc.update("""
                    INSERT INTO QUYEN_CAN_HO(id_tai_khoan,id_can_ho,cap_luc,thu_hoi_luc)
                    SELECT id_tai_khoan,?,CURRENT_TIMESTAMP,CASE WHEN ? THEN CURRENT_TIMESTAMP END
                    FROM TAI_KHOAN WHERE ten_dang_nhap=?
                    """, apartments.get(index), index == 2, name);
        }
        jdbc.update("""
                INSERT INTO THANH_TOAN(id_can_ho,id_nguoi_xac_nhan,nguon_giao_dich,ma_giao_dich_ngoai,
                                      so_tien_thuc_nhan,nhan_luc,xac_nhan_luc)
                SELECT ?,id_tai_khoan,'TEST',?,100,CURRENT_TIMESTAMP,CURRENT_TIMESTAMP
                FROM TAI_KHOAN WHERE ten_dang_nhap=?
                """, apartments.get(1), code, actor);
        long payment = jdbc.queryForObject(
                "SELECT id_thanh_toan FROM THANH_TOAN WHERE ma_giao_dich_ngoai=?", Long.class, code);
        long payable = jdbc.queryForObject("""
                SELECT k.id_khoan_nop FROM KHOAN_PHAI_NOP k
                JOIN AP_DUNG_PHI a ON a.id_ap_dung=k.id_ap_dung WHERE a.id_can_ho=? AND k.id_ky_thu=?
                """, Long.class, apartments.get(1), cycle);
        jdbc.update("""
                INSERT INTO PHAN_BO_THANH_TOAN(id_thanh_toan,id_khoan_nop,so_tien_phan_bo) VALUES (?,?,100)
                """, payment, payable);
        String request = """
                {"billingCycleId":%s,"targetStatus":"OVERDUE_ONLY"}
                """.formatted(cycle);
        call(403, "POST", "/notifications/billing", request, eligible);
        for (String channel : List.of("EMAIL", "SMS")) {
            call(400, "POST", "/notifications/billing", """
                    {"billingCycleId":%s,"channels":["%s"],"targetStatus":"OVERDUE_ONLY"}
                    """.formatted(cycle, channel), accountant);
        }
        String batch = call(201, "POST", "/notifications/billing", request, accountant);
        assertThat(batch).contains("\"recipientCount\":1", "\"deliveryStatus\":\"SENT\"");
        String batchId = field(batch, "batchId");
        assertThat(jdbc.queryForList("""
                SELECT kenh_gui FROM GUI_THONG_BAO WHERE id_thong_bao=? AND id_can_ho=?
                  AND trang_thai_gui='SENT' AND gui_luc IS NOT NULL
                """, String.class, batchId, apartments.getFirst())).containsExactly("IN_APP");
        assertThat(jdbc.queryForObject("SELECT COUNT(*) FROM GUI_THONG_BAO WHERE id_thong_bao=?",
                Integer.class, batchId)).isEqualTo(1);
        assertThat(call(200, "GET", "/notifications?billingCycleId=" + cycle, null, accountant))
                .contains("\"totalItems\":1", "\"queuedDeliveries\":0", "\"sentDeliveries\":1");
        assertThat(call(200, "GET", "/notifications/" + batchId + "/deliveries", null, accountant))
                .contains("\"totalItems\":1", "\"recipientName\":\"Billing Resident\"");
        call(403, "GET", "/notifications/" + batchId, null, eligible);
        assertThat(call(200, "GET", "/me/notifications?read=false", null, eligible))
                .contains("\"batchId\":\"" + batchId + "\"", "\"read\":false",
                        "Căn hộ: " + code + "-0", "Tổng khoản phải nộp: 100 đ", "Còn phải nộp: 100 đ",
                        "Hạn nộp: " + today.minusDays(1).format(java.time.format.DateTimeFormatter.ofPattern("dd/MM/uuuu")))
                .doesNotContain("Căn hộ: " + code + "-1");
        assertThat(call(200, "PATCH", "/me/notifications/" + batchId + "/read", null, eligible))
                .contains("\"updatedDeliveries\":1");
        assertThat(call(200, "PATCH", "/me/notifications/" + batchId + "/read", null, eligible))
                .contains("\"updatedDeliveries\":0");
        assertThat(call(200, "GET", "/notifications/" + batchId, null, accountant))
                .contains("\"readRecipientCount\":1", "\"readApartmentCount\":1");
        assertThat(call(200, "GET", "/notifications/summary?billingCycleId=" + cycle, null, accountant))
                .contains("\"batchCount\":1", "\"overdueBatchCount\":1", "\"targetApartmentCount\":1",
                        "\"readApartmentCount\":1");
        assertThat(call(200, "GET", "/me/notifications/" + batchId, null, eligible)).contains("\"read\":true");
        call(404, "PATCH", "/me/notifications/999999999/read", null, eligible);
        jdbc.update("UPDATE QUYEN_CAN_HO SET thu_hoi_luc=NULL WHERE id_can_ho=?", apartments.get(2));
        String scopedRequest = """
                {"billingCycleId":%s,"channels":["IN_APP"],"targetStatus":"OVERDUE_ONLY",%s}
                """;
        String apartmentBatch = field(call(201, "POST", "/notifications/billing",
                scopedRequest.formatted(cycle, "\"apartmentId\":" + apartments.getFirst()), accountant), "batchId");
        assertThat(jdbc.queryForList("SELECT id_can_ho FROM GUI_THONG_BAO WHERE id_thong_bao=?",
                Long.class, apartmentBatch)).containsExactly(apartments.getFirst());
        String buildingBatch = field(call(201, "POST", "/notifications/billing",
                scopedRequest.formatted(cycle, "\"buildingId\":" + secondBuilding), accountant), "batchId");
        assertThat(jdbc.queryForList("SELECT id_can_ho FROM GUI_THONG_BAO WHERE id_thong_bao=?",
                Long.class, buildingBatch)).containsExactly(apartments.get(2));
        call(400, "POST", "/notifications/billing",
                scopedRequest.formatted(cycle, "\"buildingId\":" + secondBuilding
                        + ",\"apartmentId\":" + apartments.getFirst()), accountant);
        long residentAccount = jdbc.queryForObject("SELECT id_tai_khoan FROM TAI_KHOAN WHERE ten_dang_nhap=?",
                Long.class, "billing.resident." + runId + ".0");
        jdbc.update("INSERT INTO QUYEN_CAN_HO(id_tai_khoan,id_can_ho,cap_luc) VALUES (?,?,CURRENT_TIMESTAMP)",
                residentAccount, apartments.get(2));
        String multiBatch = field(call(201, "POST", "/notifications/billing", """
                {"billingCycleId":%s,"channels":["IN_APP"],"targetStatus":"OVERDUE_ONLY"}
                """.formatted(cycle), accountant), "batchId");
        String inbox = "/me/notifications?type=NHAC_NO_QUA_HAN&read=false";
        assertThat(call(200, "GET", inbox + "&apartmentId=" + apartments.get(2), null, eligible))
                .contains("\"totalItems\":1", "\"apartmentId\":\"" + apartments.get(2) + "\"", multiBatch)
                .doesNotContain("\"apartmentId\":\"" + apartments.getFirst() + "\"");
        assertThat(call(200, "GET", inbox + "&apartmentId=" + apartments.get(1), null, eligible))
                .contains("\"totalItems\":0");
        assertThat(call(200, "PATCH", "/me/notifications/" + multiBatch + "/read?apartmentId="
                + apartments.get(2), null, eligible)).contains("\"updatedDeliveries\":1");
        assertThat(call(200, "GET", "/me/notifications/" + multiBatch + "?apartmentId=" + apartments.getFirst(),
                null, eligible)).contains("\"read\":false");
        assertThat(call(200, "PATCH", "/me/notifications/read-all", null, eligible))
                .contains("\"updatedDeliveries\":2");
        jdbc.update("UPDATE QUYEN_CAN_HO SET thu_hoi_luc=CURRENT_TIMESTAMP WHERE id_can_ho=?",
                apartments.getFirst());
        call(404, "GET", "/me/notifications/" + batchId, null, eligible);
        jdbc.update("UPDATE KY_THU SET han_nop=? WHERE id_ky_thu=?", today, cycle);
        call(409, "POST", "/notifications/billing", request, accountant);
        jdbc.update("""
                UPDATE KY_THU SET han_nop=?,trang_thai='DA_CHOT',chot_luc=CURRENT_TIMESTAMP WHERE id_ky_thu=?
                """, today.minusDays(1), cycle);
        String manager = seedAndLogin("reminder.manager." + runId, "QUAN_LY", null);
        String closedReminder = call(201, "POST", "/notifications/billing", request, manager);
        call(403, "GET", "/notifications?billingCycleId=" + cycle, null, manager);
        assertThat(closedReminder).contains("\"recipientCount\":2", "\"deliveryStatus\":\"SENT\"");
        String closedNotice = call(201, "POST", "/notifications/billing", """
                {"billingCycleId":%s,"targetStatus":"ALL","message":"Thông báo thử"}
                """.formatted(cycle), accountant);
        assertThat(closedNotice).contains("\"recipientCount\":3", "\"deliveryStatus\":\"SENT\"");
        String closedNoticeId = field(closedNotice, "batchId");
        assertThat(jdbc.queryForObject("""
                SELECT MIN(noi_dung_gui) FROM GUI_THONG_BAO WHERE id_thong_bao=? AND id_can_ho=?
                """, String.class, closedNoticeId, apartments.get(1)))
                .contains("Thông báo thử", "Căn hộ: " + code + "-1", "Tổng khoản phải nộp: 100 đ", "Còn phải nộp: 0 đ");
        assertThat(call(200, "GET", "/notifications/" + closedNoticeId, null, accountant))
                .contains("Thông báo thử").doesNotContain("Còn phải nộp:");
        String noticeToOverdueApartments = call(201, "POST", "/notifications/billing", """
                {"billingCycleId":%s,"type":"THONG_BAO_KY_THU","targetStatus":"OVERDUE_ONLY"}
                """.formatted(cycle), accountant);
        assertThat(noticeToOverdueApartments).contains("\"recipientCount\":2");
        assertThat(call(200, "GET", "/notifications/" + field(noticeToOverdueApartments, "batchId"), null, accountant))
                .contains("\"type\":\"THONG_BAO_KY_THU\"");
        assertThat(jdbc.queryForObject("SELECT SUM(so_tien) FROM KHOAN_PHAI_NOP WHERE id_ky_thu=?",
                java.math.BigDecimal.class, cycle)).isEqualByComparingTo("300");
        assertThat(jdbc.queryForObject("SELECT trang_thai FROM KY_THU WHERE id_ky_thu=?", String.class, cycle))
                .isEqualTo("DA_CHOT");
    }

    @Test
    void listsAndDownloadsReceiptsOnlyForAuthorizedApartments() throws Exception {
        String suffix = UUID.randomUUID().toString().substring(0, 8);
        String adminName = "receipt.admin." + suffix;
        String admin = seedAndLogin(adminName, "ADMIN", null);
        String residentName = "receipt.res." + suffix;
        String resident = seedAndLogin(residentName, "CU_DAN", null);
        long apartment = jdbc.queryForObject("SELECT MIN(id_can_ho) FROM CAN_HO", Long.class);
        String number = "PT-TEST-" + suffix;
        jdbc.update("""
                INSERT INTO THANH_TOAN(id_can_ho,id_nguoi_xac_nhan,nguon_giao_dich,ma_giao_dich_ngoai,
                                      so_tien_thuc_nhan,nhan_luc,xac_nhan_luc)
                SELECT ?,id_tai_khoan,'TEST',?,100,CURRENT_TIMESTAMP,CURRENT_TIMESTAMP
                FROM TAI_KHOAN WHERE ten_dang_nhap=?
                """, apartment, number, adminName);
        long payment = jdbc.queryForObject("SELECT id_thanh_toan FROM THANH_TOAN WHERE ma_giao_dich_ngoai=?",
                Long.class, number);
        jdbc.update("""
                INSERT INTO BIEN_NHAN(id_thanh_toan,so_bien_nhan,duong_dan_tep,phat_hanh_luc)
                VALUES (?,?,?,CURRENT_TIMESTAMP)
                """, payment, number, "/api/v1/receipts/" + number);
        LocalDate today = jdbc.queryForObject("SELECT CURRENT_DATE", LocalDate.class);
        jdbc.update("""
                INSERT INTO KY_THU(ma_ky,ten_ky,tu_ngay,den_ngay,han_nop,trang_thai)
                VALUES (?, 'Receipt test period', ?, ?, ?, 'DANG_LAP')
                """, number, today.minusDays(7), today.plusDays(1), today);
        long period = jdbc.queryForObject("SELECT id_ky_thu FROM KY_THU WHERE ma_ky=?", Long.class, number);
        String groupCode = jdbc.queryForObject(
                "SELECT nhom_khoan_thu FROM LOAI_KHOAN_THU WHERE ma_loai='PHI_QUAN_LY'", String.class);
        jdbc.update("INSERT INTO LOAI_KHOAN_THU(ma_loai,ten_loai,nhom_khoan_thu) VALUES (?,'Extra test fee',?)",
                number, groupCode);
        long fee = jdbc.queryForObject("SELECT id_loai_thu FROM LOAI_KHOAN_THU WHERE ma_loai=?", Long.class, number);
        jdbc.update("""
                INSERT INTO CAU_HINH_PHI(id_loai_thu,phien_ban,don_gia,cach_tinh,chu_ky,quy_tac_lam_tron,tu_ngay)
                VALUES (?,1,50,'DIEN_TICH','THANG','LAM_TRON_DONG',?)
                """, fee, today.minusDays(7));
        long configuration = jdbc.queryForObject("SELECT id_cau_hinh FROM CAU_HINH_PHI WHERE id_loai_thu=?", Long.class, fee);
        jdbc.update("INSERT INTO AP_DUNG_PHI(id_cau_hinh,id_can_ho,tu_ngay) VALUES (?,?,?)",
                configuration, apartment, today.minusDays(7));
        var applications = jdbc.queryForList("""
                SELECT a.id_ap_dung FROM AP_DUNG_PHI a JOIN CAU_HINH_PHI c ON c.id_cau_hinh=a.id_cau_hinh
                JOIN LOAI_KHOAN_THU f ON f.id_loai_thu=c.id_loai_thu
                WHERE a.id_can_ho=? AND f.ma_loai IN ('PHI_QUAN_LY',?) ORDER BY a.id_ap_dung
                """, Long.class, apartment, number);
        assertThat(applications).hasSize(2);
        for (long application : applications) {
            String group = jdbc.queryForObject("""
                    SELECT f.nhom_khoan_thu FROM AP_DUNG_PHI a JOIN CAU_HINH_PHI c ON c.id_cau_hinh=a.id_cau_hinh
                    JOIN LOAI_KHOAN_THU f ON f.id_loai_thu=c.id_loai_thu WHERE a.id_ap_dung=?
                    """, String.class, application);
            jdbc.update("""
                    INSERT INTO KHOAN_PHAI_NOP(id_ap_dung,id_ky_thu,so_luong_chot,don_gia_chot,so_tien,
                                              nhom_thu_chot,can_cu_tinh_chot)
                    VALUES (?,?,1,50,50,?,JSON_OBJECT())
                    """, application, period, group);
            long payable = jdbc.queryForObject("SELECT id_khoan_nop FROM KHOAN_PHAI_NOP WHERE id_ap_dung=? AND id_ky_thu=?",
                    Long.class, application, period);
            jdbc.update("INSERT INTO PHAN_BO_THANH_TOAN VALUES (?,?,50)", payment, payable);
        }
        String secondNumber = number + "-SECOND";
        jdbc.update("""
                INSERT INTO THANH_TOAN(id_can_ho,id_nguoi_xac_nhan,nguon_giao_dich,ma_giao_dich_ngoai,
                                      so_tien_thuc_nhan,nhan_luc,xac_nhan_luc)
                SELECT ?,id_tai_khoan,'TEST',?,25,CURRENT_TIMESTAMP,CURRENT_TIMESTAMP
                FROM TAI_KHOAN WHERE ten_dang_nhap=?
                """, apartment, secondNumber, adminName);
        long secondPayment = jdbc.queryForObject("SELECT id_thanh_toan FROM THANH_TOAN WHERE ma_giao_dich_ngoai=?",
                Long.class, secondNumber);
        jdbc.update("""
                INSERT INTO BIEN_NHAN(id_thanh_toan,so_bien_nhan,duong_dan_tep,phat_hanh_luc)
                VALUES (?,?,?,CURRENT_TIMESTAMP)
                """, secondPayment, secondNumber, "/api/v1/receipts/" + secondNumber);
        String path = "/receipts/" + number;
        call(403, "GET", path + "/download", null, resident);
        assertThat(call(200, "GET", "/receipts", null, resident)).doesNotContain(number);
        assertThat(call(200, "GET", "/receipts?apartmentId=" + apartment, null, admin)).contains(number);
        jdbc.update("""
                INSERT INTO QUYEN_CAN_HO(id_tai_khoan,id_can_ho,cap_luc)
                SELECT id_tai_khoan,?,CURRENT_TIMESTAMP FROM TAI_KHOAN WHERE ten_dang_nhap=?
                """, apartment, residentName);
        assertThat(call(200, "GET", path + "/details", null, resident)).contains(number, "\"receivedAmount\":100");
        assertThat(call(200, "GET", "/receipts?periodId=" + period, null, resident))
                .contains(number, "\"totalItems\":1", "\"totalReceivedAmount\":100",
                        "\"receiptId\":\"", "\"paymentId\":\"" + payment + "\"",
                        "\"apartmentId\":\"" + apartment + "\"", "\"buildingId\":\"",
                        "\"confirmedById\":\"", "\"periodId\":\"" + period + "\"",
                        "\"paymentItemId\":\"", "Extra test fee")
                .doesNotContain(secondNumber);
        String search = "/receipts?keyword=" + number.toLowerCase(java.util.Locale.ROOT) + "&size=1";
        assertThat(call(200, "GET", search, null, resident))
                .contains(secondNumber, "\"totalItems\":2", "\"totalReceivedAmount\":125");
        assertThat(call(200, "GET", search + "&page=2", null, resident))
                .contains(number, "\"totalItems\":2", "\"totalReceivedAmount\":125").doesNotContain(secondNumber);
        assertThat(call(200, "GET", "/receipts?keyword=no-such-receipt", null, resident))
                .contains("\"items\":[]", "\"totalReceivedAmount\":0");
        assertThat(call(200, "GET", "/receipts?periodId=99999999", null, resident)).doesNotContain(number);
        var request = HttpRequest.newBuilder(URI.create("http://localhost:" + port + "/api/v1" + path + "/download"))
                .header("Authorization", "Bearer " + resident).build();
        var response = client.send(request, HttpResponse.BodyHandlers.ofByteArray());
        assertThat(response.statusCode()).isEqualTo(200);
        assertThat(response.headers().firstValue("Content-Type")).contains("application/pdf");
        assertThat(response.headers().firstValue("Content-Disposition").orElseThrow()).contains("attachment", ".pdf");
        try (var pdf = org.apache.pdfbox.Loader.loadPDF(response.body())) {
            assertThat(new org.apache.pdfbox.text.PDFTextStripper().getText(pdf))
                    .contains("BlueMoon", number, "100.00 VND", "Biên nhận thanh toán", "50.00 VND");
        }
    }

    @Test
    void showsHouseholdHeadAtReceiptIssueDate() throws Exception {
        String suffix = UUID.randomUUID().toString().substring(0, 8);
        String adminName = "receipt.household." + suffix;
        String admin = seedAndLogin(adminName, "ADMIN", null);
        String apartmentCode = "RC-" + suffix;
        jdbc.update("""
                INSERT INTO CAN_HO(id_toa,ma_can_ho,dien_tich,trang_thai,so_tang)
                SELECT MIN(id_toa),?,75,'VACANT',1 FROM TOA_NHA
                """, apartmentCode);
        long apartment = jdbc.queryForObject("SELECT id_can_ho FROM CAN_HO WHERE ma_can_ho=?", Long.class, apartmentCode);
        LocalDate today = jdbc.queryForObject("SELECT CURRENT_DATE", LocalDate.class);
        jdbc.update("INSERT INTO HO_GIA_DINH(id_can_ho,ma_ho,tu_ngay) VALUES (?,?,?)",
                apartment, apartmentCode, today.minusDays(10));
        long household = jdbc.queryForObject("SELECT id_ho FROM HO_GIA_DINH WHERE ma_ho=?", Long.class, apartmentCode);
        String formerHead = "Nguyễn Minh An";
        String currentHead = "Trần Thu Hà";
        jdbc.update("INSERT INTO CA_NHAN(ho_ten,so_dinh_danh) VALUES (?,?),(?,?)",
                formerHead, "RC-A-" + suffix, currentHead, "RC-B-" + suffix);
        long formerHeadId = jdbc.queryForObject("SELECT id_ca_nhan FROM CA_NHAN WHERE so_dinh_danh=?",
                Long.class, "RC-A-" + suffix);
        long currentHeadId = jdbc.queryForObject("SELECT id_ca_nhan FROM CA_NHAN WHERE so_dinh_danh=?",
                Long.class, "RC-B-" + suffix);
        jdbc.update("""
                INSERT INTO THANH_VIEN_HO(id_ho,id_ca_nhan,quan_he_voi_chu_ho,la_chu_ho,tu_ngay,den_ngay)
                VALUES (?,?,'CHU_HO',TRUE,?,?)
                """, household, formerHeadId, today.minusDays(10), today);
        jdbc.update("""
                INSERT INTO THANH_VIEN_HO(id_ho,id_ca_nhan,quan_he_voi_chu_ho,la_chu_ho,tu_ngay)
                VALUES (?,?,'CHU_HO',TRUE,?)
                """, household, currentHeadId, today);
        String number = "PT-" + suffix;
        var issuedAt = today.minusDays(1).atTime(12, 0);
        jdbc.update("""
                INSERT INTO THANH_TOAN(id_can_ho,id_nguoi_xac_nhan,nguon_giao_dich,ma_giao_dich_ngoai,
                                      so_tien_thuc_nhan,nhan_luc,xac_nhan_luc)
                SELECT ?,id_tai_khoan,'TEST',?,100,?,? FROM TAI_KHOAN WHERE ten_dang_nhap=?
                """, apartment, number, issuedAt, issuedAt, adminName);
        jdbc.update("""
                INSERT INTO BIEN_NHAN(id_thanh_toan,so_bien_nhan,duong_dan_tep,phat_hanh_luc)
                SELECT id_thanh_toan,?,?,? FROM THANH_TOAN WHERE ma_giao_dich_ngoai=?
                """, number, "/api/v1/receipts/" + number, issuedAt, number);
        String path = "/receipts/" + number;
        assertThat(call(200, "GET", path + "/details", null, admin))
                .contains("\"householdHeadName\":\"" + formerHead + "\"").doesNotContain(currentHead);
        assertThat(call(200, "GET", "/receipts?keyword=" + number, null, admin))
                .contains("\"householdHeadName\":\"" + formerHead + "\"").doesNotContain(currentHead);
        var request = HttpRequest.newBuilder(URI.create("http://localhost:" + port + "/api/v1" + path + "/download"))
                .header("Authorization", "Bearer " + admin).build();
        var response = client.send(request, HttpResponse.BodyHandlers.ofByteArray());
        assertThat(response.statusCode()).isEqualTo(200);
        try (var pdf = org.apache.pdfbox.Loader.loadPDF(response.body())) {
            assertThat(new org.apache.pdfbox.text.PDFTextStripper().getText(pdf))
                    .contains("Chủ hộ: " + formerHead).doesNotContain(currentHead);
        }
    }

    private String seedAndLogin(String username, String role, String personId) throws Exception {
        jdbc.update("""
                INSERT INTO TAI_KHOAN(ten_dang_nhap,mat_khau_bam,trang_thai,id_ca_nhan,tao_luc)
                VALUES (?,?,'HOAT_DONG',?,CURRENT_TIMESTAMP)
                """, username, passwords.encode("Testing123"), personId);
        jdbc.update("""
                INSERT INTO TAI_KHOAN_VAI_TRO(id_tai_khoan,id_vai_tro)
                SELECT t.id_tai_khoan,v.id_vai_tro FROM TAI_KHOAN t CROSS JOIN VAI_TRO v
                WHERE t.ten_dang_nhap=? AND v.ma_vai_tro=?
                """, username, role);
        return field(call(200, "POST", "/auth/login",
                "{\"username\":\"" + username + "\",\"password\":\"Testing123\"}", null), "accessToken");
    }

    private static String field(String body, String name) {
        var matcher = Pattern.compile("\"" + name + "\":\"([^\"]+)\"").matcher(body);
        assertThat(matcher.find()).as(body).isTrue();
        return matcher.group(1);
    }

    private String call(int expected, String method, String path, String body, String token) throws Exception {
        var request = HttpRequest.newBuilder(URI.create("http://localhost:" + port + "/api/v1" + path));
        if (token != null) request.header("Authorization", "Bearer " + token);
        if (body != null) request.header("Content-Type", "application/json");
        var response = client.send(request.method(method, body == null ? HttpRequest.BodyPublishers.noBody()
                : HttpRequest.BodyPublishers.ofString(body)).build(), HttpResponse.BodyHandlers.ofString());
        assertThat(response.statusCode()).as("%s %s %s", method, path, response.body()).isEqualTo(expected);
        return response.body();
    }
}

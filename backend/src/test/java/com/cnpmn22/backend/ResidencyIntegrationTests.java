package com.cnpmn22.backend;

import static org.assertj.core.api.Assertions.assertThat;

import com.cnpmn22.backend.repository.ResidencyRepository;

import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.time.LocalDate;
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

package com.cnpmn22.backend;

import java.net.URI;
import java.net.http.*;
import java.time.Instant;
import java.time.LocalDate;
import java.util.regex.Pattern;
import java.util.concurrent.CompletableFuture;
import java.sql.Timestamp;
import org.junit.jupiter.api.*;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.context.TestConfiguration;
import org.springframework.boot.test.web.server.LocalServerPort;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Import;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.oauth2.jose.jws.MacAlgorithm;
import org.springframework.security.oauth2.jwt.*;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.context.jdbc.Sql;
import org.springframework.web.bind.annotation.*;
import static org.assertj.core.api.Assertions.assertThat;

@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT, properties = {
        "spring.flyway.enabled=false",
        "spring.datasource.url=jdbc:h2:mem:s00auth;MODE=MySQL;DB_CLOSE_DELAY=-1",
        "spring.datasource.username=sa",
        "spring.datasource.password=",
        "spring.datasource.driver-class-name=org.h2.Driver"
})
@ActiveProfiles("test")
@Sql("/auth-schema.sql")
@Import(AuthIntegrationTests.ProtectedRoutes.class)
class AuthIntegrationTests {
    @LocalServerPort int port;
    @Autowired JdbcTemplate jdbc;
    @Autowired PasswordEncoder passwords;
    @Autowired JwtEncoder encoder;
    @Autowired JwtDecoder decoder;
    private final HttpClient client = HttpClient.newHttpClient();

    @TestConfiguration(proxyBeanMethods = false)
    static class ProtectedRoutes {
        @Bean FinanceProbe financeProbe() { return new FinanceProbe(); }
    }

    @RestController
    static class FinanceProbe {
        @GetMapping("/test/finance")
        @PreAuthorize("hasRole('ACCOUNTANT')")
        public String finance() { return "allowed"; }
    }

    @BeforeEach
    void accounts() {
        jdbc.update("DELETE FROM NHAT_KY_HE_THONG");
        jdbc.update("DELETE FROM CAU_HINH_PHI_BAC_THANG");
        jdbc.update("DELETE FROM CAU_HINH_PHI");
        jdbc.update("DELETE FROM LOAI_KHOAN_THU");
        jdbc.update("DELETE FROM KHOAN_PHAI_NOP");
        jdbc.update("DELETE FROM AP_DUNG_PHI");
        jdbc.update("DELETE FROM CAU_HINH_PHI_BAC_THANG");
        jdbc.update("DELETE FROM CAU_HINH_PHI");
        jdbc.update("DELETE FROM LOAI_KHOAN_THU");
        jdbc.update("DELETE FROM KY_THU");
        jdbc.update("DELETE FROM TOKEN_LAM_MOI");
        jdbc.update("DELETE FROM PHIEN_DANG_NHAP");
        jdbc.update("DELETE FROM TAI_KHOAN_VAI_TRO");
        jdbc.update("DELETE FROM TAI_KHOAN");
        jdbc.update("DELETE FROM VAI_TRO");
        jdbc.update("DELETE FROM QUYEN_CAN_HO");
        jdbc.update("DELETE FROM CAN_HO");
        jdbc.update("DELETE FROM TOA_NHA");
        jdbc.update("DELETE FROM CA_NHAN");
        jdbc.update("INSERT INTO VAI_TRO VALUES (1,'CU_DAN','Cu dan'), (2,'KE_TOAN','Ke toan'), (3,'ADMIN','Admin'), (4,'QUAN_LY','Manager')");
        jdbc.update("INSERT INTO TAI_KHOAN(id_tai_khoan,ten_dang_nhap,mat_khau_bam,trang_thai,tao_luc) "
                + "VALUES (1,'resident',?,'HOAT_DONG',CURRENT_TIMESTAMP)", passwords.encode("correct-password"));
        jdbc.update("INSERT INTO TAI_KHOAN_VAI_TRO VALUES (1,1)");
    }

    private HttpResponse<String> request(String method, String path, String body, String token) throws Exception {
        var builder = HttpRequest.newBuilder(URI.create("http://localhost:" + port + path));
        if (token != null) builder.header("Authorization", "Bearer " + token);
        if (body != null) builder.header("Content-Type", "application/json");
        return client.send(builder.method(method, body == null ? HttpRequest.BodyPublishers.noBody()
                : HttpRequest.BodyPublishers.ofString(body)).build(), HttpResponse.BodyHandlers.ofString());
    }

    private HttpResponse<String> login(String username, String password) throws Exception {
        return request("POST", "/api/v1/auth/login",
                "{\"username\":\"" + username + "\",\"password\":\"" + password + "\"}", null);
    }

    private String token() throws Exception {
        var response = login("resident", "correct-password");
        assertThat(response.statusCode()).isEqualTo(200);
        var matcher = Pattern.compile("\"accessToken\":\"([^\"]+)\"").matcher(response.body());
        assertThat(matcher.find()).isTrue();
        return matcher.group(1);
    }

    @Test void onlyAdminCanCreateStaffAccountWithoutPerson() throws Exception {
        String body = accountRequest("new_manager", "MANAGER", null, "[]");
        assertThat(request("POST", "/api/v1/users", body, null).statusCode()).isEqualTo(401);
        assertThat(request("POST", "/api/v1/users", body, token()).statusCode()).isEqualTo(403);

        String admin = adminToken();
        var created = request("POST", "/api/v1/users", body, admin);
        assertThat(created.statusCode()).isEqualTo(201);
        assertThat(created.body()).contains("MANAGER", "ACTIVE").doesNotContain("InitPass123");
        assertThat(login("new_manager", "InitPass123").statusCode()).isEqualTo(200);
        assertThat(request("POST", "/api/v1/users", body, admin).statusCode()).isEqualTo(409);
        assertThat(request("POST", "/api/v1/users", body.replace("InitPass123", "Weakpass"), admin)
                .statusCode()).isEqualTo(400);
        assertThat(jdbc.queryForObject("SELECT COUNT(*) FROM CA_NHAN", Integer.class)).isZero();

        var generated = request("POST", "/api/v1/users",
                "{\"username\":\"temporary\",\"role\":\"ACCOUNTANT\",\"apartmentIds\":[]}", admin);
        assertThat(generated.statusCode()).isEqualTo(201);
        assertThat(generated.headers().firstValue("Cache-Control")).contains("no-store");
        assertThat(login("temporary", field(generated, "temporaryPassword")).statusCode()).isEqualTo(200);
    }

    @Test void residentCreationLinksExistingPersonAndGrantsApartmentAccess() throws Exception {
        String admin = adminToken();
        String body = accountRequest("new_resident", "RESIDENT", "42", "[\"5\"]");
        assertThat(request("POST", "/api/v1/users",
                accountRequest("new_resident", "RESIDENT", null, "[]"), admin).statusCode()).isEqualTo(400);
        assertThat(request("POST", "/api/v1/users", body, admin).statusCode()).isEqualTo(400);

        jdbc.update("INSERT INTO CA_NHAN (id_ca_nhan, ho_ten, email) VALUES (42, 'Resident', 'original@example.com')");
        assertThat(request("GET", "/api/v1/persons", null, admin).body())
                .contains("\"id\":\"42\"", "Resident").doesNotContain("original@example.com");
        assertThat(request("POST", "/api/v1/users", body, admin).statusCode()).isEqualTo(400);
        jdbc.update("INSERT INTO CAN_HO (id_can_ho, ma_can_ho) VALUES (5, 'A-105')");
        var created = request("POST", "/api/v1/users", body, admin);
        assertThat(created.statusCode()).isEqualTo(201);
        assertThat(request("POST", "/api/v1/users", body.replace("new_resident", "second_resident"), admin)
                .statusCode()).isEqualTo(409);
        assertThat(jdbc.queryForObject("SELECT email FROM CA_NHAN WHERE id_ca_nhan = 42", String.class))
                .isEqualTo("original@example.com");
        assertThat(request("GET", "/api/v1/users", null, admin).body())
                .contains("\"personId\":\"42\"", "\"apartmentIds\":[\"5\"]");
        String resident = field(login("new_resident", "InitPass123"), "accessToken");
        assertThat(request("GET", "/api/v1/persons", null, resident).statusCode()).isEqualTo(403);
        assertThat(request("GET", "/api/v1/users/me", null, resident).body()).contains("A-105");
    }

    @Test void changingOwnPasswordRequiresCurrentPasswordAndRevokesExistingSessions() throws Exception {
        var first = login("resident", "correct-password");
        String access = field(first, "accessToken");
        String otherAccess = token();
        String path = "/api/v1/users/change-password";
        assertThat(request("PUT", path, passwordRequest("wrong", "NewPassword123", "NewPassword123"), access)
                .statusCode()).isEqualTo(401);
        assertThat(request("PUT", path, passwordRequest("correct-password", "NewPassword123", "Mismatch123"), access)
                .statusCode()).isEqualTo(400);
        assertThat(request("PUT", path, passwordRequest("correct-password", "weakpass", "weakpass"), access)
                .statusCode()).isEqualTo(400);
        var changed = request("PUT", path,
                passwordRequest("correct-password", "NewPassword123", "NewPassword123"), access);
        assertThat(changed.statusCode()).isEqualTo(200);
        assertThat(changed.body()).contains("passwordChangedAt");
        assertThat(request("GET", "/api/v1/users/me", null, otherAccess).statusCode()).isEqualTo(401);
        assertThat(refresh(field(first, "refreshToken")).statusCode()).isEqualTo(401);
        assertThat(login("resident", "correct-password").statusCode()).isEqualTo(401);
        assertThat(login("resident", "NewPassword123").statusCode()).isEqualTo(200);
    }

    @Test void adminDirectoryAndUpdatesAreProtectedAndPersistApartmentAccess() throws Exception {
        String admin = adminAndSecondAccount();
        String path = "/api/v1/users/2";
        String update = """
                {"personId":"42","role":"RESIDENT","apartmentIds":["5"]}
                """;
        String manager = field(login("other", "OtherPass123"), "accessToken");
        assertThat(request("GET", "/api/v1/users", null, manager).statusCode()).isEqualTo(403);
        assertThat(request("PUT", path, update, manager).statusCode()).isEqualTo(403);
        assertThat(request("PATCH", path + "/status", "{\"active\":false}", manager).statusCode()).isEqualTo(403);
        assertThat(request("POST", path + "/reset-password", null, manager).statusCode()).isEqualTo(403);
        assertThat(request("GET", "/api/v1/users?page=1&size=1", null, admin).body())
                .contains("\"total\":2", "resident").doesNotContain("\"username\":\"other\"");
        assertThat(request("GET", "/api/v1/users?size=101", null, admin).statusCode()).isEqualTo(400);
        assertThat(request("GET", "/api/v1/users?status=INVALID", null, admin).statusCode()).isEqualTo(400);
        assertThat(request("GET", "/api/v1/users?status=", null, admin).statusCode()).isEqualTo(400);

        jdbc.update("UPDATE TAI_KHOAN SET trang_thai='BI_KHOA' WHERE id_tai_khoan=2");
        assertThat(request("GET", "/api/v1/users?status=ACTIVE", null, admin).body())
                .contains("\"total\":1", "\"username\":\"resident\"").doesNotContain("\"username\":\"other\"");
        assertThat(request("GET", "/api/v1/users?status=active", null, admin).body())
                .contains("\"total\":1", "\"username\":\"resident\"").doesNotContain("\"username\":\"other\"");
        assertThat(request("GET", "/api/v1/users?status=INACTIVE", null, admin).body())
                .contains("\"total\":1", "\"username\":\"other\"").doesNotContain("\"username\":\"resident\"");
        assertThat(request("GET", "/api/v1/users?status=inactive", null, admin).body())
                .contains("\"total\":1", "\"username\":\"other\"").doesNotContain("\"username\":\"resident\"");
        assertThat(request("GET", "/api/v1/users", null, admin).body())
                .contains("\"total\":2", "\"username\":\"resident\"", "\"username\":\"other\"");
        jdbc.update("UPDATE TAI_KHOAN SET trang_thai='HOAT_DONG' WHERE id_tai_khoan=2");

        jdbc.update("INSERT INTO CA_NHAN (id_ca_nhan, ho_ten) VALUES (42, 'Linked Person')");
        jdbc.update("INSERT INTO CAN_HO (id_can_ho, ma_can_ho) VALUES (5, 'A-105')");
        var changed = request("PUT", path, update, admin);
        assertThat(changed.statusCode()).isEqualTo(200);
        assertThat(changed.body()).contains("Linked Person", "\"role\":\"RESIDENT\"", "\"apartmentIds\":[\"5\"]");
        assertThat(request("GET", "/api/v1/users/me", null, manager).statusCode()).isEqualTo(401);

        String newAccess = field(login("other", "OtherPass123"), "accessToken");
        assertThat(request("GET", "/api/v1/users/me", null, newAccess).body()).contains("A-105", "RESIDENT");
        assertThat(request("PUT", path, update.replace("\"5\"", "\"999\""), admin).statusCode()).isEqualTo(400);
        assertThat(request("PUT", path, """
                {"personId":null,"role":"MANAGER","apartmentIds":[]}
                """, admin).body()).contains("\"role\":\"MANAGER\"", "\"apartmentIds\":[]");
        assertThat(jdbc.queryForObject("SELECT COUNT(*) FROM QUYEN_CAN_HO WHERE thu_hoi_luc IS NOT NULL", Integer.class))
                .isEqualTo(1);
    }

    @Test void adminCanLockUnlockAndResetWithoutRestoringRevokedSessions() throws Exception {
        String admin = adminAndSecondAccount();
        String path = "/api/v1/users/2";
        var before = login("other", "OtherPass123");
        String access = field(before, "accessToken");
        assertThat(request("PATCH", "/api/v1/users/1/status", "{\"active\":false}", admin).statusCode()).isEqualTo(409);
        assertThat(request("PUT", "/api/v1/users/1",
                "{\"personId\":null,\"role\":\"MANAGER\",\"apartmentIds\":[]}", admin).statusCode()).isEqualTo(409);
        assertThat(request("PATCH", path + "/status", "{\"active\":false}", admin).statusCode()).isEqualTo(200);
        assertThat(login("other", "OtherPass123").statusCode()).isEqualTo(401);
        assertThat(request("PATCH", path + "/status", "{\"active\":true}", admin).statusCode()).isEqualTo(200);
        assertThat(request("GET", "/api/v1/users/me", null, access).statusCode()).isEqualTo(401);
        var unlocked = login("other", "OtherPass123");

        var reset = request("POST", path + "/reset-password", null, admin);
        assertThat(reset.statusCode()).isEqualTo(200);
        assertThat(reset.headers().firstValue("Cache-Control")).contains("no-store");
        assertThat(refresh(field(unlocked, "refreshToken")).statusCode()).isEqualTo(401);
        assertThat(login("other", "OtherPass123").statusCode()).isEqualTo(401);
        assertThat(login("other", field(reset, "temporaryPassword")).statusCode()).isEqualTo(200);
        assertThat(request("POST", "/api/v1/users/999/reset-password", null, admin).statusCode()).isEqualTo(404);
    }

    @Test void archivedPersonsCannotBeAssignedOrReactivated() throws Exception {
        String admin = adminAndSecondAccount();
        jdbc.update("""
                INSERT INTO CA_NHAN(id_ca_nhan,ho_ten,xoa_luc)
                VALUES (41,'Current Person',NULL),(42,'Archived Person',CURRENT_TIMESTAMP)
                """);
        assertThat(request("GET", "/api/v1/persons", null, admin).body())
                .contains("Current Person").doesNotContain("Archived Person");
        assertThat(request("POST", "/api/v1/users",
                accountRequest("new-resident", "RESIDENT", "42", "[]"), admin).statusCode()).isEqualTo(400);
        assertThat(request("PUT", "/api/v1/users/2", """
                {"personId":"42","role":"RESIDENT","apartmentIds":[]}
                """, admin).statusCode()).isEqualTo(400);
        jdbc.update("UPDATE TAI_KHOAN SET id_ca_nhan=42,trang_thai='BI_KHOA' WHERE id_tai_khoan=2");
        assertThat(request("PATCH", "/api/v1/users/2/status", "{\"active\":true}", admin).statusCode())
                .isEqualTo(409);
        assertThat(login("other", "OtherPass123").statusCode()).isEqualTo(401);
    }

    private String adminAndSecondAccount() throws Exception {
        String admin = adminToken();
        jdbc.update("""
                INSERT INTO TAI_KHOAN (id_tai_khoan, ten_dang_nhap, mat_khau_bam, trang_thai, tao_luc)
                VALUES (2,'other',?,'HOAT_DONG',CURRENT_TIMESTAMP)
                """, passwords.encode("OtherPass123"));
        jdbc.update("INSERT INTO TAI_KHOAN_VAI_TRO VALUES (2,4)");
        return admin;
    }

    private String adminToken() throws Exception {
        jdbc.update("INSERT INTO TAI_KHOAN_VAI_TRO VALUES (1,3)");
        return token();
    }

    private String accountantToken() throws Exception {
        jdbc.update("INSERT INTO TAI_KHOAN "
                        + "(id_tai_khoan, ten_dang_nhap, mat_khau_bam, trang_thai, tao_luc) "
                        + "VALUES (99999, 'accountant', ?, 'HOAT_DONG', CURRENT_TIMESTAMP)",
                passwords.encode("correct-password"));
        jdbc.update("INSERT INTO TAI_KHOAN_VAI_TRO VALUES (99999,2)");
        var response = login("accountant", "correct-password");
        assertThat(response.statusCode()).isEqualTo(200);
        var matcher = Pattern.compile("\"accessToken\":\"([^\"]+)\"").matcher(response.body());
        assertThat(matcher.find()).isTrue();
        return matcher.group(1);
    }

    private String managerToken() throws Exception {
        jdbc.update("INSERT INTO TAI_KHOAN "
                        + "(id_tai_khoan, ten_dang_nhap, mat_khau_bam, trang_thai, tao_luc) "
                        + "VALUES (99998, 'manager', ?, 'HOAT_DONG', CURRENT_TIMESTAMP)",
                passwords.encode("correct-password"));
        jdbc.update("INSERT INTO TAI_KHOAN_VAI_TRO VALUES (99998,4)");
        var response = login("manager", "correct-password");
        assertThat(response.statusCode()).isEqualTo(200);
        var matcher = Pattern.compile("\"accessToken\":\"([^\"]+)\"").matcher(response.body());
        assertThat(matcher.find()).isTrue();
        return matcher.group(1);
    }

    private static String accountRequest(String username, String role, String personId, String apartmentIds) {
        return """
                {"username":"%s","password":"InitPass123","role":"%s","personId":%s,"apartmentIds":%s}
                """.formatted(username, role, personId == null ? "null" : "\"" + personId + "\"", apartmentIds);
    }

    private static String passwordRequest(String oldPassword, String newPassword, String confirmation) {
        return """
                {"oldPassword":"%s","newPassword":"%s","confirmPassword":"%s"}
                """.formatted(oldPassword, newPassword, confirmation);
    }

    @Test void loginAndMe() throws Exception {
        var response = request("GET", "/api/v1/users/me", null, token());
        assertThat(response.statusCode()).isEqualTo(200);
        assertThat(response.body()).contains("resident", "RESIDENT").doesNotContain("mat_khau", "passwordHash");
    }

    @Test void feeManagementEndpointsAreForAccountants() throws Exception {
        String periodRequest = """
                {"code":"SECURITY-TEST","name":"Security test period",
                 "startDate":"2050-01-01","endDate":"2050-02-01","dueDate":"2050-01-15"}
                """;
        String resident = token();
        assertThat(request("POST", "/api/v1/fee-periods", periodRequest, resident).statusCode()).isEqualTo(403);
        assertThat(request("POST", "/api/v1/fee-periods/1/area-fees", null, resident).statusCode()).isEqualTo(403);
        assertThat(request("POST", "/api/v1/fee-periods/1/area-fees/preview", null, resident)
                .statusCode()).isEqualTo(403);
        assertThat(request("POST", "/api/v1/fee-categories",
                "{\"code\":\"TEST\",\"name\":\"Test\",\"group\":\"QUAN_LY\"}", resident)
                .statusCode()).isEqualTo(403);
        assertThat(request("POST", "/api/v1/fee-configurations/1/applications",
                "{\"apartmentIds\":[1],\"validFrom\":\"2050-01-01\"}", resident)
                .statusCode()).isEqualTo(403);

        String manager = managerToken();
        assertThat(request("GET", "/api/v1/fee-periods", null, manager).statusCode()).isEqualTo(200);
        assertThat(request("GET", "/api/v1/fee-categories", null, manager).statusCode()).isEqualTo(200);
        assertThat(request("POST", "/api/v1/fee-periods", periodRequest, manager).statusCode()).isEqualTo(403);

        String accountant = accountantToken();
        var created = request("POST", "/api/v1/fee-periods", periodRequest, accountant);
        assertThat(created.statusCode()).isEqualTo(201);
        var matcher = Pattern.compile("\"id\":\"(\\d+)\"").matcher(created.body());
        assertThat(matcher.find()).isTrue();
        String periodId = matcher.group(1);
        assertThat(request("POST", "/api/v1/fee-periods/" + periodId + "/area-fees/preview", null, token())
                .statusCode()).isEqualTo(403);
        assertThat(request("POST", "/api/v1/fee-periods/" + periodId + "/area-fees/preview", null, accountant)
                .statusCode()).isEqualTo(200);
        assertThat(request("POST", "/api/v1/fee-periods/" + periodId + "/area-fees", null, accountant)
                .statusCode()).isEqualTo(200);
        assertThat(request("GET", "/api/v1/me/payables", null, accountant).statusCode()).isEqualTo(403);
    }

    @Test void residentsSeeOnlyActiveVoluntaryCategoriesAndConfigurations() throws Exception {
        LocalDate yesterday = LocalDate.now().minusDays(1);
        LocalDate tomorrow = LocalDate.now().plusDays(1);
        jdbc.update("INSERT INTO LOAI_KHOAN_THU (id_loai_thu, ma_loai, ten_loai, nhom_khoan_thu) VALUES "
                + "(1, 'QUY', 'Quỹ tự nguyện', 'TU_NGUYEN'), (2, 'WIFI', 'Phí Wi-Fi', 'DINH_KY')");
        jdbc.update("INSERT INTO CAU_HINH_PHI "
                + "(id_cau_hinh, id_loai_thu, phien_ban, don_gia, cach_tinh, chu_ky, quy_tac_lam_tron, tu_ngay, den_ngay) "
                + "VALUES (10, 1, 1, 0, 'SO_TIEN_TU_NGUYEN', 'THANG', 'LAM_TRON_DONG', ?, NULL), "
                + "(11, 1, 2, 300000, 'SO_TIEN_CO_DINH', 'THANG', 'LAM_TRON_DONG', ?, NULL), "
                + "(20, 2, 1, 300000, 'DIEN_TICH', 'THANG', 'LAM_TRON_DONG', ?, NULL)",
                yesterday, tomorrow, yesterday);

        String resident = token();
        var categories = request("GET", "/api/v1/fee-categories", null, resident);
        assertThat(categories.statusCode()).isEqualTo(200);
        assertThat(categories.body()).contains("Quỹ tự nguyện").doesNotContain("Phí Wi-Fi");

        var configs = request("GET", "/api/v1/fee-categories/1/configurations", null, resident);
        assertThat(configs.statusCode()).isEqualTo(200);
        assertThat(configs.body()).contains("SO_TIEN_TU_NGUYEN", "id\":\"10\"")
                .doesNotContain("SO_TIEN_CO_DINH");
        assertThat(request("GET", "/api/v1/fee-categories/2/configurations", null, resident).statusCode())
                .isEqualTo(404);

        String manager = managerToken();
        assertThat(request("GET", "/api/v1/fee-categories", null, manager).body())
                .contains("Quỹ tự nguyện", "Phí Wi-Fi");
        assertThat(request("GET", "/api/v1/fee-categories/2/configurations", null, manager).statusCode())
                .isEqualTo(200);
    }

    @Test void accountantCanRecordVoluntaryRegistrationAndIsAudited() throws Exception {
        LocalDate periodStart = LocalDate.now().withDayOfMonth(1);
        LocalDate periodEnd = periodStart.plusMonths(1);
        LocalDate dueDate = LocalDate.now().plusDays(5);
        jdbc.update("INSERT INTO CAN_HO (id_can_ho, ma_can_ho, dien_tich) VALUES (5, 'A-105', 75.000)");
        jdbc.update("INSERT INTO LOAI_KHOAN_THU (id_loai_thu, ma_loai, ten_loai, nhom_khoan_thu) "
                + "VALUES (1, 'QUY', 'Quỹ tự nguyện', 'TU_NGUYEN')");
        jdbc.update("INSERT INTO CAU_HINH_PHI "
                + "(id_cau_hinh, id_loai_thu, phien_ban, don_gia, cach_tinh, chu_ky, quy_tac_lam_tron, tu_ngay) "
                + "VALUES (10, 1, 1, 0, 'SO_TIEN_TU_NGUYEN', 'THANG', 'LAM_TRON_DONG', ?)", periodStart);
        jdbc.update("INSERT INTO KY_THU (id_ky_thu, ma_ky, ten_ky, tu_ngay, den_ngay, han_nop, trang_thai) "
                + "VALUES (20, 'VOLUNTARY-TEST', 'Voluntary test', ?, ?, ?, 'DANG_MO')",
                periodStart, periodEnd, dueDate);

        String accountant = accountantToken();
        var response = request("POST", "/api/v1/fee-categories/1/registrations",
                """
                {"configurationId":10,"periodId":20,"apartmentId":5,"amount":25000}
                """, accountant);

        assertThat(response.statusCode()).isEqualTo(201);
        assertThat(response.body()).contains("25000", "\"apartmentId\":\"5\"");
        assertThat(jdbc.queryForObject("SELECT COUNT(*) FROM KHOAN_PHAI_NOP", Integer.class)).isEqualTo(1);
        assertThat(jdbc.queryForObject("SELECT COUNT(*) FROM NHAT_KY_HE_THONG "
                + "WHERE id_tai_khoan = 99999 AND hanh_dong = 'GHI_NHAN_TU_NGUYEN_HO'", Integer.class))
                .isEqualTo(1);
    }

    @Test void residentPayablesAreLimitedToCurrentlyAssignedApartmentsAndIncludeCalculationDetails()
            throws Exception {
        jdbc.update("INSERT INTO CAN_HO (id_can_ho, ma_can_ho, dien_tich) VALUES "
                + "(5, 'A-105', 75.000), (6, 'A-206', 65.000)");
        jdbc.update("INSERT INTO QUYEN_CAN_HO (id_tai_khoan, id_can_ho, cap_luc) "
                + "VALUES (1, 5, CURRENT_TIMESTAMP)");
        jdbc.update("INSERT INTO LOAI_KHOAN_THU (id_loai_thu, ma_loai, ten_loai, nhom_khoan_thu) VALUES "
                + "(1, 'AREA', 'Phí quản lý', 'QUAN_LY'), (2, 'PARK', 'Phí gửi xe', 'DICH_VU')");
        jdbc.update("INSERT INTO CAU_HINH_PHI "
                + "(id_cau_hinh, id_loai_thu, don_gia, cach_tinh, che_do_bac_thang, quy_tac_lam_tron, tu_ngay) VALUES "
                + "(1, 1, 1.00, 'DIEN_TICH', NULL, 'LAM_TRON_DONG', '2025-01-01'), "
                + "(2, 2, 25.00, 'DIEN_TICH_BAC_THANG', 'CHON_BAC', 'LAM_TRON_DONG', '2025-01-01')");
        jdbc.update("INSERT INTO AP_DUNG_PHI (id_ap_dung, id_cau_hinh, id_can_ho, tu_ngay) VALUES "
                + "(1, 1, 5, '2025-01-01'), (2, 2, 5, '2025-01-01'), (3, 1, 6, '2025-01-01')");
        jdbc.update("INSERT INTO KY_THU "
                + "(id_ky_thu, ma_ky, ten_ky, tu_ngay, den_ngay, han_nop, trang_thai) "
                + "VALUES (20, '2026-01', 'Tháng 01/2026', '2026-01-01', '2026-02-01', '2026-01-15', 'DA_CHOT')");
        String flatBasis = "{\"cach_tinh\":\"DIEN_TICH\",\"quy_tac_lam_tron\":\"LAM_TRON_DONG\",\"cac_bac_ap_dung\":[]}";
        String tieredBasis = "{\"cach_tinh\":\"DIEN_TICH_BAC_THANG\",\"che_do_bac_thang\":\"CHON_BAC\","
                + "\"quy_tac_lam_tron\":\"LAM_TRON_DONG\",\"cac_bac_ap_dung\":[{\"order\":1,"
                + "\"from\":0,\"to\":null,\"quantity\":75,\"unitPrice\":25,\"amount\":1875}]}";
        jdbc.update("INSERT INTO KHOAN_PHAI_NOP "
                        + "(id_khoan_nop, id_ap_dung, id_ky_thu, so_luong_chot, don_gia_chot, so_tien, "
                        + "nhom_thu_chot, can_cu_tinh_chot) VALUES "
                        + "(1, 1, 20, 75, 1, 75, 'QUAN_LY', ?), (2, 2, 20, 75, 25, 1875, 'DICH_VU', ?), "
                        + "(3, 3, 20, 65, 1, 65, 'QUAN_LY', ?)",
                flatBasis, tieredBasis, flatBasis);

        var response = request("GET", "/api/v1/me/payables?periodId=20", null, token());

        assertThat(response.statusCode()).isEqualTo(200);
        assertThat(response.body()).contains("\"totalAmount\":1950", "\"apartmentCode\":\"A-105\"",
                "\"dueDate\":\"2026-01-15\"", "\"feeCode\":\"AREA\"", "\"feeCode\":\"PARK\"",
                "\"cach_tinh\":\"DIEN_TICH_BAC_THANG\"", "\"quy_tac_lam_tron\":\"LAM_TRON_DONG\"")
                .doesNotContain("A-206");
    }

    @Test void detailedCollectionReportRequiresAccountingRoleAndCombinesFilters() throws Exception {
        LocalDate dueDate = LocalDate.now().plusDays(1);
        jdbc.update("INSERT INTO TOA_NHA (id_toa, ma_toa, ten_toa) VALUES (7, 'A', 'Tòa A')");
        jdbc.update("INSERT INTO CAN_HO (id_can_ho, id_toa, ma_can_ho, dien_tich) VALUES (5, 7, 'A101', 75.000)");
        jdbc.update("INSERT INTO LOAI_KHOAN_THU (id_loai_thu, ma_loai, ten_loai, nhom_khoan_thu) "
                + "VALUES (1, 'WATER', 'Water fee', 'DICH_VU')");
        jdbc.update("INSERT INTO CAU_HINH_PHI "
                + "(id_cau_hinh, id_loai_thu, don_gia, cach_tinh, quy_tac_lam_tron, tu_ngay) "
                + "VALUES (11, 1, 1000, 'DIEN_TICH', 'LAM_TRON_DONG', '2026-01-01')");
        jdbc.update("INSERT INTO AP_DUNG_PHI (id_ap_dung, id_cau_hinh, id_can_ho, tu_ngay) "
                + "VALUES (21, 11, 5, '2026-01-01')");
        jdbc.update("INSERT INTO KY_THU "
                + "(id_ky_thu, ma_ky, ten_ky, tu_ngay, den_ngay, han_nop, trang_thai) "
                + "VALUES (20, '2026-12', 'Tháng 12/2026', '2026-12-01', '2027-01-01', ?, 'DANG_THU')", dueDate);
        jdbc.update("INSERT INTO KHOAN_PHAI_NOP "
                + "(id_khoan_nop, id_ap_dung, id_ky_thu, so_luong_chot, don_gia_chot, so_tien, "
                + "nhom_thu_chot, can_cu_tinh_chot) VALUES (30, 21, 20, 1, 1000, 1000, 'DICH_VU', '{}')");
        jdbc.update("INSERT INTO PHAN_BO_THANH_TOAN VALUES (40, 30, 300)");

        assertThat(request("GET", "/api/v1/accounting/collection-reports/items", null, null).statusCode())
                .isEqualTo(401);
        assertThat(request("GET", "/api/v1/accounting/collection-reports/items", null, token()).statusCode())
                .isEqualTo(403);
        String accountant = accountantToken();
        var summary = request("GET", "/api/v1/accounting/collection-reports?periodId=20&buildingId=7",
                null, accountant);
        assertThat(summary.statusCode()).isEqualTo(200);
        assertThat(summary.body()).contains("\"receivableAmount\":1000", "\"collectedAmount\":300",
                "\"outstandingAmount\":700");
        var response = request("GET", "/api/v1/accounting/collection-reports/items"
                + "?periodId=20&buildingId=7&feeTypeId=1&apartmentId=5&keyword=A10&status=CON_NO_TRONG_HAN",
                null, accountant);

        assertThat(response.statusCode()).isEqualTo(200);
        assertThat(response.body()).contains("\"payableId\":\"30\"", "\"periodId\":\"20\"",
                "\"buildingId\":\"7\"", "\"apartmentCode\":\"A101\"", "\"feeTypeId\":\"1\"",
                "\"receivableAmount\":1000", "\"collectedAmount\":300", "\"outstandingAmount\":700",
                "\"dueDate\":\"" + dueDate + "\"", "\"status\":\"CON_NO_TRONG_HAN\"");
    }

    @Test void wrongPasswordAndUnknownUserHaveSameError() throws Exception {
        var wrong = login("resident", "wrong-password");
        var unknown = login("unknown", "wrong-password");
        assertThat(wrong.statusCode()).isEqualTo(401);
        assertThat(unknown.statusCode()).isEqualTo(401);
        assertThat(wrong.body()).isEqualTo(unknown.body()).contains("INVALID_CREDENTIALS");
    }

    @Test void fiveFailuresLockAccount() throws Exception {
        for (int i = 0; i < 5; i++) {
            assertThat(login("resident", "wrong-password").statusCode()).isEqualTo(401);
        }
        assertThat(jdbc.queryForObject("SELECT trang_thai FROM TAI_KHOAN WHERE id_tai_khoan=1", String.class))
                .isEqualTo("BI_KHOA");
        assertThat(login("resident", "correct-password").statusCode()).isEqualTo(401);
    }

    @Test void lockedAccountCannotLogin() throws Exception {
        jdbc.update("UPDATE TAI_KHOAN SET trang_thai='BI_KHOA' WHERE id_tai_khoan=1");
        assertThat(login("resident", "correct-password").statusCode()).isEqualTo(401);
    }

    @Test void accountWithoutRoleCannotLogin() throws Exception {
        jdbc.update("DELETE FROM TAI_KHOAN_VAI_TRO");
        assertThat(login("resident", "correct-password").statusCode()).isEqualTo(401);
    }

    @Test void malformedRequestsReturn400() throws Exception {
        assertThat(login("", "").statusCode()).isEqualTo(400);
        assertThat(login("resident", "ậ".repeat(30)).statusCode()).isEqualTo(400);
        assertThat(request("POST", "/api/v1/auth/login", "{", null).statusCode()).isEqualTo(400);
    }

    @Test void missingAndMalformedTokensReturn401() throws Exception {
        assertThat(request("GET", "/api/v1/users/me", null, null).statusCode()).isEqualTo(401);
        assertThat(request("GET", "/api/v1/users/me", null, "invalid").statusCode()).isEqualTo(401);
    }

    @Test void tamperedSignatureReturns401() throws Exception {
        var token = token();
        int signature = token.lastIndexOf('.') + 1;
        var changed = token.substring(0, signature) + (token.charAt(signature) == 'A' ? "B" : "A")
                + token.substring(signature + 1);
        assertThat(request("GET", "/api/v1/users/me", null, changed).statusCode()).isEqualTo(401);
    }

    private String signedToken(String issuer, Instant expires) throws Exception {
        String sessionId = decoder.decode(token()).getClaimAsString("sid");
        return encoder.encode(JwtEncoderParameters.from(JwsHeader.with(MacAlgorithm.HS256).build(),
                JwtClaimsSet.builder().issuer(issuer).subject("1")
                        .claim("sid", sessionId)
                        .issuedAt(Instant.now().minusSeconds(3600)).expiresAt(expires).build())).getTokenValue();
    }

    @Test void expiredAndWrongIssuerTokensReturn401() throws Exception {
        assertThat(request("GET", "/api/v1/users/me", null,
                signedToken("bluemoon", Instant.now().minusSeconds(120))).statusCode()).isEqualTo(401);
        assertThat(request("GET", "/api/v1/users/me", null,
                signedToken("another-app", Instant.now().plusSeconds(300))).statusCode()).isEqualTo(401);
    }

    @Test void lockTakesEffectOnExistingToken() throws Exception {
        String token = token();
        jdbc.update("UPDATE TAI_KHOAN SET trang_thai='BI_KHOA' WHERE id_tai_khoan=1");
        assertThat(request("GET", "/api/v1/users/me", null, token).statusCode()).isEqualTo(401);
    }

    @Test void roleChangesTakeEffectOnExistingToken() throws Exception {
        String token = token();
        assertThat(request("GET", "/test/finance", null, token).statusCode()).isEqualTo(403);
        jdbc.update("INSERT INTO TAI_KHOAN_VAI_TRO VALUES (1,2)");
        assertThat(request("GET", "/test/finance", null, token).statusCode()).isEqualTo(200);
        jdbc.update("DELETE FROM TAI_KHOAN_VAI_TRO WHERE id_vai_tro=2");
        assertThat(request("GET", "/test/finance", null, token).statusCode()).isEqualTo(403);
    }

    @Test void removedAccountInvalidatesExistingToken() throws Exception {
        String token = token();
        jdbc.update("DELETE FROM TAI_KHOAN_VAI_TRO");
        jdbc.update("DELETE FROM TAI_KHOAN");
        assertThat(request("GET", "/api/v1/users/me", null, token).statusCode()).isEqualTo(401);
    }

    @Test void frontendCanPreflightWithAuthorizationHeader() throws Exception {
        var preflight = HttpRequest.newBuilder(URI.create("http://localhost:" + port + "/api/v1/users/me"))
                .header("Origin", "http://localhost:5173")
                .header("Access-Control-Request-Method", "GET")
                .header("Access-Control-Request-Headers", "Authorization")
                .method("OPTIONS", HttpRequest.BodyPublishers.noBody()).build();
        var response = client.send(preflight, HttpResponse.BodyHandlers.ofString());
        assertThat(response.statusCode()).isEqualTo(200);
        assertThat(response.headers().firstValue("Access-Control-Allow-Origin"))
                .contains("http://localhost:5173");
    }

    private String field(HttpResponse<String> response, String field) {
        var matcher = Pattern.compile("\"" + field + "\":\"([^\"]+)\"").matcher(response.body());
        assertThat(matcher.find()).isTrue();
        return matcher.group(1);
    }

    private HttpResponse<String> refresh(String token) throws Exception {
        return request("POST", "/api/v1/auth/refresh", "{\"refreshToken\":\"" + token + "\"}", null);
    }

    @Test void refreshRotatesBothTokensAndStoresOnlyHashes() throws Exception {
        var login = login("resident", "correct-password");
        String original = field(login, "refreshToken");
        var rotated = refresh(original);
        assertThat(rotated.statusCode()).isEqualTo(200);
        assertThat(field(rotated, "refreshToken")).isNotEqualTo(original).hasSize(43);
        assertThat(field(rotated, "accessToken")).isNotEqualTo(field(login, "accessToken"));
        assertThat(rotated.body()).contains("resident", "RESIDENT");
        assertThat(request("GET", "/api/v1/users/me", null, field(rotated, "accessToken")).statusCode()).isEqualTo(200);
        assertThat(jdbc.queryForList("SELECT bam_token FROM TOKEN_LAM_MOI", String.class))
                .allSatisfy(hash -> assertThat(hash).hasSize(64).isNotEqualTo(original)
                        .isNotEqualTo(field(rotated, "refreshToken")));
        assertThat(jdbc.queryForObject("SELECT COUNT(*) FROM TOKEN_LAM_MOI WHERE da_dung_luc IS NOT NULL", Integer.class))
                .isEqualTo(1);
    }

    @Test void refreshWorksWhenAccessTokenExpiredEvenIfClientSendsIt() throws Exception {
        var login = login("resident", "correct-password");
        var decoded = decoder.decode(field(login, "accessToken"));
        String expired = encoder.encode(JwtEncoderParameters.from(JwsHeader.with(MacAlgorithm.HS256).build(),
                JwtClaimsSet.builder().issuer("bluemoon").subject("1")
                        .claim("sid", decoded.getClaimAsString("sid"))
                        .issuedAt(Instant.now().minusSeconds(3600)).expiresAt(Instant.now().minusSeconds(120))
                        .build())).getTokenValue();
        assertThat(request("GET", "/api/v1/users/me", null, expired).statusCode()).isEqualTo(401);
        var refreshed = request("POST", "/api/v1/auth/refresh",
                "{\"refreshToken\":\"" + field(login, "refreshToken") + "\"}", expired);
        assertThat(refreshed.statusCode()).isEqualTo(200);
        assertThat(request("GET", "/api/v1/users/me", null, field(refreshed, "accessToken")).statusCode()).isEqualTo(200);
    }

    @Test void replayRevokesSessionAndCommitsRevocation() throws Exception {
        var login = login("resident", "correct-password");
        String original = field(login, "refreshToken");
        var rotated = refresh(original);
        assertThat(rotated.statusCode()).isEqualTo(200);
        assertThat(refresh(original).statusCode()).isEqualTo(401);
        assertThat(refresh(field(rotated, "refreshToken")).statusCode()).isEqualTo(401);
        assertThat(request("GET", "/api/v1/users/me", null, field(rotated, "accessToken")).statusCode()).isEqualTo(401);
        assertThat(request("GET", "/api/v1/users/me", null, field(login, "accessToken")).statusCode()).isEqualTo(401);
    }

    @Test void concurrentRefreshHasOneWinnerAndReplayRevokesSession() throws Exception {
        String original = field(login("resident", "correct-password"), "refreshToken");
        var first = CompletableFuture.supplyAsync(() -> {
            try { return refresh(original); } catch (Exception e) { throw new RuntimeException(e); }
        });
        var second = CompletableFuture.supplyAsync(() -> {
            try { return refresh(original); } catch (Exception e) { throw new RuntimeException(e); }
        });
        var a = first.get();
        var b = second.get();
        assertThat(java.util.List.of(a.statusCode(), b.statusCode())).containsExactlyInAnyOrder(200, 401);
        var winner = a.statusCode() == 200 ? a : b;
        assertThat(refresh(field(winner, "refreshToken")).statusCode()).isEqualTo(401);
    }

    @Test void logoutRevokesOnlyItsOwnSession() throws Exception {
        var first = login("resident", "correct-password");
        var second = login("resident", "correct-password");
        String body = "{\"refreshToken\":\"" + field(first, "refreshToken") + "\"}";
        assertThat(request("POST", "/api/v1/auth/logout", body, null).statusCode()).isEqualTo(401);
        assertThat(request("POST", "/api/v1/auth/logout", body, field(second, "accessToken")).statusCode()).isEqualTo(401);
        assertThat(request("POST", "/api/v1/auth/logout", body, field(first, "accessToken")).statusCode()).isEqualTo(200);
        assertThat(refresh(field(first, "refreshToken")).statusCode()).isEqualTo(401);
        assertThat(request("GET", "/api/v1/users/me", null, field(first, "accessToken")).statusCode()).isEqualTo(401);
        assertThat(request("GET", "/api/v1/users/me", null, field(second, "accessToken")).statusCode()).isEqualTo(200);
        assertThat(refresh(field(second, "refreshToken")).statusCode()).isEqualTo(200);
    }

    @Test void expiredSessionCannotRefresh() throws Exception {
        var login = login("resident", "correct-password");
        jdbc.update("UPDATE PHIEN_DANG_NHAP SET tao_luc=?,het_han_luc=?",
                Timestamp.from(Instant.now().minusSeconds(7200)), Timestamp.from(Instant.now().minusSeconds(3600)));
        assertThat(refresh(field(login, "refreshToken")).statusCode()).isEqualTo(401);
        assertThat(request("GET", "/api/v1/users/me", null, field(login, "accessToken")).statusCode()).isEqualTo(401);
    }

    @Test void refreshingLockedAccountRevokesSessionEvenAfterUnlock() throws Exception {
        var login = login("resident", "correct-password");
        jdbc.update("UPDATE TAI_KHOAN SET trang_thai='BI_KHOA' WHERE id_tai_khoan=1");
        assertThat(refresh(field(login, "refreshToken")).statusCode()).isEqualTo(401);
        jdbc.update("UPDATE TAI_KHOAN SET trang_thai='HOAT_DONG' WHERE id_tai_khoan=1");
        assertThat(refresh(field(login, "refreshToken")).statusCode()).isEqualTo(401);
        assertThat(request("GET", "/api/v1/users/me", null, field(login, "accessToken")).statusCode()).isEqualTo(401);
    }

    @Test void refreshingAccountWithoutRolesRevokesSession() throws Exception {
        var login = login("resident", "correct-password");
        jdbc.update("DELETE FROM TAI_KHOAN_VAI_TRO");
        assertThat(refresh(field(login, "refreshToken")).statusCode()).isEqualTo(401);
        jdbc.update("INSERT INTO TAI_KHOAN_VAI_TRO VALUES (1,1)");
        assertThat(refresh(field(login, "refreshToken")).statusCode()).isEqualTo(401);
    }

    @Test void invalidRefreshCannotAffectAnotherSession() throws Exception {
        String access = token();
        assertThat(refresh("a".repeat(43)).statusCode()).isEqualTo(401);
        assertThat(refresh("short").statusCode()).isEqualTo(400);
        assertThat(request("POST", "/api/v1/auth/refresh", "{}", null).statusCode()).isEqualTo(400);
        assertThat(request("GET", "/api/v1/users/me", null, access).statusCode()).isEqualTo(200);
    }

    @Test void refreshKeepsAbsoluteExpiryAndLoadsCurrentRoles() throws Exception {
        var login = login("resident", "correct-password");
        var expires = jdbc.queryForObject("SELECT het_han_luc FROM PHIEN_DANG_NHAP", Timestamp.class);
        jdbc.update("INSERT INTO TAI_KHOAN_VAI_TRO VALUES (1,2)");
        var rotated = refresh(field(login, "refreshToken"));
        assertThat(rotated.statusCode()).isEqualTo(200);
        assertThat(rotated.body()).contains("ACCOUNTANT");
        assertThat(jdbc.queryForObject("SELECT het_han_luc FROM PHIEN_DANG_NHAP", Timestamp.class)).isEqualTo(expires);
    }
}

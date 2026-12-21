package com.cnpmn22.backend;

import static org.assertj.core.api.Assertions.assertThat;

import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.util.regex.Pattern;
import org.junit.jupiter.api.BeforeAll;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.TestInstance;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.web.server.LocalServerPort;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.context.jdbc.Sql;

@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT, properties = {
        "spring.flyway.enabled=false",
        "spring.datasource.url=jdbc:h2:mem:s01property;MODE=MySQL;DB_CLOSE_DELAY=-1",
        "spring.datasource.driver-class-name=org.h2.Driver",
        "spring.datasource.username=sa",
        "spring.datasource.password="
})
@ActiveProfiles("test")
@TestInstance(TestInstance.Lifecycle.PER_CLASS)
@Sql(scripts = {"/auth-schema.sql", "/s01-schema.sql"}, executionPhase = Sql.ExecutionPhase.BEFORE_TEST_CLASS)
class PropertyIntegrationTests {
    @LocalServerPort int port;
    @Autowired JdbcTemplate jdbc;
    @Autowired PasswordEncoder passwords;
    private final HttpClient client = HttpClient.newHttpClient();
    private String admin;
    private String resident;

    @BeforeAll
    void seed() throws Exception {
        jdbc.update("INSERT INTO VAI_TRO VALUES (1,'ADMIN','Admin'),(2,'CU_DAN','Resident')");
        jdbc.update("""
                INSERT INTO TAI_KHOAN(id_tai_khoan,ten_dang_nhap,mat_khau_bam,trang_thai,tao_luc)
                VALUES (1,'admin',?,'HOAT_DONG',CURRENT_TIMESTAMP),(2,'resident',?,'HOAT_DONG',CURRENT_TIMESTAMP)
                """, passwords.encode("Testing123"), passwords.encode("Testing123"));
        jdbc.update("INSERT INTO TAI_KHOAN_VAI_TRO VALUES (1,1),(2,2)");
        admin = login("admin");
        resident = login("resident");
    }

    @Test
    void crudEnforcesBuildingFloorAndLinkedApartmentRules() throws Exception {
        String buildings = "/api/v1/buildings";
        String apartments = "/api/v1/apartments";
        String body = """
                {"buildingCode":"TOWER-A","name":"Tower A","totalFloors":10,"description":"North"}
                """;
        assertThat(call("GET", buildings, null, null).statusCode()).isEqualTo(401);
        assertThat(call("POST", buildings, body, resident).statusCode()).isEqualTo(403);
        var created = call("POST", buildings, body, admin);
        assertThat(created.statusCode()).isEqualTo(201);
        String building = field(created, "buildingId");
        assertThat(call("POST", buildings, body, admin).statusCode()).isEqualTo(409);
        assertThat(call("GET", buildings + "?keyword=tower-a&size=1", null, admin).body())
                .contains("\"totalItems\":1", "TOWER-A");
        assertThat(call("POST", apartments, apartmentBody(building, 11), admin).statusCode()).isEqualTo(400);
        var apartment = call("POST", apartments, apartmentBody(building, 5), admin);
        assertThat(apartment.statusCode()).isEqualTo(201);
        String id = field(apartment, "apartmentId");
        assertThat(call("POST", apartments, apartmentBody(building, 5), admin).statusCode()).isEqualTo(409);
        assertThat(call("PUT", buildings + "/" + building, "{\"name\":\"Tower A\",\"totalFloors\":4}", admin)
                .statusCode()).isEqualTo(409);
        assertThat(call("DELETE", buildings + "/" + building, null, admin).statusCode()).isEqualTo(409);
        assertThat(call("PUT", apartments + "/" + id,
                "{\"floor\":6,\"area\":80.25,\"status\":\"MAINTENANCE\"}", admin).body()).contains("MAINTENANCE");
        assertThat(call("GET", apartments + "?buildingId=" + building + "&floor=6&status=MAINTENANCE",
                null, admin).body()).contains("\"totalItems\":1", "A-501");
        assertThat(call("DELETE", apartments + "/" + id, null, admin).statusCode()).isEqualTo(409);
        assertThat(call("PUT", apartments + "/" + id,
                "{\"floor\":6,\"area\":80.25,\"status\":\"VACANT\"}", admin).statusCode()).isEqualTo(200);
        assertThat(call("DELETE", apartments + "/" + id, null, admin).statusCode()).isEqualTo(200);
        assertThat(call("DELETE", buildings + "/" + building, null, admin).statusCode()).isEqualTo(200);
        assertThat(call("GET", buildings + "/" + building, null, admin).statusCode()).isEqualTo(404);
    }

    @Test
    void residentCanOnlyReadApartmentWithCurrentAccess() throws Exception {
        var building = call("POST", "/api/v1/buildings",
                "{\"buildingCode\":\"TOWER-B\",\"name\":\"Tower B\",\"totalFloors\":5}", admin);
        var created = call("POST", "/api/v1/apartments", apartmentBody(field(building, "buildingId"), 2), admin);
        long id = Long.parseLong(field(created, "apartmentId"));
        String path = "/api/v1/apartments/" + id;
        assertThat(call("GET", path, null, resident).statusCode()).isEqualTo(403);
        jdbc.update("INSERT INTO QUYEN_CAN_HO VALUES (2,?,CURRENT_TIMESTAMP,NULL)", id);
        var detail = call("GET", path, null, resident);
        assertThat(detail.statusCode()).isEqualTo(200);
        assertThat(detail.body()).contains("\"apartmentId\":\"" + id + "\"", "\"residents\":[]");
        assertThat(call("GET", "/api/v1/apartments", null, resident).body())
                .contains("\"totalItems\":1", "\"apartmentId\":\"" + id + "\"");
        jdbc.update("UPDATE QUYEN_CAN_HO SET thu_hoi_luc=CURRENT_TIMESTAMP WHERE id_can_ho=?", id);
        assertThat(call("GET", path, null, resident).statusCode()).isEqualTo(403);

        jdbc.update("INSERT INTO CA_NHAN(id_ca_nhan,ho_ten) VALUES (10,'Current Resident')");
        jdbc.update("INSERT INTO HO_GIA_DINH VALUES (10,?,CURRENT_DATE,NULL)", id);
        jdbc.update("INSERT INTO THANH_VIEN_HO VALUES (10,10,10,'OWNER',CURRENT_DATE,NULL)");
        assertThat(call("GET", path, null, admin).body()).contains("Current Resident");
        assertThat(call("PUT", path, "{\"floor\":2,\"area\":80,\"status\":\"VACANT\"}", admin).statusCode())
                .isEqualTo(409);
        assertThat(call("DELETE", path, null, admin).statusCode()).isEqualTo(409);
    }

    @Test
    void retiredRentalStatusIsReadAsOccupiedAndRejectedOnWrite() throws Exception {
        String path = "/api/v1/apartments";
        var building = call("POST", "/api/v1/buildings",
                "{\"buildingCode\":\"TOWER-C\",\"name\":\"Tower C\",\"totalFloors\":5}", admin);
        String buildingId = field(building, "buildingId");
        for (String status : new String[] {"RENTED", "CHO_THUE"}) {
            jdbc.update("""
                    INSERT INTO CAN_HO(id_toa,ma_can_ho,so_tang,dien_tich,trang_thai) VALUES (?,?,1,50,?)
                    """, Long.parseLong(buildingId), status + "-legacy", status);
        }
        var list = call("GET", path + "?buildingId=" + buildingId + "&status=OCCUPIED", null, admin);
        assertThat(list.statusCode()).isEqualTo(200);
        assertThat(list.body()).contains("\"totalItems\":2").doesNotContain("\"status\":\"RENTED\"", "\"status\":\"CHO_THUE\"");
        assertThat(call("POST", path, apartmentBody(buildingId, 2).replace("\"area\":78.5",
                "\"area\":78.5,\"status\":\"RENTED\""), admin).statusCode()).isEqualTo(400);
    }

    @Test
    void apartmentWritesFollowBuildingStateAndProtectOccupiedBuildings() throws Exception {
        String buildings = "/api/v1/buildings";
        String apartments = "/api/v1/apartments";
        var created = call("POST", buildings, "{\"buildingCode\":\"RULES\",\"name\":\"Rules\"}", admin);
        assertThat(created.statusCode()).isEqualTo(201);
        assertThat(created.body()).contains("\"status\":\"CHUA_HOAT_DONG\"");
        String buildingId = field(created, "buildingId");
        String buildingPath = buildings + "/" + buildingId;
        String body = apartmentBody(buildingId, 2);
        assertThat(call("POST", apartments, body.replace("\"area\":78.5",
                "\"area\":78.5,\"status\":\"OCCUPIED\""), admin).statusCode()).isEqualTo(409);
        var apt = call("POST", apartments, body, admin);
        String aptPath = apartments + "/" + field(apt, "apartmentId");
        assertThat(call("PUT", buildingPath, "{\"name\":\"Rules\",\"status\":\"TAM_NGUNG\"}", admin)
                .statusCode()).isEqualTo(200);
        assertThat(call("PUT", aptPath, "{\"floor\":2,\"area\":80,\"status\":\"MAINTENANCE\"}", admin)
                .statusCode()).isEqualTo(200);
        assertThat(call("PUT", buildingPath, "{\"name\":\"Rules\",\"status\":\"DANG_HOAT_DONG\"}", admin)
                .statusCode()).isEqualTo(200);
        assertThat(call("PUT", aptPath, "{\"floor\":2,\"area\":80,\"status\":\"OCCUPIED\"}", admin)
                .statusCode()).isEqualTo(200);
        assertThat(call("PUT", buildingPath, "{\"name\":\"Rules\",\"status\":\"NGUNG_HOAT_DONG\"}", admin)
                .statusCode()).isEqualTo(409);
        assertThat(call("PUT", aptPath, "{\"floor\":2,\"area\":80,\"status\":\"VACANT\"}", admin)
                .statusCode()).isEqualTo(200);
        assertThat(call("PUT", buildingPath, "{\"name\":\"Rules\",\"status\":\"NGUNG_HOAT_DONG\"}", admin)
                .statusCode()).isEqualTo(200);
        assertThat(call("GET", aptPath, null, admin).statusCode()).isEqualTo(200);
        assertThat(call("POST", apartments, body, admin).statusCode()).isEqualTo(409);
        assertThat(call("PUT", aptPath, "{\"floor\":2,\"area\":80,\"status\":\"VACANT\"}", admin)
                .statusCode()).isEqualTo(409);
        assertThat(call("DELETE", aptPath, null, admin).statusCode()).isEqualTo(409);
    }

    @Test
    void accountGrantAndRevocationControlResidentListAndDetail() throws Exception {
        String buildings = "/api/v1/buildings";
        String apartments = "/api/v1/apartments";
        String building = field(call("POST", buildings,
                "{\"buildingCode\":\"GRANT\",\"name\":\"Grant\",\"totalFloors\":5,\"status\":\"DANG_HOAT_DONG\"}", admin), "buildingId");
        String first = field(call("POST", apartments, apartmentBody(building, 1), admin), "apartmentId");
        String second = field(call("POST", apartments, apartmentBody(building, 1).replace("a-501", "a-502"), admin),
                "apartmentId");
        jdbc.update("INSERT INTO CA_NHAN (id_ca_nhan,ho_ten) VALUES (88,'New Resident')");

        var created = call("POST", "/api/v1/users", """
                {"username":"grant_resident","password":"Testing123","role":"RESIDENT","personId":"88","apartmentIds":["%s"]}
                """.formatted(first), admin);
        assertThat(created.statusCode()).isEqualTo(201);
        String userId = field(created, "userId");
        String access = login("grant_resident");
        var list = call("GET", apartments + "?buildingId=" + building, null, access);
        assertThat(list.statusCode()).isEqualTo(200);
        assertThat(list.body()).contains("\"totalItems\":1", "\"apartmentId\":\"" + first + "\"",
                "\"id\":\"" + first + "\"", "\"code\":\"A-501\"", "\"grantedAt\":\"",
                "\"building\":{", "\"name\":\"Grant\"", "\"status\":\"DANG_HOAT_DONG\"").doesNotContain("\"apartmentId\":\"" + second + "\"");
        var residentDetail = call("GET", apartments + "/" + first, null, access);
        assertThat(residentDetail.statusCode()).isEqualTo(200);
        assertThat(residentDetail.body()).contains("\"grantedAt\":\"", "\"building\":{");
        assertThat(call("GET", apartments + "/" + first, null, admin).body())
                .doesNotContain("\"grantedAt\":\"");
        assertThat(call("GET", apartments + "/" + second, null, access).statusCode()).isEqualTo(403);

        var update = call("PUT", "/api/v1/users/" + userId, """
                {"personId":"88","role":"RESIDENT","apartmentIds":["%s"]}
                """.formatted(second), admin);
        assertThat(update.statusCode()).isEqualTo(200);
        assertThat(call("GET", apartments + "/" + first, null, access).statusCode()).isEqualTo(401);
        access = login("grant_resident");
        assertThat(call("GET", apartments + "/" + first, null, access).statusCode()).isEqualTo(403);
        assertThat(call("GET", apartments + "/" + second, null, access).statusCode()).isEqualTo(200);
        assertThat(call("GET", apartments + "?buildingId=" + building, null, access).body())
                .contains("\"totalItems\":1", "\"apartmentId\":\"" + second + "\"")
                .doesNotContain("\"apartmentId\":\"" + first + "\"");
    }

    private static String apartmentBody(String building, int floor) {
        return """
                {"buildingId":"%s","apartmentCode":"a-501","floor":%s,"area":78.5}
                """.formatted(building, floor);
    }

    private String login(String username) throws Exception {
        return field(call("POST", "/api/v1/auth/login",
                "{\"username\":\"" + username + "\",\"password\":\"Testing123\"}", null), "accessToken");
    }

    private static String field(HttpResponse<String> response, String name) {
        var matcher = Pattern.compile("\"" + name + "\":\"([^\"]+)\"").matcher(response.body());
        assertThat(matcher.find()).as(response.body()).isTrue();
        return matcher.group(1);
    }

    private HttpResponse<String> call(String method, String path, String body, String token) throws Exception {
        var request = HttpRequest.newBuilder(URI.create("http://localhost:" + port + path));
        if (token != null) request.header("Authorization", "Bearer " + token);
        if (body != null) request.header("Content-Type", "application/json");
        return client.send(request.method(method, body == null ? HttpRequest.BodyPublishers.noBody()
                : HttpRequest.BodyPublishers.ofString(body)).build(), HttpResponse.BodyHandlers.ofString());
    }
}

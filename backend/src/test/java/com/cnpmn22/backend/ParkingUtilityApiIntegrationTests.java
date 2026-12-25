package com.cnpmn22.backend;

import java.nio.charset.StandardCharsets;
import java.util.List;

import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.condition.EnabledIfEnvironmentVariable;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.security.oauth2.server.resource.authentication.JwtAuthenticationToken;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.transaction.annotation.Transactional;

import tools.jackson.databind.ObjectMapper;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.multipart;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc(addFilters = false)
@ActiveProfiles("test")
@EnabledIfEnvironmentVariable(named = "RUN_MYSQL_TESTS", matches = "true")
@Transactional
class ParkingUtilityApiIntegrationTests {

    @Autowired
    MockMvc mvc;

    @Autowired
    ObjectMapper objectMapper;

    @Autowired
    JdbcTemplate jdbc;

    @BeforeEach
    void authenticateAsAdmin() {
        var context = SecurityContextHolder.createEmptyContext();
        context.setAuthentication(new UsernamePasswordAuthenticationToken("test-admin", "test",
                List.of(new SimpleGrantedAuthority("ROLE_ADMIN"))));
        SecurityContextHolder.setContext(context);
    }

    @AfterEach
    void clearAuthentication() {
        SecurityContextHolder.clearContext();
    }

    @Test
    void registersAndEndsParking() throws Exception {
        long apartmentId = apartmentId();
        long typeId = jdbc.queryForObject("SELECT id_loai_xe FROM LOAI_XE WHERE ma_loai_xe = 'XE_MAY'", Long.class);
        String request = """
                {"apartmentId":%d,"vehicleTypeId":%d,"plate":"99t-999.99","startDate":"2090-01-01"}
                """.formatted(apartmentId, typeId);

        String response = mvc.perform(post("/api/v1/parking/registrations")
                        .contentType(MediaType.APPLICATION_JSON).content(request))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.data.plate").value("99T99999"))
                .andReturn().getResponse().getContentAsString();
        long id = objectMapper.readTree(response).get("data").get("id").asLong();
        long residentId = authenticateAsResident();
        mvc.perform(get("/api/v1/me/parking-registrations").param("apartmentId", Long.toString(apartmentId))
                        .principal(SecurityContextHolder.getContext().getAuthentication()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data[*].plate", org.hamcrest.Matchers.hasItem("99T99999")));
        jdbc.update("""
                UPDATE QUYEN_CAN_HO SET cap_luc=CURRENT_TIMESTAMP + INTERVAL 1 DAY
                WHERE id_tai_khoan=? AND id_can_ho=?
                """, residentId, apartmentId);
        mvc.perform(get("/api/v1/me/parking-registrations").param("apartmentId", Long.toString(apartmentId))
                        .principal(SecurityContextHolder.getContext().getAuthentication()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data").isEmpty());
        authenticateAsAdmin();

        mvc.perform(post("/api/v1/parking/registrations")
                        .contentType(MediaType.APPLICATION_JSON).content(request))
                .andExpect(status().isConflict());

        mvc.perform(post("/api/v1/parking/registrations/{id}/end", id)
                        .contentType(MediaType.APPLICATION_JSON).content("{\"endDate\":\"2089-12-01\"}"))
                .andExpect(status().isBadRequest());

        mvc.perform(post("/api/v1/parking/registrations/{id}/end", id)
                        .contentType(MediaType.APPLICATION_JSON).content("{\"endDate\":\"2090-02-01\"}"))
                .andExpect(status().isOk());

        mvc.perform(get("/api/v1/parking/vehicle-types")).andExpect(status().isOk());
        mvc.perform(get("/api/v1/parking/fee-summary")).andExpect(status().isOk());
    }

    @Test
    void generatesParkingFeesForMonthlyPeriodAndSkipsExistingCharges() throws Exception {
        long apartment = apartmentId();
        long building = jdbc.queryForObject("SELECT id_toa FROM CAN_HO WHERE id_can_ho=?", Long.class, apartment);
        jdbc.update("""
                INSERT INTO KY_THU(ma_ky,ten_ky,tu_ngay,den_ngay,han_nop,trang_thai)
                VALUES ('TEST-S14','Test S14','2094-01-01','2094-02-01','2094-01-15','DANG_LAP')
                """);
        long period = jdbc.queryForObject("SELECT id_ky_thu FROM KY_THU WHERE ma_ky='TEST-S14'", Long.class);
        mvc.perform(post("/api/v1/parking/periods/{id}/fees", period).param("buildingId", Long.toString(building)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.createdCount", org.hamcrest.Matchers.greaterThan(0)))
                .andExpect(jsonPath("$.data.skippedCount").value(0));
        mvc.perform(get("/api/v1/fee-periods/{id}/obligations", period))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.obligations[*].feeCode",
                        org.hamcrest.Matchers.hasItem("GUI_XE_MAY")));
        assertThat(jdbc.queryForObject("""
                SELECT COUNT(*) FROM KHOAN_PHAI_NOP k JOIN AP_DUNG_PHI a ON a.id_ap_dung=k.id_ap_dung
                WHERE k.id_ky_thu=? AND a.id_can_ho=?
                  AND JSON_UNQUOTE(JSON_EXTRACT(k.can_cu_tinh_chot,'$.nguon'))='DANG_KY_GUI_XE'
                """, Integer.class, period, apartment)).isPositive();
        mvc.perform(post("/api/v1/parking/periods/{id}/fees", period).param("buildingId", Long.toString(building)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.createdCount").value(0))
                .andExpect(jsonPath("$.data.skippedCount", org.hamcrest.Matchers.greaterThan(0)));
        jdbc.update("UPDATE KY_THU SET trang_thai='DA_CHOT',chot_luc=CURRENT_TIMESTAMP WHERE id_ky_thu=?", period);
        mvc.perform(post("/api/v1/parking/periods/{id}/fees", period))
                .andExpect(status().isConflict());
    }

    @Test
    void importsAndConfirmsUtilities() throws Exception {
        apartmentId();
        jdbc.update("""
                INSERT INTO KY_THU(ma_ky, ten_ky, tu_ngay, den_ngay, han_nop, trang_thai)
                VALUES ('TEST-S15', 'Test S15', '2095-01-01', '2095-02-01', '2095-01-15', 'DANG_LAP')
                """);
        long periodId = jdbc.queryForObject("SELECT id_ky_thu FROM KY_THU WHERE ma_ky = 'TEST-S15'", Long.class);
        String header = "ma_can_ho,loai,nha_cung_cap,ma_khach_hang,chi_so_cu,chi_so_moi,so_tien\n";

        mvc.perform(multipart("/api/v1/utilities/periods/{id}/imports", periodId)
                        .file(csv(header + "A101,DIEN,EVN,PD1,200,100,5000\n")))
                .andExpect(status().isBadRequest());

        mvc.perform(multipart("/api/v1/utilities/periods/{id}/imports", periodId)
                        .file(csv(header + "A101,DIEN,EVN,PD1,100,200,500000\nA101,INTERNET,FPT,N1,,,235000\n")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data").value(2));

        mvc.perform(post("/api/v1/utilities/periods/{id}/confirm", periodId))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data").value(2));
        mvc.perform(post("/api/v1/utilities/periods/{id}/confirm", periodId))
                .andExpect(jsonPath("$.data").value(0));
        mvc.perform(get("/api/v1/utilities/periods/{id}/records", periodId))
                .andExpect(jsonPath("$.data[0].status").value("DA_CHOT_CONG_NO"));

        assertThat(jdbc.queryForObject(
                "SELECT SUM(so_tien) FROM KHOAN_PHAI_NOP WHERE id_ky_thu = ?", Long.class, periodId))
                .isEqualTo(735000L);
        mvc.perform(get("/api/v1/fee-periods/{id}/obligations", periodId))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.totalAmount").value(735000))
                .andExpect(jsonPath("$.data.obligations[*].feeCode",
                        org.hamcrest.Matchers.hasItems("TH_DIEN", "TH_INTERNET")));
        authenticateAsResident();
        mvc.perform(get("/api/v1/me/payables").param("periodId", Long.toString(periodId))
                        .principal(SecurityContextHolder.getContext().getAuthentication()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.apartments[0].periods[0].totalAmount").value(735000))
                .andExpect(jsonPath("$.data.apartments[0].periods[0].fees[*].feeCode",
                        org.hamcrest.Matchers.hasItems("TH_DIEN", "TH_INTERNET")));
    }

    private long authenticateAsResident() {
        long accountId = jdbc.queryForObject("SELECT id_tai_khoan FROM TAI_KHOAN WHERE ten_dang_nhap='resident.demo'",
                Long.class);
        var jwt = Jwt.withTokenValue("s14-s15-test").header("typ", "JWT").subject(Long.toString(accountId)).build();
        SecurityContextHolder.getContext().setAuthentication(new JwtAuthenticationToken(jwt,
                List.of(new SimpleGrantedAuthority("ROLE_RESIDENT"))));
        return accountId;
    }
    private long apartmentId() {
        return jdbc.queryForObject("SELECT id_can_ho FROM CAN_HO WHERE ma_can_ho = 'A101'", Long.class);
    }

    private static MockMultipartFile csv(String content) {
        return new MockMultipartFile("file", "test.csv", "text/csv", content.getBytes(StandardCharsets.UTF_8));
    }
}

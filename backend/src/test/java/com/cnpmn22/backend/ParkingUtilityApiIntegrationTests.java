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
    }

    private long apartmentId() {
        return jdbc.queryForObject("SELECT id_can_ho FROM CAN_HO WHERE ma_can_ho = 'A101'", Long.class);
    }

    private static MockMultipartFile csv(String content) {
        return new MockMultipartFile("file", "test.csv", "text/csv", content.getBytes(StandardCharsets.UTF_8));
    }
}

package com.cnpmn22.backend;

import java.time.YearMonth;
import java.util.UUID;
import java.util.Locale;
import java.util.List;
import java.util.concurrent.ThreadLocalRandom;

import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.condition.EnabledIfEnvironmentVariable;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;

import tools.jackson.databind.ObjectMapper;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc(addFilters = false)
@ActiveProfiles("test")
@EnabledIfEnvironmentVariable(named = "RUN_MYSQL_TESTS", matches = "true")
class FeePeriodApiIntegrationTests {

    @Autowired
    MockMvc mvc;

    @Autowired
    ObjectMapper objectMapper;

    @BeforeEach
    void authenticateAsAccountant() {
        var context = SecurityContextHolder.createEmptyContext();
        context.setAuthentication(new UsernamePasswordAuthenticationToken("test-accountant", "test",
                List.of(new SimpleGrantedAuthority("ROLE_ACCOUNTANT"))));
        SecurityContextHolder.setContext(context);
    }

    @AfterEach
    void clearAuthentication() {
        SecurityContextHolder.clearContext();
    }

    @Test
    void createsPreviewsGeneratesAndClosesAreaFeePeriod() throws Exception {
        YearMonth period = YearMonth.now().plusYears(50)
                .plusMonths(ThreadLocalRandom.current().nextInt(120));
        String code = "API-" + UUID.randomUUID().toString().replace("-", "").substring(0, 20)
                .toUpperCase(Locale.ROOT);
        String request = """
                {"code":"%s","name":"API integration period","startDate":"%s-01",
                 "endDate":"%s-01","dueDate":"%s-15"}
                """.formatted(code, period, period.plusMonths(1), period.plusMonths(1));

        String response = mvc.perform(post("/api/v1/fee-periods")
                        .contentType(MediaType.APPLICATION_JSON).content(request))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.data.code").value(code))
                .andReturn().getResponse().getContentAsString();
        long periodId = objectMapper.readTree(response).get("data").get("id").asLong();

        mvc.perform(get("/api/v1/fee-periods/{id}", periodId))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.status").value("DANG_LAP"));

        mvc.perform(post("/api/v1/fee-periods/{id}/area-fees/preview", periodId))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.fees.length()").isNumber());

        String generated = mvc.perform(post("/api/v1/fee-periods/{id}/area-fees", periodId))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.createdCount").isNumber())
                .andReturn().getResponse().getContentAsString();
        int createdCount = objectMapper.readTree(generated).get("data").get("createdCount").asInt();

        mvc.perform(post("/api/v1/fee-periods/{id}/area-fees", periodId))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.createdCount").value(0))
                .andExpect(jsonPath("$.data.skippedCount").value(createdCount));

        mvc.perform(post("/api/v1/fee-periods/{id}/close", periodId))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.status").value("DA_CHOT"));

        mvc.perform(post("/api/v1/fee-periods/{id}/area-fees", periodId))
                .andExpect(status().isConflict());
    }
}

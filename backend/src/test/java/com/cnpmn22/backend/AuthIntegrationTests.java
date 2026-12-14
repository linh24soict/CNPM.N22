package com.cnpmn22.backend;

import java.net.URI;
import java.net.http.*;
import java.time.Instant;
import java.util.regex.Pattern;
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

@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT)
@ActiveProfiles("test")
@Sql("/auth-schema.sql")
@Import(AuthIntegrationTests.ProtectedRoutes.class)
class AuthIntegrationTests {
    @LocalServerPort int port;
    @Autowired JdbcTemplate jdbc;
    @Autowired PasswordEncoder passwords;
    @Autowired JwtEncoder encoder;
    private final HttpClient client = HttpClient.newHttpClient();

    @TestConfiguration(proxyBeanMethods = false)
    static class ProtectedRoutes {
        @Bean FinanceProbe financeProbe() { return new FinanceProbe(); }
    }

    @RestController
    static class FinanceProbe {
        @GetMapping("/test/finance")
        @PreAuthorize("hasRole('KE_TOAN')")
        public String finance() { return "allowed"; }
    }

    @BeforeEach
    void accounts() {
        jdbc.update("DELETE FROM TAI_KHOAN_VAI_TRO");
        jdbc.update("DELETE FROM TAI_KHOAN");
        jdbc.update("DELETE FROM VAI_TRO");
        jdbc.update("INSERT INTO VAI_TRO VALUES (1,'CU_DAN','Cu dan'), (2,'KE_TOAN','Ke toan')");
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
        return request("POST", "/api/auth/login",
                "{\"username\":\"" + username + "\",\"password\":\"" + password + "\"}", null);
    }

    private String token() throws Exception {
        var response = login("resident", "correct-password");
        assertThat(response.statusCode()).isEqualTo(200);
        var matcher = Pattern.compile("\"accessToken\":\"([^\"]+)\"").matcher(response.body());
        assertThat(matcher.find()).isTrue();
        return matcher.group(1);
    }

    @Test void loginAndMe() throws Exception {
        var response = request("GET", "/api/auth/me", null, token());
        assertThat(response.statusCode()).isEqualTo(200);
        assertThat(response.body()).contains("resident", "CU_DAN").doesNotContain("mat_khau", "passwordHash");
    }

    @Test void wrongPasswordAndUnknownUserHaveSameError() throws Exception {
        var wrong = login("resident", "wrong-password");
        var unknown = login("unknown", "wrong-password");
        assertThat(wrong.statusCode()).isEqualTo(401);
        assertThat(unknown.statusCode()).isEqualTo(401);
        assertThat(wrong.body()).isEqualTo(unknown.body()).contains("INVALID_CREDENTIALS");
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
        assertThat(request("POST", "/api/auth/login", "{", null).statusCode()).isEqualTo(400);
    }

    @Test void missingAndMalformedTokensReturn401() throws Exception {
        assertThat(request("GET", "/api/auth/me", null, null).statusCode()).isEqualTo(401);
        assertThat(request("GET", "/api/auth/me", null, "invalid").statusCode()).isEqualTo(401);
    }

    @Test void tamperedSignatureReturns401() throws Exception {
        var token = token();
        int signature = token.lastIndexOf('.') + 1;
        var changed = token.substring(0, signature) + (token.charAt(signature) == 'A' ? "B" : "A")
                + token.substring(signature + 1);
        assertThat(request("GET", "/api/auth/me", null, changed).statusCode()).isEqualTo(401);
    }

    private String signedToken(String issuer, Instant expires) {
        return encoder.encode(JwtEncoderParameters.from(JwsHeader.with(MacAlgorithm.HS256).build(),
                JwtClaimsSet.builder().issuer(issuer).subject("1")
                        .issuedAt(Instant.now().minusSeconds(3600)).expiresAt(expires).build())).getTokenValue();
    }

    @Test void expiredAndWrongIssuerTokensReturn401() throws Exception {
        assertThat(request("GET", "/api/auth/me", null,
                signedToken("bluemoon", Instant.now().minusSeconds(120))).statusCode()).isEqualTo(401);
        assertThat(request("GET", "/api/auth/me", null,
                signedToken("another-app", Instant.now().plusSeconds(300))).statusCode()).isEqualTo(401);
    }

    @Test void lockTakesEffectOnExistingToken() throws Exception {
        String token = token();
        jdbc.update("UPDATE TAI_KHOAN SET trang_thai='BI_KHOA' WHERE id_tai_khoan=1");
        assertThat(request("GET", "/api/auth/me", null, token).statusCode()).isEqualTo(401);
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
        assertThat(request("GET", "/api/auth/me", null, token).statusCode()).isEqualTo(401);
    }

    @Test void frontendCanPreflightWithAuthorizationHeader() throws Exception {
        var preflight = HttpRequest.newBuilder(URI.create("http://localhost:" + port + "/api/auth/me"))
                .header("Origin", "http://localhost:5173")
                .header("Access-Control-Request-Method", "GET")
                .header("Access-Control-Request-Headers", "Authorization")
                .method("OPTIONS", HttpRequest.BodyPublishers.noBody()).build();
        var response = client.send(preflight, HttpResponse.BodyHandlers.ofString());
        assertThat(response.statusCode()).isEqualTo(200);
        assertThat(response.headers().firstValue("Access-Control-Allow-Origin"))
                .contains("http://localhost:5173");
    }
}


package com.cnpmn22.backend;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.condition.EnabledIfEnvironmentVariable;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.context.ActiveProfiles;
import java.math.BigDecimal;

import static org.assertj.core.api.Assertions.assertThat;

@SpringBootTest
@ActiveProfiles("test")
@EnabledIfEnvironmentVariable(named = "RUN_MYSQL_TESTS", matches = "true")
class MySqlConnectionTests {

    @Autowired
    JdbcTemplate jdbc;

    @Test
    void connectsToMySqlWithFullSchema() {
        // Verify MySQL version
        assertThat(jdbc.queryForObject(
                "SELECT VERSION()", String.class
        )).startsWith("8.");

        // Verify 30 application tables, excluding Flyway metadata
        assertThat(jdbc.queryForObject("""
                SELECT COUNT(*)
                FROM information_schema.tables
                WHERE table_schema = DATABASE()
                  AND table_name <> 'flyway_schema_history'
                """, Integer.class)).isEqualTo(30);

        // Verify triggers
        assertThat(jdbc.queryForObject("""
                SELECT COUNT(*)
                FROM information_schema.triggers
                WHERE trigger_schema = DATABASE()
                """, Integer.class)).isEqualTo(36);

        // Verify CAN_HO foreign key references TOA_NHA
        assertThat(jdbc.queryForObject("""
                SELECT COUNT(*)
                FROM information_schema.key_column_usage
                WHERE table_schema = DATABASE()
                  AND table_name = 'CAN_HO'
                  AND column_name = 'id_toa'
                  AND referenced_table_name = 'TOA_NHA'
                """, Integer.class)).isEqualTo(1);

        // Repeatable seed includes a current-month demo period and grants the demo resident access to A101.
        assertThat(jdbc.queryForObject("""
                SELECT COUNT(*) FROM KY_THU
                WHERE ma_ky = CONCAT('DEMO-', DATE_FORMAT(CURRENT_DATE, '%Y-%m'))
                """, Integer.class)).isEqualTo(1);
        assertThat(jdbc.queryForObject("""
                SELECT COUNT(*) FROM QUYEN_CAN_HO q
                JOIN TAI_KHOAN tk ON tk.id_tai_khoan = q.id_tai_khoan
                JOIN CAN_HO h ON h.id_can_ho = q.id_can_ho
                WHERE tk.ten_dang_nhap = 'resident.demo' AND h.ma_can_ho = 'A101'
                  AND q.cap_luc <= CURRENT_TIMESTAMP
                  AND (q.thu_hoi_luc IS NULL OR q.thu_hoi_luc > CURRENT_TIMESTAMP)
                """, Integer.class)).isEqualTo(1);
    }
    @Test
    void thousandDongRoundingUsesHalfUpAtTheHalfwayPoint() {
        assertThat(jdbc.queryForObject("SELECT fn_tien_gui_xe(1, 456000, 'LAM_TRON_NGHIN')", BigDecimal.class))
                .isEqualByComparingTo("456000.00");
        assertThat(jdbc.queryForObject("SELECT fn_tien_gui_xe(1, 456400, 'LAM_TRON_NGHIN')", BigDecimal.class))
                .isEqualByComparingTo("456000.00");
        assertThat(jdbc.queryForObject("SELECT fn_tien_gui_xe(1, 456500, 'LAM_TRON_NGHIN')", BigDecimal.class))
                .isEqualByComparingTo("457000.00");
               assertThat(jdbc.queryForObject("SELECT fn_tien_gui_xe(1.001, 456.55, 'LAM_TRON_2_SO')", BigDecimal.class))
                .isEqualByComparingTo("457.01");
    }
}


package com.cnpmn22.backend;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.condition.EnabledIfEnvironmentVariable;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.context.ActiveProfiles;
import static org.assertj.core.api.Assertions.assertThat;

@SpringBootTest
@ActiveProfiles("test")
@EnabledIfEnvironmentVariable(named = "RUN_MYSQL_TESTS", matches = "true")
class MySqlConnectionTests {
    @Autowired JdbcTemplate jdbc;

    @Test void connectsToMySqlWithFullSchema() {
        assertThat(jdbc.queryForObject("SELECT VERSION()", String.class)).startsWith("8.");
        assertThat(jdbc.queryForObject("""
                SELECT COUNT(*) FROM information_schema.tables WHERE table_schema=DATABASE()
                """, Integer.class)).isEqualTo(28);
        assertThat(jdbc.queryForObject("""
                SELECT COUNT(*) FROM information_schema.triggers WHERE trigger_schema=DATABASE()
                """, Integer.class)).isEqualTo(36);
        assertThat(jdbc.queryForObject("""
                SELECT COUNT(*) FROM information_schema.key_column_usage
                WHERE table_schema=DATABASE() AND table_name='CAN_HO'
                  AND column_name='id_toa' AND referenced_table_name='TOA_NHA'
                """, Integer.class)).isEqualTo(1);
    }
}

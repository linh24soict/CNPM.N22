
package com.cnpmn22.backend;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.condition.EnabledIfEnvironmentVariable;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.context.ActiveProfiles;
import java.math.BigDecimal;
<<<<<<< HEAD
import com.cnpmn22.backend.repository.CollectionReportRepository;
=======
>>>>>>> origin/develop

import static org.assertj.core.api.Assertions.assertThat;

@SpringBootTest
@ActiveProfiles("test")
@EnabledIfEnvironmentVariable(named = "RUN_MYSQL_TESTS", matches = "true")
class MySqlConnectionTests {

    @Autowired
    JdbcTemplate jdbc;

    @Autowired
    CollectionReportRepository collectionReports;

    @Test
    void connectsToMySqlWithFullSchema() {
        // Verify MySQL version
        assertThat(jdbc.queryForObject(
                "SELECT VERSION()", String.class
        )).startsWith("8.");

        // Verify 29 application tables, excluding Flyway metadata
        assertThat(jdbc.queryForObject("""
                SELECT COUNT(*)
                FROM information_schema.tables
                WHERE table_schema = DATABASE()
                  AND table_name <> 'flyway_schema_history'
                """, Integer.class)).isEqualTo(29);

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

        assertThat(jdbc.queryForObject("""
                SELECT COUNT(*) FROM information_schema.columns
                WHERE table_schema = DATABASE() AND table_name = 'MINH_CHUNG'
                  AND column_name IN ('id_can_ho', 'nguon_giao_dich', 'ma_giao_dich_ngoai', 'ly_do_tu_choi')
                """, Integer.class)).isEqualTo(4);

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
<<<<<<< HEAD

    @Test
    void seededTransactionProducesCorrectCollectionReportTotals() {
        Long periodId = jdbc.queryForObject("""
                SELECT id_ky_thu FROM KY_THU
                WHERE ma_ky = CONCAT('DEMO-', DATE_FORMAT(CURRENT_DATE, '%Y-%m'))
                """, Long.class);

        var rows = collectionReports.summarize(periodId, null);

        assertThat(rows).hasSize(1);
        assertThat(rows.getFirst().receivableAmount()).isEqualByComparingTo("3450000.00");
        assertThat(rows.getFirst().collectedAmount()).isEqualByComparingTo("500000.00");
        assertThat(rows.getFirst().outstandingAmount()).isEqualByComparingTo("2950000.00");
        assertThat(jdbc.queryForObject("""
                SELECT COUNT(*) FROM THANH_TOAN t
                JOIN PHAN_BO_THANH_TOAN pb ON pb.id_thanh_toan = t.id_thanh_toan
                WHERE t.ma_giao_dich_ngoai = 'DEMO-TT-A101-PARTIAL'
                  AND pb.so_tien_phan_bo = 500000.00
                """, Integer.class)).isEqualTo(1);
    }

=======
>>>>>>> origin/develop
    @Test
    void thousandDongRoundingUsesHalfUpAtTheHalfwayPoint() {
        assertThat(jdbc.queryForObject("SELECT fn_tien_gui_xe(1, 456000, 'LAM_TRON_NGHIN')", BigDecimal.class))
                .isEqualByComparingTo("456000.00");
        assertThat(jdbc.queryForObject("SELECT fn_tien_gui_xe(1, 456400, 'LAM_TRON_NGHIN')", BigDecimal.class))
                .isEqualByComparingTo("456000.00");
        assertThat(jdbc.queryForObject("SELECT fn_tien_gui_xe(1, 456500, 'LAM_TRON_NGHIN')", BigDecimal.class))
                .isEqualByComparingTo("457000.00");
<<<<<<< HEAD
        assertThat(jdbc.queryForObject("SELECT fn_tien_gui_xe(1.001, 456.55, 'LAM_TRON_2_SO')", BigDecimal.class))
=======
               assertThat(jdbc.queryForObject("SELECT fn_tien_gui_xe(1.001, 456.55, 'LAM_TRON_2_SO')", BigDecimal.class))
>>>>>>> origin/develop
                .isEqualByComparingTo("457.01");
    }
}


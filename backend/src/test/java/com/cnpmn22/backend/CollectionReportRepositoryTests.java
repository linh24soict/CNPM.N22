package com.cnpmn22.backend;

import static org.assertj.core.api.Assertions.assertThat;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.datasource.DriverManagerDataSource;

import com.cnpmn22.backend.repository.CollectionReportRepository;

class CollectionReportRepositoryTests {
    private CollectionReportRepository repository;

    @BeforeEach
    void setUp() {
        var dataSource = new DriverManagerDataSource(
                "jdbc:h2:mem:collection_report;MODE=MySQL;DB_CLOSE_DELAY=-1", "sa", "");
        JdbcTemplate jdbc = new JdbcTemplate(dataSource);
        jdbc.execute("CREATE TABLE TOA_NHA (id_toa BIGINT PRIMARY KEY, ma_toa VARCHAR(20), ten_toa VARCHAR(100))");
        jdbc.execute("CREATE TABLE CAN_HO (id_can_ho BIGINT PRIMARY KEY, id_toa BIGINT, ma_can_ho VARCHAR(30))");
        jdbc.execute("CREATE TABLE KY_THU (id_ky_thu BIGINT PRIMARY KEY, ma_ky VARCHAR(30), ten_ky VARCHAR(100), tu_ngay DATE)");
        jdbc.execute("CREATE TABLE AP_DUNG_PHI (id_ap_dung BIGINT PRIMARY KEY, id_can_ho BIGINT)");
        jdbc.execute("CREATE TABLE KHOAN_PHAI_NOP (id_khoan_nop BIGINT PRIMARY KEY, id_ap_dung BIGINT, id_ky_thu BIGINT, so_tien DECIMAL(14,2))");
        jdbc.execute("CREATE TABLE PHAN_BO_THANH_TOAN (id_thanh_toan BIGINT, id_khoan_nop BIGINT, so_tien_phan_bo DECIMAL(14,2))");

        jdbc.update("INSERT INTO TOA_NHA VALUES (7, 'A', 'Tòa A')");
        jdbc.update("INSERT INTO CAN_HO VALUES (101, 7, 'A101')");
        jdbc.update("INSERT INTO KY_THU VALUES (31, 'DEMO-2026-12', 'Tháng 12/2026', DATE '2026-12-01')");
        jdbc.update("INSERT INTO AP_DUNG_PHI VALUES (201, 101), (202, 101)");
        jdbc.update("INSERT INTO KHOAN_PHAI_NOP VALUES (301, 201, 31, 1000.00), (302, 202, 31, 500.00)");
        // Multiple transfers can be allocated to one payable. They must not multiply
        // the payable amount in the report aggregation.
        jdbc.update("INSERT INTO PHAN_BO_THANH_TOAN VALUES (401, 301, 250.00), (402, 301, 150.00), (402, 302, 100.00)");
        repository = new CollectionReportRepository(jdbc);
    }

    @Test
    void sumsPayablesOnceAndAddsAllAllocationsWhenAChargeHasMultiplePayments() {
        var row = repository.summarize(31L, 7L).getFirst();

        assertThat(row.receivableAmount()).isEqualByComparingTo("1500.00");
        assertThat(row.collectedAmount()).isEqualByComparingTo("500.00");
        assertThat(row.outstandingAmount()).isEqualByComparingTo("1000.00");
        assertThat(row.apartmentCount()).isEqualTo(1);
    }
}

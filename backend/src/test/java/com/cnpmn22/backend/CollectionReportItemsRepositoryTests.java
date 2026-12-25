package com.cnpmn22.backend;

import static org.assertj.core.api.Assertions.assertThat;

import java.time.LocalDate;
import java.util.UUID;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.datasource.DriverManagerDataSource;

import com.cnpmn22.backend.repository.CollectionReportRepository;

class CollectionReportItemsRepositoryTests {
    private CollectionReportRepository repository;
    private LocalDate firstDueDate;

    @BeforeEach
    void setUp() {
        String database = "collection_items_" + UUID.randomUUID().toString().replace("-", "");
        var dataSource = new DriverManagerDataSource(
                "jdbc:h2:mem:" + database + ";MODE=MySQL;DB_CLOSE_DELAY=-1", "sa", "");
        JdbcTemplate jdbc = new JdbcTemplate(dataSource);
        jdbc.execute("CREATE TABLE TOA_NHA (id_toa BIGINT PRIMARY KEY, ma_toa VARCHAR(20), ten_toa VARCHAR(100))");
        jdbc.execute("CREATE TABLE CAN_HO (id_can_ho BIGINT PRIMARY KEY, id_toa BIGINT, ma_can_ho VARCHAR(30))");
        jdbc.execute("CREATE TABLE KY_THU (id_ky_thu BIGINT PRIMARY KEY, ma_ky VARCHAR(30), ten_ky VARCHAR(100), "
                + "tu_ngay DATE, han_nop DATE)");
        jdbc.execute("CREATE TABLE LOAI_KHOAN_THU (id_loai_thu BIGINT PRIMARY KEY, ten_loai VARCHAR(120))");
        jdbc.execute("CREATE TABLE CAU_HINH_PHI (id_cau_hinh BIGINT PRIMARY KEY, id_loai_thu BIGINT)");
        jdbc.execute("CREATE TABLE AP_DUNG_PHI (id_ap_dung BIGINT PRIMARY KEY, id_cau_hinh BIGINT, id_can_ho BIGINT)");
        jdbc.execute("CREATE TABLE KHOAN_PHAI_NOP (id_khoan_nop BIGINT PRIMARY KEY, id_ap_dung BIGINT, "
                + "id_ky_thu BIGINT, so_tien DECIMAL(14,2))");
        jdbc.execute("CREATE TABLE PHAN_BO_THANH_TOAN (id_thanh_toan BIGINT, id_khoan_nop BIGINT, "
                + "so_tien_phan_bo DECIMAL(14,2))");

        firstDueDate = LocalDate.now().plusDays(2);
        jdbc.update("INSERT INTO TOA_NHA VALUES (7, 'A', 'Tòa A'), (8, 'B', 'Tòa B')");
        jdbc.update("INSERT INTO CAN_HO VALUES (101, 7, 'A101'), (102, 7, 'A102'), (201, 8, 'B201')");
        jdbc.update("INSERT INTO KY_THU VALUES (31, 'P31', 'Kỳ 31', DATE '2026-12-01', ?), "
                + "(32, 'P32', 'Kỳ 32', DATE '2026-11-01', ?)", firstDueDate, LocalDate.now().minusDays(1));
        jdbc.update("INSERT INTO LOAI_KHOAN_THU VALUES (900, 'Nước'), (901, 'WiFi')");
        jdbc.update("INSERT INTO CAU_HINH_PHI VALUES (501, 900), (502, 901)");
        jdbc.update("INSERT INTO AP_DUNG_PHI VALUES (201, 501, 101), (202, 502, 101), "
                + "(203, 501, 102), (204, 502, 201)");
        jdbc.update("INSERT INTO KHOAN_PHAI_NOP VALUES (301, 201, 31, 1000.00), "
                + "(302, 202, 31, 500.00), (303, 203, 31, 800.00), (304, 204, 32, 700.00)");
        jdbc.update("INSERT INTO PHAN_BO_THANH_TOAN VALUES "
                + "(401, 301, 100.00), (402, 301, 200.00), (403, 302, 200.00), (404, 302, 300.00), "
                + "(405, 304, 100.00)");
        repository = new CollectionReportRepository(jdbc);
    }

    @Test
    void retrievesDetailedRowsAndAggregatesAllocationsWithoutDuplicatingReceivables() {
        var rows = repository.findItems(null, null, null, null, null);
        var firstPayable = rows.stream().filter(row -> row.payableId() == 301).findFirst().orElseThrow();

        assertThat(rows).hasSize(4);
        assertThat(firstPayable.receivableAmount()).isEqualByComparingTo("1000.00");
        assertThat(firstPayable.collectedAmount()).isEqualByComparingTo("300.00");
        assertThat(rows.stream().map(CollectionReportRepository.DetailedRow::receivableAmount)
                .reduce(java.math.BigDecimal.ZERO, java.math.BigDecimal::add)).isEqualByComparingTo("3000.00");
    }

    @Test
    void filtersByPeriod() {
        assertThat(repository.findItems(31L, null, null, null, null))
                .hasSize(3).allMatch(row -> row.periodId() == 31L);
    }

    @Test
    void filtersByBuilding() {
        assertThat(repository.findItems(null, 8L, null, null, null))
                .hasSize(1).allMatch(row -> row.buildingId() == 8L);
    }

    @Test
    void filtersByFeeType() {
        assertThat(repository.findItems(null, null, 900L, null, null))
                .hasSize(2).allMatch(row -> row.feeTypeId() == 900L);
    }

    @Test
    void filtersByApartmentId() {
        assertThat(repository.findItems(null, null, null, 101L, null))
                .hasSize(2).allMatch(row -> row.apartmentId() == 101L);
    }

    @Test
    void searchesApartmentCodeByPartialKeyword() {
        assertThat(repository.findItems(null, null, null, null, "A10"))
                .hasSize(3).allMatch(row -> row.apartmentCode().startsWith("A10"));
    }

    @Test
    void combinesAllRepositoryFiltersAndReturnsDueDate() {
        var rows = repository.findItems(31L, 7L, 900L, 102L, "A102");

        assertThat(rows).hasSize(1);
        assertThat(rows.getFirst().payableId()).isEqualTo(303L);
        assertThat(rows.getFirst().dueDate()).isEqualTo(firstDueDate);
    }

    @Test
    void treatsLikeWildcardCharactersAsLiteralKeywordText() {
        assertThat(repository.findItems(null, null, null, null, "A10_")).isEmpty();
        assertThat(repository.findItems(null, null, null, null, "A10%")).isEmpty();
    }
}

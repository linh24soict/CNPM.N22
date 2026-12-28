package com.cnpmn22.backend;

import static org.assertj.core.api.Assertions.assertThat;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.core.namedparam.NamedParameterJdbcTemplate;
import org.springframework.jdbc.datasource.DriverManagerDataSource;

import com.cnpmn22.backend.repository.FeeCategoryRepository;
import com.cnpmn22.backend.service.FeeCategoryService;

class FeeCategorySearchTests {
    private FeeCategoryService service;

    @BeforeEach
    void setUp() {
        var dataSource = new DriverManagerDataSource(
                "jdbc:h2:mem:fee_category_search;MODE=MySQL;DB_CLOSE_DELAY=-1", "sa", "");
        JdbcTemplate jdbc = new JdbcTemplate(dataSource);
        jdbc.execute("DROP TABLE IF EXISTS LOAI_KHOAN_THU");
        jdbc.execute("CREATE TABLE LOAI_KHOAN_THU (id_loai_thu BIGINT PRIMARY KEY, ma_loai VARCHAR(30) NOT NULL, "
                + "ten_loai VARCHAR(120) NOT NULL, nhom_khoan_thu VARCHAR(30) NOT NULL, mo_ta VARCHAR(4000), "
                + "trang_thai VARCHAR(20) NOT NULL DEFAULT 'HOAT_DONG', ly_do_huy VARCHAR(500), huy_luc TIMESTAMP)");
        jdbc.update("INSERT INTO LOAI_KHOAN_THU(id_loai_thu, ma_loai, ten_loai, nhom_khoan_thu, mo_ta) VALUES "
                + "(1, 'WF1', 'Water Fee', 'DINH_KY', NULL), "
                + "(2, 'WF2-BULK', 'Bulk Water Service', 'DINH_KY', NULL), "
                + "(3, 'CLEAN', 'Cleaning', 'DINH_KY', NULL)");
        service = new FeeCategoryService(new FeeCategoryRepository(new NamedParameterJdbcTemplate(dataSource)));
    }

    @Test
    void findsAnExactCategoryCode() {
        assertThat(service.list("WF1")).extracting("code").containsExactly("WF1");
    }

    @Test
    void findsPartialCategoryCodes() {
        assertThat(service.list("WF")).extracting("code").containsExactly("WF1", "WF2-BULK");
    }

    @Test
    void findsCategoryNames() {
        assertThat(service.list("water")).extracting("code").containsExactly("WF1", "WF2-BULK");
    }

    @Test
    void searchesWithoutCaseSensitivity() {
        assertThat(service.list("wF1")).extracting("code").containsExactly("WF1");
    }

    @Test
    void emptyKeywordReturnsAllCategories() {
        assertThat(service.list("   ")).hasSize(3);
    }

    @Test
    void trimsKeywordWhitespace() {
        assertThat(service.list("  WF1  ")).extracting("code").containsExactly("WF1");
    }

    @Test
    void noMatchesReturnsAnEmptyList() {
        assertThat(service.list("not-present")).isEmpty();
    }

    @Test
    void treatsSqlWildcardsAsLiteralKeywordCharacters() {
        assertThat(service.list("WF_")).isEmpty();
        assertThat(service.list("WF%")).isEmpty();
    }
}

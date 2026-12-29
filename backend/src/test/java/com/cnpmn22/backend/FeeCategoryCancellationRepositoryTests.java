package com.cnpmn22.backend;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.core.namedparam.NamedParameterJdbcTemplate;
import org.springframework.jdbc.datasource.DriverManagerDataSource;
import com.cnpmn22.backend.repository.FeeCategoryRepository;
import static org.assertj.core.api.Assertions.assertThat;

class FeeCategoryCancellationRepositoryTests {
    private JdbcTemplate jdbc;
    private FeeCategoryRepository repository;

    @BeforeEach
    void setUp() {
        var dataSource = new DriverManagerDataSource(
                "jdbc:h2:mem:fee_category_cancel;MODE=MySQL;DB_CLOSE_DELAY=-1", "sa", "");
        jdbc = new JdbcTemplate(dataSource);
        jdbc.execute("DROP TABLE IF EXISTS KHOAN_PHAI_NOP");
        jdbc.execute("DROP TABLE IF EXISTS AP_DUNG_PHI");
        jdbc.execute("DROP TABLE IF EXISTS CAU_HINH_PHI");
        jdbc.execute("DROP TABLE IF EXISTS LOAI_KHOAN_THU");
        jdbc.execute("""
                CREATE TABLE LOAI_KHOAN_THU (
                  id_loai_thu BIGINT PRIMARY KEY, ma_loai VARCHAR(30), ten_loai VARCHAR(120),
                  nhom_khoan_thu VARCHAR(30), mo_ta VARCHAR(500), trang_thai VARCHAR(20) DEFAULT 'HOAT_DONG',
                  ly_do_huy VARCHAR(500), huy_luc TIMESTAMP
                )
                """);
        jdbc.execute("CREATE TABLE CAU_HINH_PHI (id_cau_hinh BIGINT PRIMARY KEY, id_loai_thu BIGINT)");
        jdbc.execute("CREATE TABLE AP_DUNG_PHI (id_ap_dung BIGINT PRIMARY KEY, id_cau_hinh BIGINT)");
        jdbc.execute("CREATE TABLE KHOAN_PHAI_NOP (id_khoan_nop BIGINT PRIMARY KEY, id_ap_dung BIGINT)");
        jdbc.update("INSERT INTO LOAI_KHOAN_THU(id_loai_thu,ma_loai,ten_loai,nhom_khoan_thu) "
                + "VALUES (1,'TEST-VOID','Khoản thu thử','DINH_KY')");
        jdbc.update("INSERT INTO CAU_HINH_PHI VALUES (10,1)");
        jdbc.update("INSERT INTO AP_DUNG_PHI VALUES (20,10)");
        repository = new FeeCategoryRepository(new NamedParameterJdbcTemplate(dataSource));
    }

    @Test
    void cancellationKeepsExistingPayablesAndConfiguration() {
        jdbc.update("INSERT INTO KHOAN_PHAI_NOP VALUES (30,20)");

        assertThat(repository.cancel(1, "Ngừng áp dụng từ kỳ sau")).isEqualTo(1);
        assertThat(jdbc.queryForObject("SELECT COUNT(*) FROM KHOAN_PHAI_NOP WHERE id_khoan_nop=30", Integer.class))
                .isEqualTo(1);
        assertThat(jdbc.queryForObject("SELECT trang_thai FROM LOAI_KHOAN_THU WHERE id_loai_thu=1", String.class))
                .isEqualTo("DA_HUY");
    }

    @Test
    void persistsCancellationReasonAndStatusWithoutDeletingConfiguration() {
        assertThat(repository.cancel(1, "Tạo nhầm")).isEqualTo(1);
        var cancelled = repository.findById(1).orElseThrow();
        assertThat(cancelled.status()).isEqualTo("DA_HUY");
        assertThat(cancelled.cancellationReason()).isEqualTo("Tạo nhầm");
        assertThat(cancelled.cancelledAt()).isNotNull();
        assertThat(jdbc.queryForObject("SELECT COUNT(*) FROM CAU_HINH_PHI WHERE id_cau_hinh=10", Integer.class))
                .isEqualTo(1);
    }
}

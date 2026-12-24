package com.cnpmn22.backend.repository;

import java.util.List;
import java.util.Optional;
import java.util.ArrayList;
import java.time.LocalDate;
import java.math.BigDecimal;

import org.springframework.jdbc.core.RowCallbackHandler;

import org.springframework.jdbc.core.RowMapper;
import org.springframework.jdbc.core.namedparam.MapSqlParameterSource;
import org.springframework.jdbc.core.namedparam.NamedParameterJdbcTemplate;
import org.springframework.jdbc.support.GeneratedKeyHolder;
import org.springframework.jdbc.support.KeyHolder;
import org.springframework.stereotype.Repository;

import com.cnpmn22.backend.dto.FeeCategoryResponse;
import com.cnpmn22.backend.dto.FeeConfigurationResponse;
import com.cnpmn22.backend.dto.FeeTierResponse;
import com.cnpmn22.backend.dto.FeeConfigurationRequest;
import com.cnpmn22.backend.dto.FeeTierRequest;

@Repository
public class FeeCategoryRepository {
    private static final RowMapper<FeeCategoryResponse> ROW_MAPPER = (rs, row) -> new FeeCategoryResponse(
            rs.getLong("id_loai_thu"), rs.getString("ma_loai"), rs.getString("ten_loai"),
            rs.getString("nhom_khoan_thu"), rs.getString("mo_ta"));
    private final NamedParameterJdbcTemplate jdbc;

    public FeeCategoryRepository(NamedParameterJdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    public List<FeeCategoryResponse> findAll() {
        return jdbc.query("SELECT id_loai_thu, ma_loai, ten_loai, nhom_khoan_thu, mo_ta "
                + "FROM LOAI_KHOAN_THU ORDER BY id_loai_thu", ROW_MAPPER);
    }

<<<<<<< HEAD
    public List<FeeCategoryResponse> findActiveVoluntaryCategories(LocalDate today) {
        return jdbc.query("""
                SELECT l.id_loai_thu, l.ma_loai, l.ten_loai, l.nhom_khoan_thu, l.mo_ta
                FROM LOAI_KHOAN_THU l
                WHERE l.nhom_khoan_thu = 'TU_NGUYEN'
                  AND EXISTS (
                    SELECT 1 FROM CAU_HINH_PHI c
                    WHERE c.id_loai_thu = l.id_loai_thu
                      AND c.cach_tinh IN ('SO_TIEN_TU_NGUYEN', 'SO_TIEN_CO_DINH')
                      AND c.tu_ngay <= :today
                      AND COALESCE(c.den_ngay, (
                        SELECT MIN(next_config.tu_ngay) FROM CAU_HINH_PHI next_config
                        WHERE next_config.id_loai_thu = c.id_loai_thu
                          AND next_config.tu_ngay > c.tu_ngay
                      ), DATE '9999-12-31') > :today
                  )
                ORDER BY l.id_loai_thu
                """, new MapSqlParameterSource("today", today), ROW_MAPPER);
=======
    public List<FeeCategoryResponse> findAll(String keyword) {
        if (keyword == null || keyword.isBlank()) return findAll();

        String escapedKeyword = keyword.replace("!", "!!").replace("%", "!%").replace("_", "!_");
        String pattern = "%" + escapedKeyword + "%";
        return jdbc.query("SELECT id_loai_thu, ma_loai, ten_loai, nhom_khoan_thu, mo_ta "
                        + "FROM LOAI_KHOAN_THU "
                        + "WHERE LOWER(ma_loai) LIKE LOWER(:pattern) ESCAPE '!' "
                        + "OR LOWER(ten_loai) LIKE LOWER(:pattern) ESCAPE '!' "
                        + "ORDER BY id_loai_thu",
                new MapSqlParameterSource("pattern", pattern), ROW_MAPPER);
>>>>>>> origin/develop
    }

    public Optional<FeeCategoryResponse> findById(long id) {
        return jdbc.query("SELECT id_loai_thu, ma_loai, ten_loai, nhom_khoan_thu, mo_ta "
                        + "FROM LOAI_KHOAN_THU WHERE id_loai_thu = :id",
                new MapSqlParameterSource("id", id),
                rs -> rs.next() ? Optional.of(ROW_MAPPER.mapRow(rs, 0)) : Optional.empty());
    }

    public boolean existsByCode(String code) {
        Integer count = jdbc.queryForObject("SELECT COUNT(*) FROM LOAI_KHOAN_THU WHERE ma_loai = :code",
                new MapSqlParameterSource("code", code), Integer.class);
        return count != null && count > 0;
    }

    public long insert(String code, String name, String group, String description) {
        KeyHolder keyHolder = new GeneratedKeyHolder();
        jdbc.update("INSERT INTO LOAI_KHOAN_THU(ma_loai, ten_loai, nhom_khoan_thu, mo_ta) "
                        + "VALUES (:code, :name, :feeGroup, :description)",
                new MapSqlParameterSource().addValue("code", code).addValue("name", name)
                        .addValue("feeGroup", group).addValue("description", description),
                keyHolder, new String[] { "id_loai_thu" });
        Number key = keyHolder.getKey();
        if (key == null) {
            throw new IllegalStateException("Không lấy được mã khoản thu vừa tạo");
        }
        return key.longValue();
    }

    public int update(long id, String name, String group, String description) {
        return jdbc.update("UPDATE LOAI_KHOAN_THU SET ten_loai = :name, nhom_khoan_thu = :feeGroup, "
                        + "mo_ta = :description WHERE id_loai_thu = :id",
                new MapSqlParameterSource().addValue("id", id).addValue("name", name)
                        .addValue("feeGroup", group).addValue("description", description));
    }

    public RegistrationTarget registrationTarget(long categoryId, long configurationId, long periodId) {
        return jdbc.query("""
                SELECT l.nhom_khoan_thu, c.cach_tinh, c.don_gia, c.tu_ngay, c.den_ngay,
                       k.tu_ngay AS period_start, k.den_ngay AS period_end, k.han_nop, k.chot_luc
                FROM LOAI_KHOAN_THU l JOIN CAU_HINH_PHI c ON c.id_loai_thu = l.id_loai_thu
                JOIN KY_THU k ON k.id_ky_thu = :periodId
                WHERE l.id_loai_thu = :categoryId AND c.id_cau_hinh = :configurationId
                """, new MapSqlParameterSource().addValue("categoryId", categoryId)
                .addValue("configurationId", configurationId).addValue("periodId", periodId), rs -> {
                    if (!rs.next()) return null;
                    return new RegistrationTarget(rs.getString("nhom_khoan_thu"), rs.getString("cach_tinh"),
                            rs.getBigDecimal("don_gia"), rs.getDate("tu_ngay").toLocalDate(),
                            rs.getDate("den_ngay") == null ? null : rs.getDate("den_ngay").toLocalDate(),
                            rs.getDate("period_start").toLocalDate(), rs.getDate("period_end").toLocalDate(),
                            rs.getDate("han_nop").toLocalDate(), rs.getTimestamp("chot_luc") != null);
                });
    }

    public boolean residentCanAccess(long accountId, long apartmentId) {
        Integer count = jdbc.queryForObject("""
                SELECT COUNT(*) FROM QUYEN_CAN_HO WHERE id_tai_khoan = :accountId AND id_can_ho = :apartmentId
                  AND cap_luc <= CURRENT_TIMESTAMP AND (thu_hoi_luc IS NULL OR thu_hoi_luc > CURRENT_TIMESTAMP)
                """, new MapSqlParameterSource().addValue("accountId", accountId)
                .addValue("apartmentId", apartmentId), Integer.class);
        return count != null && count > 0;
    }

    public boolean apartmentExists(long apartmentId) {
        Integer count = jdbc.queryForObject("SELECT COUNT(*) FROM CAN_HO WHERE id_can_ho = :apartmentId",
                new MapSqlParameterSource("apartmentId", apartmentId), Integer.class);
        return count != null && count > 0;
    }

    public long register(long categoryId, long configurationId, long periodId, long apartmentId,
            BigDecimal amount, RegistrationTarget target) {
        KeyHolder applicationKey = new GeneratedKeyHolder();
        jdbc.update("""
                INSERT INTO AP_DUNG_PHI(id_cau_hinh, id_can_ho, tu_ngay, den_ngay)
                VALUES (:configurationId, :apartmentId, :startDate, :endDate)
                """, new MapSqlParameterSource().addValue("configurationId", configurationId)
                .addValue("apartmentId", apartmentId).addValue("startDate", target.periodStart())
                .addValue("endDate", target.periodEnd()), applicationKey, new String[] { "id_ap_dung" });
        Number applicationId = applicationKey.getKey();
        if (applicationId == null) throw new IllegalStateException("Không tạo được đăng ký khoản thu");

        KeyHolder payableKey = new GeneratedKeyHolder();
        jdbc.update("""
                INSERT INTO KHOAN_PHAI_NOP
                  (id_ap_dung, id_ky_thu, so_luong_chot, don_gia_chot, so_tien, nhom_thu_chot, can_cu_tinh_chot)
                VALUES (:applicationId, :periodId, 1, :amount, :amount, 'TU_NGUYEN', :basis)
                """, new MapSqlParameterSource().addValue("applicationId", applicationId.longValue())
                .addValue("periodId", periodId).addValue("amount", amount)
                .addValue("basis", "{\"loai\":\"TU_NGUYEN\",\"id_loai_thu\":" + categoryId
                        + ",\"id_cau_hinh\":" + configurationId + "}"),
                payableKey, new String[] { "id_khoan_nop" });
        Number payableId = payableKey.getKey();
        if (payableId == null) throw new IllegalStateException("Không tạo được khoản phải nộp");
        return payableId.longValue();
    }

    public boolean hasRegistration(long configurationId, long periodId, long apartmentId) {
        Integer count = jdbc.queryForObject("""
                SELECT COUNT(*) FROM KHOAN_PHAI_NOP k JOIN AP_DUNG_PHI a ON a.id_ap_dung = k.id_ap_dung
                WHERE a.id_cau_hinh = :configurationId AND a.id_can_ho = :apartmentId AND k.id_ky_thu = :periodId
                """, new MapSqlParameterSource().addValue("configurationId", configurationId)
                .addValue("apartmentId", apartmentId).addValue("periodId", periodId), Integer.class);
        return count != null && count > 0;
    }

    public void logVoluntaryRegistration(long actorAccountId, long payableId, long categoryId,
            long configurationId, long periodId, long apartmentId, BigDecimal amount, boolean staffRecorded) {
        jdbc.update("""
                INSERT INTO NHAT_KY_HE_THONG
                  (id_tai_khoan, hanh_dong, loai_doi_tuong, ma_doi_tuong, du_lieu_sau, thoi_diem)
                VALUES (:actorId, :action, 'KHOAN_PHAI_NOP', :payableId,
                        JSON_OBJECT('id_loai_thu', :categoryId, 'id_cau_hinh', :configurationId,
                                    'id_ky_thu', :periodId, 'id_can_ho', :apartmentId,
                                    'so_tien', :amount), CURRENT_TIMESTAMP)
                """, new MapSqlParameterSource().addValue("actorId", actorAccountId)
                .addValue("action", staffRecorded ? "GHI_NHAN_TU_NGUYEN_HO" : "DANG_KY_TU_NGUYEN")
                .addValue("payableId", Long.toString(payableId)).addValue("categoryId", categoryId)
                .addValue("configurationId", configurationId).addValue("periodId", periodId)
                .addValue("apartmentId", apartmentId).addValue("amount", amount));
    }

    public record RegistrationTarget(String feeGroup, String method, BigDecimal fixedAmount, LocalDate configStart,
            LocalDate configEnd, LocalDate periodStart, LocalDate periodEnd, LocalDate dueDate, boolean closed) {}

    public List<FeeConfigurationResponse> findConfigurations(long categoryId) {
        List<FeeConfigurationResponse> configurations = jdbc.query("""
                SELECT c.id_cau_hinh, c.phien_ban, c.don_gia, c.cach_tinh, c.che_do_bac_thang,
                       c.chu_ky, c.quy_tac_lam_tron, c.tu_ngay,
                       COALESCE(c.den_ngay, (SELECT MIN(next_config.tu_ngay)
                         FROM CAU_HINH_PHI next_config
                         WHERE next_config.id_loai_thu = c.id_loai_thu
                           AND next_config.tu_ngay > c.tu_ngay)) AS den_ngay
                FROM CAU_HINH_PHI c WHERE c.id_loai_thu = :id ORDER BY c.phien_ban DESC
                """, new MapSqlParameterSource("id", categoryId), (rs, row) -> {
                    java.sql.Date to = rs.getDate("den_ngay");
                    return new FeeConfigurationResponse(rs.getLong("id_cau_hinh"), rs.getInt("phien_ban"),
                            rs.getBigDecimal("don_gia"), rs.getString("cach_tinh"),
                            rs.getString("che_do_bac_thang"), rs.getString("chu_ky"),
                            rs.getString("quy_tac_lam_tron"), rs.getDate("tu_ngay").toLocalDate(),
                            to == null ? null : to.toLocalDate(), new ArrayList<>());
                });
        if (configurations.isEmpty()) return configurations;

        var tiersByConfiguration = new java.util.HashMap<Long, List<FeeTierResponse>>();
        jdbc.query("""
                SELECT id_cau_hinh, thu_tu, tu_muc, den_muc, don_gia
                FROM CAU_HINH_PHI_BAC_THANG
                WHERE id_cau_hinh IN (SELECT id_cau_hinh FROM CAU_HINH_PHI WHERE id_loai_thu = :id)
                ORDER BY id_cau_hinh, thu_tu
                """, new MapSqlParameterSource("id", categoryId), (RowCallbackHandler) rs -> {
                    long configId = rs.getLong("id_cau_hinh");
                    java.math.BigDecimal maximum = rs.getBigDecimal("den_muc");
                    tiersByConfiguration.computeIfAbsent(configId, ignored -> new ArrayList<>())
                            .add(new FeeTierResponse(rs.getInt("thu_tu"), rs.getBigDecimal("tu_muc"), maximum,
                                    rs.getBigDecimal("don_gia")));
                });
        return configurations.stream().map(config -> new FeeConfigurationResponse(config.id(), config.version(),
                config.unitPrice(), config.calculationMethod(), config.tierMode(), config.cycle(),
                config.roundingRule(), config.validFrom(), config.validTo(),
                tiersByConfiguration.getOrDefault(config.id(), List.of()))).toList();
    }

    public long createConfiguration(long categoryId, int version, FeeConfigurationRequest request) {
        KeyHolder keyHolder = new GeneratedKeyHolder();
        jdbc.update("""
                INSERT INTO CAU_HINH_PHI
                  (id_loai_thu, phien_ban, don_gia, cach_tinh, che_do_bac_thang,
                   chu_ky, quy_tac_lam_tron, tu_ngay, den_ngay)
                VALUES (:categoryId, :version, :unitPrice, :method, :tierMode,
                        :cycle, :rounding, :validFrom, :validTo)
                """, new MapSqlParameterSource().addValue("categoryId", categoryId)
                .addValue("version", version)
                .addValue("unitPrice", request.calculationMethod().equals("DIEN_TICH_BAC_THANG")
                        ? java.math.BigDecimal.ZERO : request.unitPrice())
                .addValue("method", request.calculationMethod()).addValue("tierMode", request.tierMode())
                .addValue("cycle", request.cycle()).addValue("rounding", request.roundingRule())
                .addValue("validFrom", request.validFrom()).addValue("validTo", request.validTo()),
                keyHolder, new String[] { "id_cau_hinh" });
        Number key = keyHolder.getKey();
        if (key == null) throw new IllegalStateException("Không lấy được mã cấu hình phí vừa tạo");
        long configurationId = key.longValue();

        List<FeeTierRequest> tiers = request.tiers() == null ? List.of() : request.tiers();
        for (int index = 0; index < tiers.size(); index++) {
            FeeTierRequest tier = tiers.get(index);
            jdbc.update("""
                    INSERT INTO CAU_HINH_PHI_BAC_THANG(id_cau_hinh, thu_tu, tu_muc, den_muc, don_gia)
                    VALUES (:configId, :order, :from, :to, :price)
                    """, new MapSqlParameterSource().addValue("configId", configurationId)
                    .addValue("order", index + 1).addValue("from", tier.from())
                    .addValue("to", tier.to()).addValue("price", tier.unitPrice()));
        }
        return configurationId;
    }

    public Integer nextConfigurationVersion(long categoryId) {
        Integer version = jdbc.queryForObject("SELECT COALESCE(MAX(phien_ban), 0) + 1 "
                + "FROM CAU_HINH_PHI WHERE id_loai_thu = :id",
                new MapSqlParameterSource("id", categoryId), Integer.class);
        return version;
    }

    public LocalDate latestConfigurationStart(long categoryId) {
        return jdbc.query("SELECT tu_ngay FROM CAU_HINH_PHI WHERE id_loai_thu = :id "
                        + "ORDER BY phien_ban DESC LIMIT 1",
                new MapSqlParameterSource("id", categoryId), rs ->
                        rs.next() ? rs.getDate(1).toLocalDate() : null);
    }

    public void applyConfigurationToExistingApartments(long categoryId, long newConfigurationId,
            LocalDate effectiveFrom, LocalDate validTo) {
        List<Long> applications = jdbc.query("""
                SELECT a.id_ap_dung
                FROM AP_DUNG_PHI a
                JOIN CAU_HINH_PHI c ON c.id_cau_hinh = a.id_cau_hinh
                WHERE c.id_loai_thu = :categoryId
                  AND c.id_cau_hinh <> :newConfigurationId
                  AND c.tu_ngay < :effectiveFrom
                  AND (c.den_ngay IS NULL OR c.den_ngay >= :effectiveFrom)
                  AND a.tu_ngay < :effectiveFrom
                  AND (a.den_ngay IS NULL OR a.den_ngay > :effectiveFrom)
                """, new MapSqlParameterSource().addValue("categoryId", categoryId)
                .addValue("newConfigurationId", newConfigurationId).addValue("effectiveFrom", effectiveFrom),
                (rs, row) -> rs.getLong(1));

        List<Long> apartments = new ArrayList<>();
        for (Long applicationId : applications) {
            Long apartmentId = jdbc.queryForObject("SELECT id_can_ho FROM AP_DUNG_PHI WHERE id_ap_dung = :id",
                    new MapSqlParameterSource("id", applicationId), Long.class);
            if (apartmentId != null && !apartments.contains(apartmentId)) apartments.add(apartmentId);
            jdbc.update("UPDATE AP_DUNG_PHI SET den_ngay = :effectiveFrom "
                            + "WHERE id_ap_dung = :id AND tu_ngay < :effectiveFrom",
                    new MapSqlParameterSource().addValue("id", applicationId).addValue("effectiveFrom", effectiveFrom));
        }
        for (Long apartmentId : apartments) {
            jdbc.update("INSERT INTO AP_DUNG_PHI(id_cau_hinh, id_can_ho, tu_ngay, den_ngay) "
                            + "VALUES (:configId, :apartmentId, :effectiveFrom, :validTo)",
                    new MapSqlParameterSource().addValue("configId", newConfigurationId)
                            .addValue("apartmentId", apartmentId).addValue("effectiveFrom", effectiveFrom)
                            .addValue("validTo", validTo));
        }
    }
}

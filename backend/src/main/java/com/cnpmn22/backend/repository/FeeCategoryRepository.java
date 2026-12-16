package com.cnpmn22.backend.repository;

import java.util.List;
import java.util.Optional;
import java.util.ArrayList;
import java.time.LocalDate;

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

    public List<FeeConfigurationResponse> findConfigurations(long categoryId) {
        List<FeeConfigurationResponse> configurations = jdbc.query("""
                SELECT id_cau_hinh, phien_ban, don_gia, cach_tinh, che_do_bac_thang,
                       chu_ky, quy_tac_lam_tron, tu_ngay, den_ngay
                FROM CAU_HINH_PHI WHERE id_loai_thu = :id ORDER BY phien_ban DESC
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

    public void closePreviousConfiguration(long categoryId, LocalDate effectiveFrom) {
        jdbc.update("UPDATE CAU_HINH_PHI SET den_ngay = :validFrom "
                        + "WHERE id_loai_thu = :id AND den_ngay IS NULL AND tu_ngay < :validFrom",
                new MapSqlParameterSource().addValue("id", categoryId).addValue("validFrom", effectiveFrom));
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

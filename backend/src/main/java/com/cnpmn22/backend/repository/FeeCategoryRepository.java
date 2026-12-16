package com.cnpmn22.backend.repository;

import java.util.List;
import java.util.Optional;
import java.util.ArrayList;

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
}

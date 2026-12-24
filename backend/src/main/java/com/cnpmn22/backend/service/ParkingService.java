package com.cnpmn22.backend.service;

import java.sql.Date;
import java.time.LocalDate;
import java.util.List;
import java.util.Map;

import org.springframework.dao.DataAccessException;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.namedparam.MapSqlParameterSource;
import org.springframework.jdbc.core.namedparam.NamedParameterJdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

@Service
public class ParkingService {
    private static final String REGISTRATIONS = """
            SELECT d.id_dang_ky AS id, c.id_can_ho AS apartmentId, c.ma_can_ho AS apartmentCode,
                   t.ten_toa AS buildingName,
                   (SELECT n.ho_ten FROM HO_GIA_DINH h
                      JOIN THANH_VIEN_HO v ON v.id_ho = h.id_ho AND v.la_chu_ho = 1
                      JOIN CA_NHAN n ON n.id_ca_nhan = v.id_ca_nhan
                     WHERE h.id_can_ho = c.id_can_ho
                       AND v.tu_ngay <= CURRENT_DATE AND (v.den_ngay IS NULL OR v.den_ngay > CURRENT_DATE)
                     ORDER BY v.tu_ngay DESC LIMIT 1) AS householdHead,
                   x.id_phuong_tien AS vehicleId, l.id_loai_xe AS vehicleTypeId,
                   l.ma_loai_xe AS vehicleTypeCode, l.ten_loai_xe AS vehicleTypeName,
                   x.bien_so AS plate, x.mo_ta AS description,
                   d.tu_ngay AS startDate, d.den_ngay AS endDate
              FROM DANG_KY_GUI_XE d
              JOIN CAN_HO c ON c.id_can_ho = d.id_can_ho
              JOIN TOA_NHA t ON t.id_toa = c.id_toa
              JOIN PHUONG_TIEN x ON x.id_phuong_tien = d.id_phuong_tien
              JOIN LOAI_XE l ON l.id_loai_xe = x.id_loai_xe
            """;
    // A registration with a future end date is still active.
    private static final String ACTIVE = "(d.den_ngay IS NULL OR d.den_ngay > CURRENT_DATE)";
    private static final String CURRENT_PRICE = """
            (SELECT p.don_gia FROM CAU_HINH_PHI p WHERE p.id_loai_thu = l.id_loai_thu
               AND p.tu_ngay <= CURRENT_DATE AND (p.den_ngay IS NULL OR p.den_ngay > CURRENT_DATE)
             ORDER BY p.phien_ban DESC LIMIT 1)
            """;

    private final NamedParameterJdbcTemplate jdbc;

    public ParkingService(NamedParameterJdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    public List<Map<String, Object>> vehicleTypes() {
        return jdbc.queryForList("SELECT l.id_loai_xe AS id, l.ma_loai_xe AS code, l.ten_loai_xe AS name, "
                + CURRENT_PRICE + " AS unitPrice FROM LOAI_XE l ORDER BY l.id_loai_xe", Map.of());
    }

    public List<Map<String, Object>> registrations(String status, Long vehicleTypeId, String keyword) {
        var params = new MapSqlParameterSource();
        var sql = new StringBuilder(REGISTRATIONS).append(" WHERE 1 = 1");
        if ("ACTIVE".equalsIgnoreCase(status)) sql.append(" AND ").append(ACTIVE);
        else if ("ENDED".equalsIgnoreCase(status)) sql.append(" AND NOT ").append(ACTIVE);
        else if (!"ALL".equalsIgnoreCase(status)) throw bad("status phải là ACTIVE, ENDED hoặc ALL");
        if (vehicleTypeId != null) {
            sql.append(" AND l.id_loai_xe = :typeId");
            params.addValue("typeId", vehicleTypeId);
        }
        if (keyword != null && !keyword.isBlank()) {
            sql.append(" AND (LOWER(x.bien_so) LIKE :q OR LOWER(c.ma_can_ho) LIKE :q)");
            params.addValue("q", "%" + keyword.trim().toLowerCase() + "%");
        }
        sql.append(" ORDER BY d.tu_ngay DESC, d.id_dang_ky DESC");
        return jdbc.queryForList(sql.toString(), params);
    }

    /** Estimated monthly parking fee per apartment and vehicle type, at current prices. */
    public List<Map<String, Object>> feeSummary() {
        return jdbc.queryForList("SELECT c.id_can_ho AS apartmentId, c.ma_can_ho AS apartmentCode, "
                + "l.ma_loai_xe AS vehicleTypeCode, COUNT(*) AS vehicleCount, "
                + "COUNT(*) * " + CURRENT_PRICE + " AS monthlyFee "
                + "FROM DANG_KY_GUI_XE d JOIN CAN_HO c ON c.id_can_ho = d.id_can_ho "
                + "JOIN PHUONG_TIEN x ON x.id_phuong_tien = d.id_phuong_tien "
                + "JOIN LOAI_XE l ON l.id_loai_xe = x.id_loai_xe "
                + "WHERE d.tu_ngay <= CURRENT_DATE AND " + ACTIVE
                + " GROUP BY c.id_can_ho, c.ma_can_ho, l.id_loai_xe, l.ma_loai_xe, l.id_loai_thu "
                + "ORDER BY c.ma_can_ho, l.ma_loai_xe", Map.of());
    }

    @Transactional
    public Map<String, Object> register(long apartmentId, long vehicleTypeId, String rawPlate,
            String description, LocalDate startDate) {
        // Same normalisation as the bi_phuong_tien trigger.
        String plate = rawPlate.trim().toUpperCase().replaceAll("[ .\\-]", "");
        if (plate.length() < 4 || plate.length() > 20) throw bad("Biển số phải có từ 4 đến 20 ký tự");
        var params = new MapSqlParameterSource("plate", plate).addValue("apartmentId", apartmentId)
                .addValue("typeId", vehicleTypeId).addValue("description", description)
                .addValue("startDate", Date.valueOf(startDate));
        try {
            var found = jdbc.queryForList(
                    "SELECT id_phuong_tien AS id, id_loai_xe AS typeId FROM PHUONG_TIEN WHERE bien_so = :plate FOR UPDATE",
                    params);
            if (found.isEmpty()) {
                jdbc.update("INSERT INTO PHUONG_TIEN(id_loai_xe, bien_so, mo_ta) "
                        + "VALUES (:typeId, :plate, :description)", params);
            } else if (((Number) found.get(0).get("typeId")).longValue() != vehicleTypeId) {
                throw conflict("Biển số đã tồn tại với loại xe khác");
            }
            params.addValue("vehicleId", jdbc.queryForObject(
                    "SELECT id_phuong_tien FROM PHUONG_TIEN WHERE bien_so = :plate", params, Long.class));
            // The database trigger rejects overlapping registrations and already billed periods.
            jdbc.update("INSERT INTO DANG_KY_GUI_XE(id_can_ho, id_phuong_tien, tu_ngay) "
                    + "VALUES (:apartmentId, :vehicleId, :startDate)", params);
            return one(jdbc.queryForObject("SELECT id_dang_ky FROM DANG_KY_GUI_XE "
                    + "WHERE id_phuong_tien = :vehicleId AND tu_ngay = :startDate", params, Long.class));
        } catch (DataAccessException error) {
            throw conflict(error.getMostSpecificCause().getMessage());
        }
    }

    @Transactional
    public Map<String, Object> end(long id, LocalDate endDate) {
        var current = one(id);
        if (current.get("endDate") != null) throw conflict("Đăng ký đã có ngày kết thúc");
        if (!endDate.isAfter(((Date) current.get("startDate")).toLocalDate())) {
            throw bad("Ngày kết thúc phải sau ngày bắt đầu");
        }
        try {
            jdbc.update("UPDATE DANG_KY_GUI_XE SET den_ngay = :endDate WHERE id_dang_ky = :id",
                    new MapSqlParameterSource("id", id).addValue("endDate", Date.valueOf(endDate)));
        } catch (DataAccessException error) {
            throw conflict(error.getMostSpecificCause().getMessage());
        }
        return one(id);
    }
public List<Map<String, Object>> myRegistrations(long accountId, Long apartmentId) {
    var params = new MapSqlParameterSource("accountId", accountId);
    var sql = new StringBuilder(REGISTRATIONS)
            .append("""
                     JOIN QUYEN_CAN_HO q ON q.id_can_ho = c.id_can_ho
                    WHERE q.id_tai_khoan = :accountId
                      AND q.thu_hoi_luc IS NULL
                    """);
    if (apartmentId != null) {
        sql.append(" AND c.id_can_ho = :apartmentId");
        params.addValue("apartmentId", apartmentId);
    }
    sql.append(" ORDER BY d.tu_ngay DESC, d.id_dang_ky DESC");
    return jdbc.queryForList(sql.toString(), params);
}
    private Map<String, Object> one(long id) {
        var rows = jdbc.queryForList(REGISTRATIONS + " WHERE d.id_dang_ky = :id", Map.of("id", id));
        if (rows.isEmpty()) throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Không tìm thấy đăng ký gửi xe");
        return rows.get(0);
    }

    private static ResponseStatusException bad(String message) {
        return new ResponseStatusException(HttpStatus.BAD_REQUEST, message);
    }

    private static ResponseStatusException conflict(String message) {
        return new ResponseStatusException(HttpStatus.CONFLICT, message);
    }
}

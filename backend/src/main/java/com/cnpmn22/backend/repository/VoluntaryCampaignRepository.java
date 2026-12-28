package com.cnpmn22.backend.repository;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import org.springframework.jdbc.core.namedparam.MapSqlParameterSource;
import org.springframework.jdbc.core.namedparam.NamedParameterJdbcTemplate;
import org.springframework.stereotype.Repository;

@Repository
public class VoluntaryCampaignRepository {
    public record Campaign(String categoryId, String categoryCode, String categoryName, String configurationId,
            String periodId, String periodCode, String periodName, LocalDate dueDate, BigDecimal fixedAmount) {}

    private final NamedParameterJdbcTemplate jdbc;

    public VoluntaryCampaignRepository(NamedParameterJdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    /** Các đợt căn hộ còn đăng ký được. Điều kiện khớp với FeeCategoryService.registerVoluntary. */
    public List<Campaign> findOpen(long accountId, long apartmentId) {
        return jdbc.query("""
                SELECT l.id_loai_thu, l.ma_loai, l.ten_loai, c.id_cau_hinh, c.cach_tinh, c.don_gia,
                       k.id_ky_thu, k.ma_ky, k.ten_ky, k.han_nop
                FROM LOAI_KHOAN_THU l
                JOIN CAU_HINH_PHI c ON c.id_loai_thu = l.id_loai_thu
                JOIN KY_THU k ON k.tu_ngay >= c.tu_ngay
                             AND (c.den_ngay IS NULL OR k.den_ngay <= c.den_ngay)
                WHERE UPPER(l.nhom_khoan_thu) = 'TU_NGUYEN'
                  AND l.trang_thai = 'HOAT_DONG'
                  AND c.cach_tinh IN ('SO_TIEN_TU_NGUYEN', 'SO_TIEN_CO_DINH')
                  AND k.chot_luc IS NULL
                  AND k.han_nop >= CURRENT_DATE
                  AND NOT EXISTS (SELECT 1 FROM CAU_HINH_PHI n
                      WHERE n.id_loai_thu = c.id_loai_thu AND n.phien_ban > c.phien_ban
                        AND n.tu_ngay <= k.tu_ngay)
                  AND EXISTS (SELECT 1 FROM QUYEN_CAN_HO q
                      WHERE q.id_tai_khoan = :accountId AND q.id_can_ho = :apartmentId
                        AND q.cap_luc <= CURRENT_TIMESTAMP
                        AND (q.thu_hoi_luc IS NULL OR q.thu_hoi_luc > CURRENT_TIMESTAMP))
                  AND NOT EXISTS (SELECT 1 FROM KHOAN_PHAI_NOP p
                      JOIN AP_DUNG_PHI a ON a.id_ap_dung = p.id_ap_dung
                      JOIN CAU_HINH_PHI used ON used.id_cau_hinh = a.id_cau_hinh
                      WHERE a.id_can_ho = :apartmentId AND p.id_ky_thu = k.id_ky_thu
                        AND used.id_loai_thu = l.id_loai_thu)
                ORDER BY k.han_nop, l.ten_loai
                """, new MapSqlParameterSource("accountId", accountId).addValue("apartmentId", apartmentId),
                (rs, row) -> new Campaign(rs.getString("id_loai_thu"), rs.getString("ma_loai"),
                        rs.getString("ten_loai"), rs.getString("id_cau_hinh"), rs.getString("id_ky_thu"),
                        rs.getString("ma_ky"), rs.getString("ten_ky"), rs.getDate("han_nop").toLocalDate(),
                        "SO_TIEN_CO_DINH".equals(rs.getString("cach_tinh")) ? rs.getBigDecimal("don_gia") : null));
    }
}

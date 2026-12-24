package com.cnpmn22.backend.service;

import java.math.BigDecimal;
import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import com.cnpmn22.backend.dto.FeeObligationsResponse;
import com.cnpmn22.backend.repository.FeeObligationsRepository;
import com.cnpmn22.backend.repository.FeeObligationsRepository.ObligationRow;

@Service
public class FeeObligationsService {
    private final FeePeriodService feePeriodService;
    private final FeeObligationsRepository repository;

    public FeeObligationsService(FeePeriodService feePeriodService, FeeObligationsRepository repository) {
        this.feePeriodService = feePeriodService;
        this.repository = repository;
    }

    @Transactional(readOnly = true)
    public FeeObligationsResponse list(long periodId, Long buildingId) {
        if (periodId <= 0 || (buildingId != null && buildingId <= 0)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Mã kỳ thu hoặc tòa nhà không hợp lệ");
        }
        var period = feePeriodService.get(periodId);
        List<ObligationRow> rows = repository.findByPeriod(periodId, buildingId);
        List<FeeObligationsResponse.Obligation> obligations = rows.stream().map(row ->
                new FeeObligationsResponse.Obligation(row.payableId(), row.apartmentId(), row.apartmentCode(),
                        row.feeCode(), row.feeName(), row.quantity(), row.unitPrice(), row.amount(),
                        row.calculationBasis(), row.group(), row.paidAmount(), status(row))).toList();
        BigDecimal total = rows.stream().map(ObligationRow::amount).reduce(BigDecimal.ZERO, BigDecimal::add);
        return new FeeObligationsResponse(period.id(), period.code(), period.startDate(), period.dueDate(),
                total, obligations);
    }

    private static String status(ObligationRow row) {
        boolean hasPaid = row.paidAmount().signum() > 0;
        if ("TU_NGUYEN".equals(row.group())) {
            return hasPaid ? "DA_DONG_GOP" : "CHUA_NOP";
        }
        if (row.paidAmount().compareTo(row.amount()) >= 0) {
            return "DA_NOP_DU";
        }
        if (row.overdue()) {
            return "QUA_HAN";
        }
        return hasPaid ? "NOP_MOT_PHAN" : "CHUA_NOP";
    }
}

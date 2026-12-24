package com.cnpmn22.backend.service;

import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import com.cnpmn22.backend.dto.ResidentPayablesResponse;
import com.cnpmn22.backend.dto.ResidentPayablesResponse.ApartmentPayables;
import com.cnpmn22.backend.dto.ResidentPayablesResponse.FeePayable;
import com.cnpmn22.backend.dto.ResidentPayablesResponse.PeriodPayables;
import com.cnpmn22.backend.repository.ResidentPayablesRepository;
import com.cnpmn22.backend.repository.ResidentPayablesRepository.PayableRow;

@Service
public class ResidentPayablesService {
    private final ResidentPayablesRepository repository;

    public ResidentPayablesService(ResidentPayablesRepository repository) {
        this.repository = repository;
    }

    @Transactional(readOnly = true)
    public ResidentPayablesResponse list(long accountId, Long periodId) {
        if (accountId <= 0 || (periodId != null && periodId <= 0)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Mã tài khoản hoặc kỳ thu không hợp lệ");
        }

        Map<Long, List<PayableRow>> byApartment = new LinkedHashMap<>();
        repository.findForAccount(accountId, periodId)
                .forEach(row -> byApartment.computeIfAbsent(row.apartmentId(), ignored -> new ArrayList<>()).add(row));

        List<ApartmentPayables> apartments = byApartment.values().stream()
                .map(this::toApartmentPayables)
                .toList();
        BigDecimal total = apartments.stream().map(ApartmentPayables::totalAmount)
                .reduce(BigDecimal.ZERO, BigDecimal::add);
        return new ResidentPayablesResponse(total, apartments);
    }

    private ApartmentPayables toApartmentPayables(List<PayableRow> rows) {
        PayableRow first = rows.getFirst();
        Map<Long, List<PayableRow>> byPeriod = new LinkedHashMap<>();
        rows.forEach(row -> byPeriod.computeIfAbsent(row.periodId(), ignored -> new ArrayList<>()).add(row));

        List<PeriodPayables> periods = byPeriod.values().stream()
                .map(this::toPeriodPayables)
                .toList();
        BigDecimal total = periods.stream().map(PeriodPayables::totalAmount)
                .reduce(BigDecimal.ZERO, BigDecimal::add);
        BigDecimal paid = periods.stream().map(PeriodPayables::paidAmount).reduce(BigDecimal.ZERO, BigDecimal::add);
        BigDecimal remaining = periods.stream().map(PeriodPayables::remainingAmount)
                .reduce(BigDecimal.ZERO, BigDecimal::add);
        return new ApartmentPayables(first.apartmentId(), first.apartmentCode(), total, paid, remaining, periods);
    }

    private PeriodPayables toPeriodPayables(List<PayableRow> rows) {
        PayableRow first = rows.getFirst();
        List<FeePayable> fees = rows.stream().map(row -> new FeePayable(row.payableId(), row.feeCode(),
<<<<<<< HEAD
                row.feeName(), row.quantity(), row.unitPrice(), row.amount(), row.paidAmount(),
                remaining(row.amount(), row.paidAmount()), status(row.amount(), row.paidAmount()),
                row.calculationBasis())).toList();
        BigDecimal total = fees.stream().map(FeePayable::amount).reduce(BigDecimal.ZERO, BigDecimal::add);
        BigDecimal paid = fees.stream().map(FeePayable::paidAmount).reduce(BigDecimal.ZERO, BigDecimal::add);
        BigDecimal remaining = fees.stream().map(FeePayable::remainingAmount)
                .reduce(BigDecimal.ZERO, BigDecimal::add);
        return new PeriodPayables(first.periodId(), first.periodCode(), first.periodStart(), first.dueDate(),
                total, paid, remaining, fees);
    }

    private BigDecimal remaining(BigDecimal amount, BigDecimal paid) {
        return amount.subtract(paid).max(BigDecimal.ZERO);
    }

    private String status(BigDecimal amount, BigDecimal paid) {
        if (remaining(amount, paid).signum() == 0) return "DA_THANH_TOAN";
        return paid.signum() > 0 ? "THANH_TOAN_MOT_PHAN" : "CHUA_THANH_TOAN";
=======
                row.feeName(), row.quantity(), row.unitPrice(), row.amount(), row.calculationBasis(),
                row.categoryId(), row.configurationId(), row.group(), row.paidAmount(), status(row))).toList();
        BigDecimal total = fees.stream().map(FeePayable::amount).reduce(BigDecimal.ZERO, BigDecimal::add);
        return new PeriodPayables(first.periodId(), first.periodCode(), first.periodName(), first.periodStart(), first.dueDate(), total,
                fees);
>>>>>>> origin/develop
    }

    private static String status(PayableRow row) {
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

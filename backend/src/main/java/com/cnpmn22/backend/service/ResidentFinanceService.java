package com.cnpmn22.backend.service;

import com.cnpmn22.backend.repository.ResidentFinanceRepository;
import com.cnpmn22.backend.repository.ResidentFinanceRepository.Debt;
import com.cnpmn22.backend.repository.ResidentFinanceRepository.Filters;
import com.cnpmn22.backend.repository.ResidentFinanceRepository.HistoryStatus;
import com.cnpmn22.backend.repository.ResidentFinanceRepository.Payment;
import com.cnpmn22.backend.service.PropertyService.Page;
import com.cnpmn22.backend.service.PropertyService.Pagination;
import java.math.BigDecimal;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

@Service
public class ResidentFinanceService {
    public record DebtSummary(String apartmentCode, BigDecimal totalDebt, BigDecimal overdueDebt, List<Debt> debts) {}

    private final ResidentFinanceRepository finances;

    public ResidentFinanceService(ResidentFinanceRepository finances) {
        this.finances = finances;
    }

    @Transactional(readOnly = true)
    public DebtSummary debt(Filters filters, boolean overdueOnly) {
        String apartmentCode = checkApartment(filters);
        List<Debt> rows = finances.debts(filters, overdueOnly);
        BigDecimal total = BigDecimal.ZERO;
        BigDecimal overdue = BigDecimal.ZERO;
        for (Debt row : rows) {
            total = total.add(row.amount());
            if (row.daysOverdue() > 0) overdue = overdue.add(row.amount());
        }
        return new DebtSummary(apartmentCode, total, overdue, rows);
    }

    @Transactional(readOnly = true)
    public Page<Payment> history(Filters filters, HistoryStatus status, int page, int size) {
        checkApartment(filters);
        boolean extendedEvidence = status != HistoryStatus.CONFIRMED && finances.hasExtendedEvidence();
        long total = finances.paymentCount(filters, status, extendedEvidence);
        return new Page<>(finances.payments(filters, status, extendedEvidence, size, (page - 1) * size),
                new Pagination(page, size, total, (total + size - 1) / size));
    }

    private String checkApartment(Filters filters) {
        if (filters.apartmentId() == null) return null;
        return finances.apartmentCode(filters.apartmentId(), filters.accountId())
                .orElseThrow(() -> filters.accountId() == null
                        ? new ResponseStatusException(HttpStatus.NOT_FOUND, "Apartment not found")
                        : new ResponseStatusException(HttpStatus.FORBIDDEN, "Apartment access denied"));
    }
}

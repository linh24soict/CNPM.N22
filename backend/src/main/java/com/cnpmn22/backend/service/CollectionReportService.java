package com.cnpmn22.backend.service;

import java.math.BigDecimal;
import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import com.cnpmn22.backend.dto.CollectionReportResponse;
import com.cnpmn22.backend.repository.CollectionReportRepository;
import com.cnpmn22.backend.repository.CollectionReportRepository.ReportRow;

@Service
public class CollectionReportService {
    private final CollectionReportRepository repository;

    public CollectionReportService(CollectionReportRepository repository) {
        this.repository = repository;
    }

    @Transactional(readOnly = true)
    public CollectionReportResponse report(Long periodId, Long buildingId) {
        if ((periodId != null && periodId <= 0) || (buildingId != null && buildingId <= 0)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Mã kỳ thu hoặc tòa nhà không hợp lệ");
        }
        List<ReportRow> rows = repository.summarize(periodId, buildingId);
        BigDecimal receivable = sum(rows, ReportRow::receivableAmount);
        BigDecimal collected = sum(rows, ReportRow::collectedAmount);
        BigDecimal outstanding = sum(rows, ReportRow::outstandingAmount);
        List<CollectionReportResponse.PeriodSummary> periods = rows.stream().map(row ->
                new CollectionReportResponse.PeriodSummary(Long.toString(row.periodId()), row.periodCode(),
                        row.periodName(), Long.toString(row.buildingId()), row.buildingCode(), row.buildingName(),
                        row.apartmentCount(), row.receivableAmount(), row.collectedAmount(),
                        row.outstandingAmount())).toList();
        return new CollectionReportResponse(periodId == null ? null : periodId.toString(),
                buildingId == null ? null : buildingId.toString(), receivable, collected, outstanding, periods);
    }

    private BigDecimal sum(List<ReportRow> rows,
            java.util.function.Function<ReportRow, BigDecimal> getter) {
        return rows.stream().map(getter).reduce(BigDecimal.ZERO, BigDecimal::add);
    }
}

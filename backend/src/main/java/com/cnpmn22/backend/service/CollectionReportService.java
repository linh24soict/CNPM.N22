package com.cnpmn22.backend.service;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.Locale;
import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import com.cnpmn22.backend.dto.CollectionReportResponse;
import com.cnpmn22.backend.dto.CollectionReportItemResponse;
import com.cnpmn22.backend.repository.CollectionReportRepository;
import com.cnpmn22.backend.repository.CollectionReportRepository.ReportRow;
import com.cnpmn22.backend.repository.CollectionReportRepository.DetailedRow;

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

    @Transactional(readOnly = true)
    public List<CollectionReportItemResponse> items(Long periodId, Long buildingId, Long feeTypeId,
            Long apartmentId, String keyword, String status) {
        if (invalidId(periodId) || invalidId(buildingId) || invalidId(feeTypeId) || invalidId(apartmentId)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Các mã lọc phải là số nguyên dương");
        }
        String normalizedKeyword = keyword == null ? null : keyword.trim();
        if (normalizedKeyword != null && normalizedKeyword.isEmpty()) normalizedKeyword = null;
        final String normalizedStatus = status == null || status.isBlank()
                ? null : status.trim().toUpperCase(Locale.ROOT);
        if (normalizedStatus != null && !List.of("DA_THANH_TOAN", "CON_NO_TRONG_HAN", "QUA_HAN")
                .contains(normalizedStatus)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Trạng thái công nợ không được hỗ trợ");
        }

        LocalDate asOfDate = LocalDate.now();
        return repository.findItems(periodId, buildingId, feeTypeId, apartmentId, normalizedKeyword).stream()
                .map(row -> toResponse(row, asOfDate))
                .filter(row -> normalizedStatus == null || normalizedStatus.equals(row.status()))
                .toList();
    }

    private boolean invalidId(Long id) {
        return id != null && id <= 0;
    }

    private CollectionReportItemResponse toResponse(DetailedRow row, LocalDate asOfDate) {
        BigDecimal outstanding = row.receivableAmount().subtract(row.collectedAmount()).max(BigDecimal.ZERO);
        String status;
        if (row.collectedAmount().compareTo(row.receivableAmount()) >= 0) {
            status = "DA_THANH_TOAN";
        } else if (!asOfDate.isAfter(row.dueDate())) {
            status = "CON_NO_TRONG_HAN";
        } else {
            status = "QUA_HAN";
        }
        return new CollectionReportItemResponse(Long.toString(row.payableId()), Long.toString(row.periodId()),
                row.periodCode(), row.periodName(), Long.toString(row.buildingId()), row.buildingCode(),
                row.buildingName(), Long.toString(row.apartmentId()), row.apartmentCode(),
                Long.toString(row.feeTypeId()), row.feeTypeName(), row.receivableAmount(), row.collectedAmount(),
                outstanding, row.dueDate(), status);
    }

    private BigDecimal sum(List<ReportRow> rows,
            java.util.function.Function<ReportRow, BigDecimal> getter) {
        return rows.stream().map(getter).reduce(BigDecimal.ZERO, BigDecimal::add);
    }
}

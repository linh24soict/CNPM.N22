package com.cnpmn22.backend;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.web.server.ResponseStatusException;

import com.cnpmn22.backend.repository.CollectionReportRepository;
import com.cnpmn22.backend.repository.CollectionReportRepository.ReportRow;
import com.cnpmn22.backend.repository.CollectionReportRepository.DetailedRow;
import com.cnpmn22.backend.service.CollectionReportService;

@ExtendWith(MockitoExtension.class)
class CollectionReportServiceTests {
    @Mock
    CollectionReportRepository repository;

    CollectionReportService service;

    @BeforeEach
    void setUp() {
        service = new CollectionReportService(repository);
    }

    @Test
    void aggregatesReceivableCollectedAndDebtAcrossBuildingsAndPeriods() {
        when(repository.summarize(null, null)).thenReturn(List.of(
                row(1, 10, "120000.00", "90000.00"),
                row(2, 11, "80000.00", "50000.00")));

        var report = service.report(null, null);

        assertThat(report.receivableAmount()).isEqualByComparingTo("200000.00");
        assertThat(report.collectedAmount()).isEqualByComparingTo("140000.00");
        assertThat(report.outstandingAmount()).isEqualByComparingTo("60000.00");
        assertThat(report.breakdown()).hasSize(2);
        assertThat(report.breakdown().getFirst().periodId()).isEqualTo("1");
        verify(repository).summarize(null, null);
    }

    @Test
    void forwardsPeriodAndBuildingFiltersAndReturnsScopedTotals() {
        when(repository.summarize(4L, 8L)).thenReturn(List.of(row(4, 8, "100.00", "40.00")));

        var report = service.report(4L, 8L);

        assertThat(report.periodId()).isEqualTo("4");
        assertThat(report.buildingId()).isEqualTo("8");
        assertThat(report.receivableAmount()).isEqualByComparingTo("100.00");
        assertThat(report.collectedAmount()).isEqualByComparingTo("40.00");
        assertThat(report.outstandingAmount()).isEqualByComparingTo("60.00");
        verify(repository).summarize(4L, 8L);
    }

    @Test
    void returnsZeroTotalsWhenNoPayablesMatchFilters() {
        when(repository.summarize(7L, null)).thenReturn(List.of());

        var report = service.report(7L, null);

        assertThat(report.receivableAmount()).isEqualByComparingTo(BigDecimal.ZERO);
        assertThat(report.collectedAmount()).isEqualByComparingTo(BigDecimal.ZERO);
        assertThat(report.outstandingAmount()).isEqualByComparingTo(BigDecimal.ZERO);
        assertThat(report.breakdown()).isEmpty();
    }

    @Test
    void rejectsNonPositiveFilterIds() {
        assertThatThrownBy(() -> service.report(0L, null))
                .isInstanceOf(ResponseStatusException.class);
        assertThatThrownBy(() -> service.report(null, -1L))
                .isInstanceOf(ResponseStatusException.class);
    }

    @Test
    void validatesAllDetailedFilterIdsAndStatus() {
        assertThatThrownBy(() -> service.items(0L, null, null, null, null, null))
                .isInstanceOf(ResponseStatusException.class);
        assertThatThrownBy(() -> service.items(null, -1L, null, null, null, null))
                .isInstanceOf(ResponseStatusException.class);
        assertThatThrownBy(() -> service.items(null, null, 0L, null, null, null))
                .isInstanceOf(ResponseStatusException.class);
        assertThatThrownBy(() -> service.items(null, null, null, -5L, null, null))
                .isInstanceOf(ResponseStatusException.class);
        assertThatThrownBy(() -> service.items(null, null, null, null, null, "UNKNOWN"))
                .isInstanceOf(ResponseStatusException.class);
    }

    @Test
    void forwardsNormalizedFiltersAndReturnsStringIds() {
        var row = detailedRow(301, "100.00", "40.00", LocalDate.now().plusDays(1));
        when(repository.findItems(31L, 7L, 900L, 101L, "A10")).thenReturn(List.of(row));

        var result = service.items(31L, 7L, 900L, 101L, "  A10  ", " con_no_trong_han ");

        assertThat(result).hasSize(1);
        assertThat(result.getFirst().payableId()).isEqualTo("301");
        assertThat(result.getFirst().apartmentId()).isEqualTo("101");
        assertThat(result.getFirst().outstandingAmount()).isEqualByComparingTo("60.00");
        assertThat(result.getFirst().status()).isEqualTo("CON_NO_TRONG_HAN");
        verify(repository).findItems(31L, 7L, 900L, 101L, "A10");
    }

    @Test
    void ignoresBlankKeyword() {
        when(repository.findItems(null, null, null, null, null)).thenReturn(List.of());

        assertThat(service.items(null, null, null, null, "  \t ", null)).isEmpty();

        verify(repository).findItems(null, null, null, null, null);
    }

    @Test
    void calculatesPaidOnTimeAndOverdueStatusesAndFiltersWithThoseSameValues() {
        LocalDate today = LocalDate.now();
        when(repository.findItems(null, null, null, null, null)).thenReturn(List.of(
                detailedRow(1, "100.00", "125.00", today.minusDays(2)),
                detailedRow(2, "100.00", "40.00", today),
                detailedRow(3, "100.00", "0.00", today.minusDays(1))));

        var all = service.items(null, null, null, null, null, null);
        var paid = service.items(null, null, null, null, null, "DA_THANH_TOAN");
        var currentDebt = service.items(null, null, null, null, null, "CON_NO_TRONG_HAN");
        var overdue = service.items(null, null, null, null, null, "QUA_HAN");

        assertThat(all).extracting("status").containsExactly("DA_THANH_TOAN", "CON_NO_TRONG_HAN", "QUA_HAN");
        assertThat(all.get(0).outstandingAmount()).isEqualByComparingTo(BigDecimal.ZERO);
        assertThat(paid).hasSize(1).allMatch(row -> row.payableId().equals("1"));
        assertThat(currentDebt).hasSize(1).allMatch(row -> row.payableId().equals("2"));
        assertThat(overdue).hasSize(1).allMatch(row -> row.payableId().equals("3"));
    }

    private ReportRow row(long periodId, long buildingId, String receivable, String collected) {
        BigDecimal due = new BigDecimal(receivable);
        BigDecimal paid = new BigDecimal(collected);
        return new ReportRow(periodId, "P" + periodId, "Period " + periodId,
                buildingId, "B" + buildingId, "Building " + buildingId, 2,
                due, paid, due.subtract(paid).max(BigDecimal.ZERO));
    }

    private DetailedRow detailedRow(long payableId, String receivable, String collected, LocalDate dueDate) {
        return new DetailedRow(payableId, 31, "P31", "Period 31", 7, "A", "Building A",
                101, "A101", 900, "Water", new BigDecimal(receivable), new BigDecimal(collected), dueDate);
    }
}

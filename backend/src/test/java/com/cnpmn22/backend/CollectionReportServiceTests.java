package com.cnpmn22.backend;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.math.BigDecimal;
import java.util.List;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.web.server.ResponseStatusException;

import com.cnpmn22.backend.repository.CollectionReportRepository;
import com.cnpmn22.backend.repository.CollectionReportRepository.ReportRow;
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

    private ReportRow row(long periodId, long buildingId, String receivable, String collected) {
        BigDecimal due = new BigDecimal(receivable);
        BigDecimal paid = new BigDecimal(collected);
        return new ReportRow(periodId, "P" + periodId, "Period " + periodId,
                buildingId, "B" + buildingId, "Building " + buildingId, 2,
                due, paid, due.subtract(paid).max(BigDecimal.ZERO));
    }
}

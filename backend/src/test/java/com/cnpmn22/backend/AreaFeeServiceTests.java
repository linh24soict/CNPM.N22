package com.cnpmn22.backend;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

import org.junit.jupiter.api.Test;

import tools.jackson.databind.ObjectMapper;

import com.cnpmn22.backend.repository.AreaFeeRepository;
import com.cnpmn22.backend.repository.AreaFeeRepository.Candidate;
import com.cnpmn22.backend.repository.AreaFeeRepository.Period;
import com.cnpmn22.backend.service.AreaFeeService;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.any;
import static org.mockito.Mockito.eq;
import static org.mockito.Mockito.isNull;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.when;

class AreaFeeServiceTests {
    private final AreaFeeRepository repository = mock(AreaFeeRepository.class);
    private final AreaFeeService service = new AreaFeeService(repository, mock(ObjectMapper.class));
    private final LocalDate start = LocalDate.of(2026, 12, 1);

    @Test
    void roundsToWholeDongWhenConfigured() {
        assertThat(preview("LAM_TRON_DONG").fees().getFirst().amount()).isEqualByComparingTo("3");
    }

    @Test
    void roundsToNearestThousandWhenConfigured() {
        assertThat(preview("LAM_TRON_NGHIN", new BigDecimal("456400")).fees().getFirst().amount())
                .isEqualByComparingTo("456000");
        assertThat(preview("LAM_TRON_NGHIN", new BigDecimal("456500")).fees().getFirst().amount())
                .isEqualByComparingTo("457000");
    }

    @Test
    void keepsAnExactWholeThousandUnchanged() {
        assertThat(preview("LAM_TRON_NGHIN", new BigDecimal("456000")).fees().getFirst().amount())
                .isEqualByComparingTo("456000");
    }

    @Test
    void fixedFeePreviewUsesOneUnitAndConfiguredAmount() {
        when(repository.findPeriod(9, false)).thenReturn(
                new Period(9, "TEST-2026-12", start, start.plusMonths(1), false));
        when(repository.findCandidates(9, start)).thenReturn(List.of(fixedFeeCandidate()));

        var line = service.preview(9).fees().getFirst();

        assertThat(line.quantity()).isEqualByComparingTo("1");
        assertThat(line.unitPrice()).isEqualByComparingTo("300000");
        assertThat(line.amount()).isEqualByComparingTo("300000");
    }

    @Test
    void fixedFeeGenerationCreatesPayableWithOneUnitAndConfiguredAmount() {
        Period period = new Period(9, "TEST-2026-12", start, start.plusMonths(1), false);
        Candidate candidate = fixedFeeCandidate();
        when(repository.findPeriod(9, true)).thenReturn(period);
        when(repository.findCandidates(9, start)).thenReturn(List.of(candidate));
        when(repository.lockActiveCategory(candidate.feeCategoryId())).thenReturn(true);
        when(repository.insertPayable(any(Candidate.class), eq(period), eq(BigDecimal.ONE),
                eq(new BigDecimal("300000")), eq(new BigDecimal("300000")), isNull()))
                .thenReturn(99L);

        var result = service.generate(9);

        assertThat(result.createdCount()).isEqualTo(1);
        assertThat(result.totalAmount()).isEqualByComparingTo("300000");
        assertThat(result.fees().getFirst().quantity()).isEqualByComparingTo("1");
        assertThat(result.fees().getFirst().amount()).isEqualByComparingTo("300000");
        assertThat(result.fees().getFirst().payableId()).isEqualTo(99L);
        verify(repository).insertPayable(any(Candidate.class), eq(period), eq(BigDecimal.ONE),
                eq(new BigDecimal("300000")), eq(new BigDecimal("300000")), isNull());
    }

    @Test
    void doesNotGeneratePayableForCategoryCancelledAfterCandidateLookup() {
        Period period = new Period(9, "TEST-2026-12", start, start.plusMonths(1), false);
        Candidate candidate = fixedFeeCandidate();
        when(repository.findPeriod(9, true)).thenReturn(period);
        when(repository.findCandidates(9, start)).thenReturn(List.of(candidate));
        when(repository.lockActiveCategory(candidate.feeCategoryId())).thenReturn(false);

        assertThatThrownBy(() -> service.generate(9)).hasMessageContaining("Khoản thu đã bị hủy");
        verify(repository, never()).insertPayable(any(Candidate.class), any(), any(), any(), any(), any());
    }

    @Test
    void keepsLegacyTwoDecimalRuleForExistingConfigurations() {
        assertThat(preview("LAM_TRON_2_SO").fees().getFirst().amount()).isEqualByComparingTo("2.56");
    }

    @Test
    void rejectsUnknownRoundingRuleInsteadOfSilentlyUsingTwoDecimals() {
        when(repository.findPeriod(9, false)).thenReturn(
                new Period(9, "TEST-2026-12", start, start.plusMonths(1), false));
        when(repository.findCandidates(9, start)).thenReturn(List.of(candidate("UNKNOWN")));

        assertThatThrownBy(() -> service.preview(9))
                .hasMessageContaining("Quy tắc làm tròn không hợp lệ");
    }

    private com.cnpmn22.backend.dto.AreaFeePreviewResponse preview(String roundingRule) {
        return preview(roundingRule, new BigDecimal("2.555"));
    }

    private com.cnpmn22.backend.dto.AreaFeePreviewResponse preview(String roundingRule, BigDecimal area) {
        when(repository.findPeriod(9, false)).thenReturn(
                new Period(9, "TEST-2026-12", start, start.plusMonths(1), false));
        when(repository.findCandidates(9, start)).thenReturn(List.of(candidate(roundingRule, area)));
        return service.preview(9);
    }

    private Candidate candidate(String roundingRule) {
        return candidate(roundingRule, new BigDecimal("2.555"));
    }

    private Candidate candidate(String roundingRule, BigDecimal area) {
        return new Candidate(10, 11, "A101", "VE_SINH", 13, 12, "DIEN_TICH", null,
                BigDecimal.ONE, roundingRule, "DINH_KY", area, List.of(), null);
    }

    private Candidate fixedFeeCandidate() {
        return new Candidate(10, 11, "A101", "WIFI", 13, 12, "CO_DINH", null,
                new BigDecimal("300000"), "LAM_TRON_DONG", "DINH_KY", new BigDecimal("65.5"), List.of(), null);
    }
}

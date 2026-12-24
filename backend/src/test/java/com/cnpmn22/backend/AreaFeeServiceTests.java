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
        return new Candidate(10, 11, "A101", "VE_SINH", 12, "DIEN_TICH", null,
                BigDecimal.ONE, roundingRule, "DINH_KY", area, List.of(), null);
    }
}

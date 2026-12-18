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
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

class AreaFeeServiceTests {
    private static final LocalDate PERIOD_START = LocalDate.of(2026, 1, 1);

    private final AreaFeeRepository repository = mock(AreaFeeRepository.class);
    private final AreaFeeService service = new AreaFeeService(repository, mock(ObjectMapper.class));

    @Test
    void roundsAreaFeesToWholeDongUsingHalfUp() {
        assertRoundedAmounts("LAM_TRON_DONG",
                List.of("1.49", "1.50", "1.51"),
                List.of("1", "2", "2"));
    }

    @Test
    void roundsAreaFeesToTwoDecimalPlacesUsingHalfUp() {
        assertRoundedAmounts("LAM_TRON_2_SO",
                List.of("1.234", "1.235", "1.236"),
                List.of("1.23", "1.24", "1.24"));
    }

    @Test
    void previewsOnlyCandidatesFromSelectedBuilding() {
        Period period = new Period(1, "TEST-2026-01", PERIOD_START, PERIOD_START.plusMonths(1), false);
        when(repository.findPeriod(1, false)).thenReturn(period);
        when(repository.findCandidates(1, PERIOD_START, 7L)).thenReturn(List.of());

        var preview = service.preview(1, 7L);

        assertThat(preview.fees()).isEmpty();
        verify(repository).findCandidates(1, PERIOD_START, 7L);
    }

    private void assertRoundedAmounts(String roundingRule, List<String> rawAmounts, List<String> expectedAmounts) {
        Period period = new Period(1, "TEST-2026-01", PERIOD_START, PERIOD_START.plusMonths(1), false);
        List<Candidate> candidates = java.util.stream.IntStream.range(0, rawAmounts.size())
                .mapToObj(index -> new Candidate(index + 1L, index + 1L, "A-" + (index + 1), "AREA_FEE",
                        index + 1L, "DIEN_TICH", null, new BigDecimal(rawAmounts.get(index)), roundingRule,
                        "QUAN_LY", BigDecimal.ONE, List.of(), null))
                .toList();
        when(repository.findPeriod(1, false)).thenReturn(period);
        when(repository.findCandidates(1, PERIOD_START)).thenReturn(candidates);

        var preview = service.preview(1);

        assertThat(preview.fees()).extracting(line -> line.amount())
                .containsExactlyElementsOf(expectedAmounts.stream().map(BigDecimal::new).toList());
        assertThat(preview.totalAmount()).isEqualByComparingTo(
                expectedAmounts.stream().map(BigDecimal::new).reduce(BigDecimal.ZERO, BigDecimal::add));
    }
}

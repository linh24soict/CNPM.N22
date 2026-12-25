package com.cnpmn22.backend;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

import org.junit.jupiter.api.Test;

import com.cnpmn22.backend.repository.ResidentPayablesRepository;
import com.cnpmn22.backend.repository.ResidentPayablesRepository.PayableRow;
import com.cnpmn22.backend.service.ResidentPayablesService;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

class ResidentPayablesServiceTests {
    private final ResidentPayablesRepository repository = mock(ResidentPayablesRepository.class);
    private final ResidentPayablesService service = new ResidentPayablesService(repository);

    @Test
    void derivesUnpaidPartialAndPaidStatusFromAllocationTotals() {
        LocalDate start = LocalDate.of(2026, 12, 1);
        when(repository.findForAccount(6, null)).thenReturn(List.of(
                row(101, "WI_FI", new BigDecimal("100.00"), BigDecimal.ZERO, start),
                row(102, "VE_SINH", new BigDecimal("100.00"), new BigDecimal("35.00"), start),
                row(103, "NUOC", new BigDecimal("100.00"), new BigDecimal("100.00"), start)));

        var result = service.list(6, null);
        var fees = result.apartments().getFirst().periods().getFirst().fees();

        assertThat(fees).extracting("status")
                .containsExactly("CHUA_NOP", "NOP_MOT_PHAN", "DA_NOP_DU");
        assertThat(fees).extracting("paidAmount")
                .containsExactly(BigDecimal.ZERO, new BigDecimal("35.00"), new BigDecimal("100.00"));
    }

    private PayableRow row(long payableId, String code, BigDecimal amount, BigDecimal paid, LocalDate start) {
        return new PayableRow(1L, "A101", 9L, "DEMO-2026-12", start, start.plusDays(14), payableId,
                code, code, BigDecimal.ONE, amount, amount, null, "Kỳ thu tháng 12", 2L, 3L, "BAT_BUOC", false, paid);
    }
}

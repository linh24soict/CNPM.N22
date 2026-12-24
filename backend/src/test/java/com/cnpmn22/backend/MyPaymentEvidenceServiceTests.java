package com.cnpmn22.backend;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;

import org.junit.jupiter.api.Test;
import org.springframework.web.server.ResponseStatusException;

import com.cnpmn22.backend.dto.PaymentEvidenceResponse;
import com.cnpmn22.backend.repository.PaymentReconciliationRepository;
import com.cnpmn22.backend.service.MyPaymentEvidenceService;

class MyPaymentEvidenceServiceTests {
    private final PaymentReconciliationRepository repository = mock(PaymentReconciliationRepository.class);
    private final MyPaymentEvidenceService service = new MyPaymentEvidenceService(repository);

    @Test
    void filtersByStatusAndHidesOtherEvidence() {
        var pending = new PaymentEvidenceResponse(1L, 2L, "A101", "TIEN_MAT", null, BigDecimal.TEN,
                "info", null, "CHO_DOI_SOAT", null, LocalDateTime.now());
        when(repository.findBySubmitter(5L)).thenReturn(List.of(pending));

        assertThat(service.list(5L, "cho_doi_soat")).containsExactly(pending);
        assertThat(service.list(5L, "BI_TU_CHOI")).isEmpty();
        assertThat(service.get(5L, 1L)).isEqualTo(pending);
        assertThatThrownBy(() -> service.get(5L, 99L)).isInstanceOf(ResponseStatusException.class);
        assertThatThrownBy(() -> service.list(5L, "X")).isInstanceOf(ResponseStatusException.class);
    }
}
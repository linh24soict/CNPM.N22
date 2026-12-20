package com.cnpmn22.backend;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;

import org.junit.jupiter.api.Test;

import com.cnpmn22.backend.dto.PaymentReconciliationRequest;
import com.cnpmn22.backend.repository.PaymentReconciliationRepository;
import com.cnpmn22.backend.repository.PaymentReconciliationRepository.Evidence;
import com.cnpmn22.backend.repository.PaymentReconciliationRepository.OutstandingPayable;
import com.cnpmn22.backend.repository.PaymentReconciliationRepository.Receipt;
import com.cnpmn22.backend.service.PaymentReconciliationService;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

class PaymentReconciliationServiceTests {
    private final PaymentReconciliationRepository repository = mock(PaymentReconciliationRepository.class);
    private final PaymentReconciliationService service = new PaymentReconciliationService(repository);

    @Test
    void confirmsOneTransferAllocatedAcrossMultiplePayablesAndIssuesReceipt() {
        var evidence = evidence();
        var allocations = List.of(new PaymentReconciliationRequest.Allocation(21L, new BigDecimal("100.00")),
                new PaymentReconciliationRequest.Allocation(22L, new BigDecimal("50.00")));
        var request = new PaymentReconciliationRequest(new BigDecimal("150.00"),
                LocalDateTime.now().minusMinutes(3), allocations);
        when(repository.findEvidenceForUpdate(7)).thenReturn(evidence);
        when(repository.lockOutstandingPayables(10, List.of(21L, 22L))).thenReturn(List.of(
                new OutstandingPayable(21, new BigDecimal("100.00"), BigDecimal.ZERO),
                new OutstandingPayable(22, new BigDecimal("80.00"), new BigDecimal("30.00"))));
        when(repository.paymentAlreadyExists("CHUYEN_KHOAN", "BANK-1001")).thenReturn(false);
        when(repository.insertPayment(10, 50, evidence, new BigDecimal("150.00"), request.receivedAt()))
                .thenReturn(90L);
        when(repository.insertReceipt(90)).thenReturn(new Receipt(91L, "PT-20261220-90"));
        when(repository.acceptEvidence(7, 90)).thenReturn(true);

        var response = service.confirm(7, request, 50);

        assertThat(response.paymentId()).isEqualTo(90L);
        assertThat(response.receiptNumber()).isEqualTo("PT-20261220-90");
        assertThat(response.allocations()).hasSize(2);
        verify(repository).insertAllocations(90, allocations);
        verify(repository).insertReceipt(90);
        verify(repository).acceptEvidence(7, 90);
    }

    @Test
    void refusesUnallocatedRemainderInsteadOfLosingReceivedMoney() {
        var request = new PaymentReconciliationRequest(new BigDecimal("150.00"),
                LocalDateTime.now().minusMinutes(1),
                List.of(new PaymentReconciliationRequest.Allocation(21L, new BigDecimal("100.00"))));
        when(repository.findEvidenceForUpdate(7)).thenReturn(evidence());

        assertThatThrownBy(() -> service.confirm(7, request, 50))
                .hasMessageContaining("Tổng phân bổ phải bằng số tiền thực nhận");
        verify(repository, never()).insertPayment(org.mockito.ArgumentMatchers.anyLong(),
                org.mockito.ArgumentMatchers.anyLong(), org.mockito.ArgumentMatchers.any(),
                org.mockito.ArgumentMatchers.any(), org.mockito.ArgumentMatchers.any());
    }

    @Test
    void rejectsAllocationAboveRemainingDebt() {
        var request = new PaymentReconciliationRequest(new BigDecimal("60.00"),
                LocalDateTime.now().minusMinutes(1),
                List.of(new PaymentReconciliationRequest.Allocation(21L, new BigDecimal("60.00"))));
        when(repository.findEvidenceForUpdate(7)).thenReturn(evidence());
        when(repository.lockOutstandingPayables(10, List.of(21L))).thenReturn(List.of(
                new OutstandingPayable(21, new BigDecimal("100.00"), new BigDecimal("50.00"))));

        assertThatThrownBy(() -> service.confirm(7, request, 50))
                .hasMessageContaining("vượt số dư");
        verify(repository, never()).insertPayment(org.mockito.ArgumentMatchers.anyLong(),
                org.mockito.ArgumentMatchers.anyLong(), org.mockito.ArgumentMatchers.any(),
                org.mockito.ArgumentMatchers.any(), org.mockito.ArgumentMatchers.any());
    }

    private Evidence evidence() {
        return new Evidence(7, 10, 60, null, "CHUYEN_KHOAN", "BANK-1001",
                new BigDecimal("150.00"), "CHO_DOI_SOAT", LocalDateTime.now().minusMinutes(5));
    }
}

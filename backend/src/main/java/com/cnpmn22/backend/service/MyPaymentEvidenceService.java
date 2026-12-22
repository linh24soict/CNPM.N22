package com.cnpmn22.backend.service;

import java.util.List;
import java.util.Locale;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import com.cnpmn22.backend.dto.PaymentEvidenceResponse;
import com.cnpmn22.backend.repository.PaymentReconciliationRepository;

@Service
public class MyPaymentEvidenceService {
    private static final List<String> STATUSES = List.of("CHO_DOI_SOAT", "DA_CHAP_NHAN", "BI_TU_CHOI");
    private final PaymentReconciliationRepository repository;

    public MyPaymentEvidenceService(PaymentReconciliationRepository repository) {
        this.repository = repository;
    }

    @Transactional(readOnly = true)
    public List<PaymentEvidenceResponse> list(long accountId, String status) {
        String wanted = status == null || status.isBlank() ? null : status.trim().toUpperCase(Locale.ROOT);
        if (wanted != null && !STATUSES.contains(wanted)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Invalid status");
        }
        return repository.findBySubmitter(accountId).stream()
                .filter(item -> wanted == null || wanted.equals(item.status()))
                .toList();
    }

    @Transactional(readOnly = true)
    public PaymentEvidenceResponse get(long accountId, long evidenceId) {
        return repository.findBySubmitter(accountId).stream()
                .filter(item -> item.evidenceId() == evidenceId)
                .findFirst()
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Payment evidence not found"));
    }
}
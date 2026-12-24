package com.cnpmn22.backend.service;

import java.math.BigDecimal;
import java.sql.SQLException;
import java.time.LocalDateTime;
import java.util.HashSet;
import java.util.List;
import java.util.Locale;

import org.springframework.http.HttpStatus;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.TransactionDefinition;
import org.springframework.transaction.support.TransactionTemplate;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import com.cnpmn22.backend.dto.PaymentEvidenceRequest;
import com.cnpmn22.backend.dto.PaymentEvidenceResponse;
import com.cnpmn22.backend.dto.PaymentReconciliationDetailResponse;
import com.cnpmn22.backend.dto.PaymentReconciliationRequest;
import com.cnpmn22.backend.dto.PaymentReconciliationResponse;
import com.cnpmn22.backend.dto.PaymentReconciliationResponse.AllocationResponse;
import com.cnpmn22.backend.repository.PaymentReconciliationRepository;
import com.cnpmn22.backend.repository.PaymentReconciliationRepository.Evidence;

@Service
public class PaymentReconciliationService {
    private static final List<String> SOURCES = List.of("CHUYEN_KHOAN", "TIEN_MAT", "VI_DIEN_TU");
    private static final int CONFIRM_MAX_ATTEMPTS = 3;
    private static final long[] CONFIRM_BACKOFF_MILLIS = {100L, 250L};
    private final PaymentReconciliationRepository repository;
    private final TransactionTemplate confirmationTransaction;

    @Autowired
    public PaymentReconciliationService(PaymentReconciliationRepository repository,
            PlatformTransactionManager transactionManager) {
        this.repository = repository;
        this.confirmationTransaction = new TransactionTemplate(transactionManager);
        this.confirmationTransaction.setPropagationBehavior(TransactionDefinition.PROPAGATION_REQUIRES_NEW);
    }

    /** Constructor for isolated unit tests that call the service without a Spring transaction proxy. */
    public PaymentReconciliationService(PaymentReconciliationRepository repository) {
        this.repository = repository;
        this.confirmationTransaction = null;
    }

    public PaymentEvidenceResponse submit(PaymentEvidenceRequest request, long accountId) {
        return retryInNewTransaction(() -> submitOnce(request, accountId));
    }

    private PaymentEvidenceResponse submitOnce(PaymentEvidenceRequest request, long accountId) {
        String source = request.transactionSource().trim().toUpperCase(Locale.ROOT);
        String externalId = trimToNull(request.externalTransactionId());
        if (!SOURCES.contains(source)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Nguồn giao dịch không được hỗ trợ");
        }
        if (("CHUYEN_KHOAN".equals(source) || "VI_DIEN_TU".equals(source)) && externalId == null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "Giao dịch chuyển khoản/ví điện tử cần mã giao dịch ngoài");
        }
        if (request.declaredAmount().signum() <= 0 || request.declaredAmount().scale() > 2
                || request.declaredAmount().precision() > 14) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Số tiền khai báo không hợp lệ");
        }
        if (trimToNull(request.transactionInfo()) == null && trimToNull(request.filePath()) == null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Cần nội dung giao dịch hoặc tệp minh chứng");
        }
        if (!repository.apartmentExists(request.apartmentId())) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Không tìm thấy căn hộ");
        }
        if (!repository.residentCanAccess(accountId, request.apartmentId())) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Bạn không có quyền với căn hộ này");
        }
        if (request.payableId() != null
                && !repository.payableBelongsToApartment(request.payableId(), request.apartmentId())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Khoản phải nộp không thuộc căn hộ này");
        }
        String filePath = trimToNull(request.filePath());
        // Không cho gắn tệp của người khác, vì người gửi minh chứng được quyền tải ảnh về
        if (filePath != null && repository.evidenceFileUsedByOtherAccount(filePath, accountId)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Đường dẫn tệp minh chứng không hợp lệ");
        }
        if (repository.pendingExternalReferenceExists(source, externalId)
                || repository.paymentAlreadyExists(source, externalId)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Mã giao dịch đã được gửi hoặc đối soát");
        }
        long id = request.payableId() == null
                ? repository.insertEvidence(request.apartmentId(), accountId, source, externalId,
                        request.declaredAmount(), trimToNull(request.transactionInfo()), filePath)
                : repository.insertEvidence(request.apartmentId(), accountId, source, externalId,
                        request.declaredAmount(), trimToNull(request.transactionInfo()), filePath,
                        request.payableId());
        return repository.findPending().stream().filter(evidence -> evidence.evidenceId() == id)
                .findFirst().orElseThrow();
    }

    @Transactional(readOnly = true)
    public List<PaymentEvidenceResponse> pending() {
        return repository.findPending();
    }

    @Transactional(readOnly = true)
    public PaymentReconciliationDetailResponse detail(long evidenceId) {
        PaymentEvidenceResponse evidence = pending().stream()
                .filter(item -> item.evidenceId() == evidenceId).findFirst()
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND,
                        "Không tìm thấy minh chứng đang chờ đối soát"));
        var openPayables = repository.findOpenPayables(evidence.apartmentId()).stream()
                .map(item -> new PaymentReconciliationDetailResponse.Payable(item.payableId(), item.feeName(),
                        item.totalAmount(), item.paidAmount(), item.remainingAmount(), item.dueDate())).toList();
        return new PaymentReconciliationDetailResponse(evidence, openPayables);
    }

    public PaymentReconciliationResponse confirm(long evidenceId, PaymentReconciliationRequest request,
            long accountantId) {
        return retryInNewTransaction(() -> confirmOnce(evidenceId, request, accountantId));
    }

    private PaymentReconciliationResponse confirmOnce(long evidenceId, PaymentReconciliationRequest request,
            long accountantId) {
        Evidence evidence = repository.findEvidenceForUpdate(evidenceId);
        if (evidence == null) throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Không tìm thấy minh chứng");
        if (!"CHO_DOI_SOAT".equals(evidence.status())) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Minh chứng đã được xử lý");
        }
        if (request.receivedAt().isAfter(LocalDateTime.now())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Thời điểm nhận tiền không được ở tương lai");
        }
        if (request.receivedAmount().signum() <= 0 || request.receivedAmount().scale() > 2
                || request.receivedAmount().precision() > 14) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Số tiền thực nhận không hợp lệ");
        }

        List<PaymentReconciliationRequest.Allocation> allocations = request.allocations();
        if (allocations.stream().anyMatch(item -> item.amount().signum() <= 0
                || item.amount().scale() > 2 || item.amount().precision() > 14)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Số tiền phân bổ không hợp lệ");
        }
        List<Long> payableIds = allocations.stream().map(PaymentReconciliationRequest.Allocation::payableId).toList();
        if (new HashSet<>(payableIds).size() != payableIds.size()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Không gửi trùng khoản phải nộp");
        }
        BigDecimal allocationTotal = allocations.stream().map(PaymentReconciliationRequest.Allocation::amount)
                .reduce(BigDecimal.ZERO, BigDecimal::add);
        if (allocationTotal.compareTo(request.receivedAmount()) != 0) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "Tổng phân bổ phải bằng số tiền thực nhận; hệ thống chưa hỗ trợ số dư trả trước");
        }

        var balances = repository.lockOutstandingPayables(evidence.apartmentId(), payableIds);
        if (balances.size() != allocations.size()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "Một hoặc nhiều khoản phải nộp không thuộc căn hộ trong minh chứng");
        }
        var byPayable = balances.stream().collect(java.util.stream.Collectors.toMap(
                item -> item.payableId(), item -> item));
        for (var allocation : allocations) {
            var balance = byPayable.get(allocation.payableId());
            if (balance == null || allocation.amount().compareTo(balance.remaining()) > 0) {
                throw new ResponseStatusException(HttpStatus.CONFLICT,
                        "Số tiền phân bổ vượt số dư của khoản phải nộp " + allocation.payableId());
            }
        }

        if (repository.paymentAlreadyExists(evidence.source(), evidence.externalId())) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Giao dịch ngoài đã được đối soát");
        }
        long paymentId = repository.insertPayment(evidence.apartmentId(), accountantId, evidence,
                request.receivedAmount(), request.receivedAt());
        repository.insertAllocations(paymentId, allocations);
        var receipt = repository.insertReceipt(paymentId);
        if (!repository.acceptEvidence(evidenceId, paymentId)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Minh chứng vừa được xử lý bởi kế toán khác");
        }
        return new PaymentReconciliationResponse(evidenceId, paymentId, receipt.id(), receipt.number(),
                request.receivedAmount(), allocations.stream()
                        .map(item -> new AllocationResponse(item.payableId(), item.amount())).toList(),
                LocalDateTime.now());
    }

    private boolean isMysqlDeadlock(Throwable exception) {
        for (Throwable cause = exception; cause != null; cause = cause.getCause()) {
            if (cause instanceof SQLException sqlException && sqlException.getErrorCode() == 1213) {
                return true;
            }
            if (cause.getCause() == cause) break;
        }
        return false;
    }

    private void pauseBeforeRetry(int completedAttempt, RuntimeException originalException) {
        try {
            Thread.sleep(CONFIRM_BACKOFF_MILLIS[completedAttempt - 1]);
        } catch (InterruptedException interrupted) {
            Thread.currentThread().interrupt();
            originalException.addSuppressed(interrupted);
            throw originalException;
        }
    }

    public void reject(long evidenceId, String reason, long accountantId) {
        retryInNewTransaction(() -> {
            rejectOnce(evidenceId, reason, accountantId);
            return null;
        });
    }

    private void rejectOnce(long evidenceId, String reason, long accountantId) {
        Evidence evidence = repository.findEvidenceForUpdate(evidenceId);
        if (evidence == null) throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Không tìm thấy minh chứng");
        if (!"CHO_DOI_SOAT".equals(evidence.status())) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Minh chứng đã được xử lý");
        }
        if (!repository.rejectEvidence(evidenceId, reason.trim())) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Minh chứng vừa được xử lý bởi kế toán khác");
        }
        repository.logRejection(accountantId, evidenceId, reason.trim());
    }

    private <T> T retryInNewTransaction(java.util.function.Supplier<T> operation) {
        for (int attempt = 1; attempt <= CONFIRM_MAX_ATTEMPTS; attempt++) {
            try {
                if (confirmationTransaction == null) return operation.get();
                return confirmationTransaction.execute(status -> operation.get());
            } catch (RuntimeException exception) {
                if (!isMysqlDeadlock(exception) || attempt == CONFIRM_MAX_ATTEMPTS) throw exception;
                pauseBeforeRetry(attempt, exception);
            }
        }
        throw new IllegalStateException("Unreachable reconciliation retry state");
    }

    @Transactional(readOnly = true)
    public String receiptHtml(String receiptNumber, long accountId, boolean accountant) {
        var receipt = repository.findReceipt(receiptNumber);
        if (receipt == null) throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Không tìm thấy biên nhận");
        if (!accountant && !repository.residentCanAccess(accountId, receipt.apartmentId())) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Bạn không có quyền xem biên nhận này");
        }
        StringBuilder rows = new StringBuilder();
        receipt.allocations().forEach(allocation -> rows.append("<tr><td>Khoản phải nộp ")
                .append(allocation.payableId()).append("</td><td>")
                .append(allocation.amount().toPlainString()).append("</td></tr>"));
        return "<!doctype html><html lang=\"vi\"><meta charset=\"utf-8\"><title>Biên nhận "
                + escape(receipt.number()) + "</title><body><h1>Biên nhận thanh toán</h1><p>Số biên nhận: "
                + escape(receipt.number()) + "</p><p>Căn hộ: " + escape(receipt.apartmentCode())
                + "</p><p>Số tiền thực nhận: " + receipt.amount().toPlainString() + "</p><p>Nguồn giao dịch: "
                + escape(receipt.source()) + "</p><p>Mã giao dịch: " + escape(receipt.externalId())
                + "</p><p>Thời điểm xác nhận: " + escape(receipt.confirmedAt().toString())
                + "</p><table><thead><tr><th>Khoản</th><th>Đã phân bổ</th></tr></thead><tbody>" + rows
                + "</tbody></table></body></html>";
    }

    private String trimToNull(String value) {
        if (value == null || value.isBlank()) return null;
        return value.trim();
    }

    private String escape(String value) {
        if (value == null) return "";
        return value.replace("&", "&amp;").replace("<", "&lt;").replace(">", "&gt;")
                .replace("\"", "&quot;").replace("'", "&#39;");
    }
}

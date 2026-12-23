package com.cnpmn22.backend.service;

import com.cnpmn22.backend.repository.BillingNotificationRepository;
import com.cnpmn22.backend.repository.BillingNotificationRepository.Recipient;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.Size;
import java.util.List;
import java.util.Set;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

@Service
public class BillingNotificationService {
    public enum Channel { IN_APP }
    public enum NotificationType { THONG_BAO_KY_THU, NHAC_NO_QUA_HAN }
    public enum TargetStatus { ALL, UNPAID_ONLY, OVERDUE_ONLY }

    public record Request(@NotNull @Positive Long billingCycleId,
            @Size(min = 1, max = 1) Set<@NotNull Channel> channels, NotificationType type, TargetStatus targetStatus,
            @Positive Long buildingId, @Positive Long apartmentId,
            @Size(max = 180) String title, @Size(max = 4000) String message) {}
    public record Batch(String batchId, String billingCycleId, long recipientCount, String deliveryStatus) {}

    private final BillingNotificationRepository notifications;

    public BillingNotificationService(BillingNotificationRepository notifications) {
        this.notifications = notifications;
    }

    @Transactional
    public Batch enqueue(Request request, long actorId) {
        if (request.buildingId() != null && request.apartmentId() != null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Specify either buildingId or apartmentId");
        }
        var cycle = notifications.lockCycle(request.billingCycleId())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Billing cycle not found"));
        boolean open = !cycle.closed() && Set.of("OPEN", "DANG_LAP").contains(cycle.status());
        boolean finalized = cycle.closed() && "DA_CHOT".equals(cycle.status());
        if (!open && !finalized) {
            throw conflict("Billing cycle must be open or finalized");
        }
        TargetStatus target = request.targetStatus() == null ? TargetStatus.UNPAID_ONLY : request.targetStatus();
        boolean overdue = target == TargetStatus.OVERDUE_ONLY;
        if (overdue && !cycle.dueDate().isBefore(cycle.today())) {
            throw conflict("Billing cycle is not overdue");
        }

        List<Recipient> recipients = notifications.recipients(request.billingCycleId(), target != TargetStatus.ALL,
                request.buildingId(), request.apartmentId());
        if (recipients.isEmpty()) throw conflict("No eligible recipients");

        NotificationType type = request.type();
        if (type == null) {
            type = overdue ? NotificationType.NHAC_NO_QUA_HAN : NotificationType.THONG_BAO_KY_THU;
        }
        String title = defaultText(request.title(), type == NotificationType.NHAC_NO_QUA_HAN ? "Nhắc nợ quá hạn" : "Thông báo kỳ thu");
        String message = defaultText(request.message(), "Vui lòng đăng nhập BlueMoon để xem thông tin kỳ thu.");
        long id = notifications.create(request.billingCycleId(), actorId, type.name(), title, message);
        notifications.deliverInApp(id, recipients);
        long count = recipients.stream().mapToLong(Recipient::accountId).distinct().count();
        return new Batch(Long.toString(id), request.billingCycleId().toString(), count, "SENT");
    }

    private static String defaultText(String text, String fallback) {
        return text == null || text.isBlank() ? fallback : text.strip();
    }

    private static ResponseStatusException conflict(String message) {
        return new ResponseStatusException(HttpStatus.CONFLICT, message);
    }
}

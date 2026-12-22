package com.cnpmn22.backend.service;

import com.cnpmn22.backend.repository.BillingNotificationRepository;
import com.cnpmn22.backend.repository.BillingNotificationRepository.Delivery;
import com.cnpmn22.backend.repository.BillingNotificationRepository.Recipient;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.Size;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.Map;
import java.util.Set;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

@Service
public class BillingNotificationService {
    public enum Channel { EMAIL, IN_APP, SMS }
    public enum TargetStatus { ALL, UNPAID_ONLY, OVERDUE_ONLY }

    public record Request(@NotNull @Positive Long billingCycleId,
            @NotEmpty Set<@NotNull Channel> channels, TargetStatus targetStatus,
            @Positive Long buildingId, @Positive Long apartmentId,
            @Size(max = 180) String title, @Size(max = 4000) String message) {}
    public record Batch(String batchId, String billingCycleId, long recipientCount, String deliveryStatus) {}
    private record DeliveryKey(long apartmentId, Channel channel, String address) {}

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
        if (cycle.closed() || !Set.of("OPEN", "DANG_LAP").contains(cycle.status())) {
            throw conflict("Billing cycle must be open");
        }
        TargetStatus target = request.targetStatus() == null ? TargetStatus.UNPAID_ONLY : request.targetStatus();
        boolean overdue = target == TargetStatus.OVERDUE_ONLY;
        if (overdue && !cycle.dueDate().isBefore(cycle.today())) {
            throw conflict("Billing cycle is not overdue");
        }

        Map<DeliveryKey, Delivery> deliveries = new LinkedHashMap<>();
        for (Recipient recipient : notifications.recipients(request.billingCycleId(), target != TargetStatus.ALL,
                request.buildingId(), request.apartmentId())) {
            for (Channel channel : request.channels()) {
                String address = address(recipient, channel);
                if (address != null && !address.isBlank()) {
                    String destination = address.strip();
                    var key = new DeliveryKey(recipient.apartmentId(), channel, destination);
                    deliveries.putIfAbsent(key, new Delivery(recipient.apartmentId(), recipient.accountId(),
                            channel.name(), destination));
                }
            }
        }
        if (deliveries.isEmpty()) throw conflict("No eligible recipients for the selected channels");

        String type = overdue ? "NHAC_NO_QUA_HAN" : "THONG_BAO_KY_THU";
        String title = defaultText(request.title(), overdue ? "Nhắc nợ quá hạn" : "Thông báo kỳ thu");
        String message = defaultText(request.message(), "Vui lòng đăng nhập BlueMoon để xem thông tin kỳ thu.");
        long id = notifications.create(request.billingCycleId(), actorId, type, title, message);
        notifications.enqueue(id, new ArrayList<>(deliveries.values()));
        long count = deliveries.values().stream().map(Delivery::accountId).distinct().count();
        boolean queued = deliveries.values().stream().anyMatch(delivery -> !"IN_APP".equals(delivery.channel()));
        return new Batch(Long.toString(id), request.billingCycleId().toString(), count, queued ? "QUEUED" : "SENT");
    }

    private static String address(Recipient recipient, Channel channel) {
        return switch (channel) {
            case IN_APP -> Long.toString(recipient.accountId());
            case EMAIL -> recipient.email();
            case SMS -> recipient.phone();
        };
    }

    private static String defaultText(String text, String fallback) {
        return text == null || text.isBlank() ? fallback : text.strip();
    }

    private static ResponseStatusException conflict(String message) {
        return new ResponseStatusException(HttpStatus.CONFLICT, message);
    }
}

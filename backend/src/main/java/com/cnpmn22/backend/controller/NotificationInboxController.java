package com.cnpmn22.backend.controller;

import com.cnpmn22.backend.controller.AuthController.ApiResponse;
import com.cnpmn22.backend.repository.NotificationInboxRepository;
import com.cnpmn22.backend.repository.NotificationInboxRepository.Batch;
import com.cnpmn22.backend.repository.NotificationInboxRepository.Delivery;
import com.cnpmn22.backend.repository.NotificationInboxRepository.InboxItem;
import com.cnpmn22.backend.repository.NotificationInboxRepository.Summary;
import com.cnpmn22.backend.service.PropertyService.Page;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.Size;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.oauth2.server.resource.authentication.JwtAuthenticationToken;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

@RestController
@RequestMapping("/api/v1")
public class NotificationInboxController {
    private static final String STAFF = "hasAnyRole('ADMIN','ACCOUNTANT')";
    private static final String RESIDENT = "hasRole('RESIDENT')";
    private final NotificationInboxRepository inbox;

    public record ReadResult(int updatedDeliveries) {}

    public NotificationInboxController(NotificationInboxRepository inbox) {
        this.inbox = inbox;
    }

    @GetMapping("/notifications")
    @PreAuthorize(STAFF)
    @Transactional(readOnly = true)
    public ApiResponse<Page<Batch>> batches(@RequestParam(required = false) @Positive Long billingCycleId,
            @RequestParam(required = false) @Size(max = 30) String type,
            @RequestParam(defaultValue = "1") @Min(1) @Max(1000000) int page,
            @RequestParam(defaultValue = "20") @Min(1) @Max(100) int size) {
        return ApiResponse.ok("Notification batches loaded", inbox.batches(billingCycleId, type, page, size));
    }

    @GetMapping("/notifications/summary")
    @PreAuthorize(STAFF)
    public ApiResponse<Summary> summary(@RequestParam(required = false) @Positive Long billingCycleId) {
        return ApiResponse.ok("Notification summary loaded", inbox.summary(billingCycleId));
    }

    @GetMapping("/notifications/{id}")
    @PreAuthorize(STAFF)
    public ApiResponse<Batch> batch(@PathVariable @Positive long id) {
        return ApiResponse.ok("Notification batch loaded", inbox.batch(id).orElseThrow(NotificationInboxController::missing));
    }

    @GetMapping("/notifications/{id}/deliveries")
    @PreAuthorize(STAFF)
    @Transactional(readOnly = true)
    public ApiResponse<Page<Delivery>> deliveries(@PathVariable @Positive long id,
            @RequestParam(defaultValue = "1") @Min(1) @Max(1000000) int page,
            @RequestParam(defaultValue = "20") @Min(1) @Max(100) int size) {
        inbox.batch(id).orElseThrow(NotificationInboxController::missing);
        return ApiResponse.ok("Notification deliveries loaded", inbox.deliveries(id, page, size));
    }

    @GetMapping("/me/notifications")
    @PreAuthorize(RESIDENT)
    @Transactional(readOnly = true)
    public ApiResponse<Page<InboxItem>> inbox(@RequestParam(required = false) Boolean read,
            @RequestParam(required = false) @Positive Long apartmentId,
            @RequestParam(required = false) @Size(max = 30) String type,
            @RequestParam(defaultValue = "1") @Min(1) @Max(1000000) int page,
            @RequestParam(defaultValue = "20") @Min(1) @Max(100) int size, JwtAuthenticationToken auth) {
        return ApiResponse.ok("Inbox loaded", inbox.inbox(accountId(auth), apartmentId, type, read, page, size));
    }

    @GetMapping("/me/notifications/{id}")
    @PreAuthorize(RESIDENT)
    public ApiResponse<InboxItem> item(@PathVariable @Positive long id,
            @RequestParam(required = false) @Positive Long apartmentId, JwtAuthenticationToken auth) {
        return ApiResponse.ok("Notification loaded",
                inbox.inboxItem(accountId(auth), id, apartmentId).orElseThrow(NotificationInboxController::missing));
    }

    @PatchMapping("/me/notifications/{id}/read")
    @PreAuthorize(RESIDENT)
    @Transactional
    public ApiResponse<ReadResult> markRead(@PathVariable @Positive long id,
            @RequestParam(required = false) @Positive Long apartmentId, JwtAuthenticationToken auth) {
        long account = accountId(auth);
        int updated = inbox.markRead(account, id, apartmentId);
        if (updated == 0) inbox.inboxItem(account, id, apartmentId).orElseThrow(NotificationInboxController::missing);
        return ApiResponse.ok("Notification read state updated", new ReadResult(updated));
    }

    @PatchMapping("/me/notifications/read-all")
    @PreAuthorize(RESIDENT)
    @Transactional
    public ApiResponse<ReadResult> markAllRead(JwtAuthenticationToken auth) {
        return ApiResponse.ok("Inbox read state updated", new ReadResult(inbox.markRead(accountId(auth), null, null)));
    }

    private static ResponseStatusException missing() {
        return new ResponseStatusException(HttpStatus.NOT_FOUND, "Notification not found");
    }

    private static long accountId(JwtAuthenticationToken auth) {
        return Long.parseLong(auth.getToken().getSubject());
    }
}

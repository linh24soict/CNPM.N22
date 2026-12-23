package com.cnpmn22.backend.controller;

import com.cnpmn22.backend.controller.AuthController.ApiResponse;
import com.cnpmn22.backend.service.BillingNotificationService;
import com.cnpmn22.backend.service.BillingNotificationService.Batch;
import com.cnpmn22.backend.service.BillingNotificationService.Request;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.oauth2.server.resource.authentication.JwtAuthenticationToken;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/notifications")
public class BillingNotificationController {
    private final BillingNotificationService notifications;

    public BillingNotificationController(BillingNotificationService notifications) {
        this.notifications = notifications;
    }

    @PostMapping("/billing")
    @PreAuthorize("hasAnyRole('ADMIN','MANAGER','ACCOUNTANT')")
    @ResponseStatus(HttpStatus.CREATED)
    public ApiResponse<Batch> billing(@Valid @RequestBody Request request, JwtAuthenticationToken auth) {
        return ApiResponse.ok("Billing notifications created",
                notifications.enqueue(request, Long.parseLong(auth.getToken().getSubject())));
    }
}

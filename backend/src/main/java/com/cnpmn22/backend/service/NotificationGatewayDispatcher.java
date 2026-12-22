package com.cnpmn22.backend.service;

import com.cnpmn22.backend.repository.NotificationInboxRepository;
import com.cnpmn22.backend.repository.NotificationInboxRepository.Outbound;
import java.io.IOException;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.time.Duration;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;
import org.springframework.transaction.support.TransactionTemplate;
import tools.jackson.databind.ObjectMapper;

@Component
public class NotificationGatewayDispatcher {
    private record Payload(long deliveryId, String channel, String recipient, String title, String message) {}

    private final NotificationInboxRepository inbox;
    private final TransactionTemplate transaction;
    private final ObjectMapper json;
    private final HttpClient client = HttpClient.newBuilder().connectTimeout(Duration.ofSeconds(4)).build();
    private final URI emailUrl;
    private final URI smsUrl;
    private final String token;

    public NotificationGatewayDispatcher(NotificationInboxRepository inbox, TransactionTemplate transaction,
            ObjectMapper json, @Value("${app.notifications.email-url:}") String emailUrl,
            @Value("${app.notifications.sms-url:}") String smsUrl,
            @Value("${app.notifications.gateway-token:}") String token) {
        this.inbox = inbox;
        this.transaction = transaction;
        this.json = json;
        this.emailUrl = endpoint(emailUrl);
        this.smsUrl = endpoint(smsUrl);
        this.token = token;
    }

    @Scheduled(fixedDelayString = "${app.notifications.dispatch-delay-ms:10000}")
    public void dispatch() {
        dispatch("EMAIL", emailUrl);
        dispatch("SMS", smsUrl);
    }

    private void dispatch(String channel, URI gateway) {
        if (gateway == null) return;
        for (int index = 0; index < 10; index++) {
            boolean processed = Boolean.TRUE.equals(transaction.execute(status -> inbox.nextOutbound(channel)
                    .map(delivery -> deliver(channel, gateway, delivery)).orElse(false)));
            if (!processed) break;
        }
    }

    private boolean deliver(String channel, URI gateway, Outbound delivery) {
        if (!delivery.eligible()) {
            inbox.finishOutbound(delivery.id(), false);
            return true;
        }
        var request = HttpRequest.newBuilder(gateway).timeout(Duration.ofSeconds(8))
                .header("Content-Type", "application/json")
                .header("Idempotency-Key", "bluemoon-notification-" + delivery.id())
                .POST(HttpRequest.BodyPublishers.ofByteArray(json.writeValueAsBytes(new Payload(
                        delivery.id(), channel, delivery.address(), delivery.title(), delivery.message()))));
        if (!token.isBlank()) request.header("Authorization", "Bearer " + token);
        try {
            int status = client.send(request.build(), HttpResponse.BodyHandlers.discarding()).statusCode();
            if (status == 408 || status == 429 || status >= 500) return false;
            inbox.finishOutbound(delivery.id(), status >= 200 && status < 300);
            return true;
        } catch (InterruptedException ex) {
            Thread.currentThread().interrupt();
            return false;
        } catch (IOException ex) {
            return false;
        }
    }

    private static URI endpoint(String url) {
        if (url.isBlank()) return null;
        URI uri = URI.create(url);
        if (uri.getHost() == null ||
                (!"https".equalsIgnoreCase(uri.getScheme()) && !"http".equalsIgnoreCase(uri.getScheme()))) {
            throw new IllegalArgumentException("Notification gateway must have an HTTP or HTTPS URL");
        }
        return uri;
    }
}

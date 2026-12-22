# S08 Billing notifications

All routes use /api/v1. ADMIN and ACCOUNTANT manage billing notifications. RESIDENT can read their own in-app notifications for apartments with active access.

| Method and path | Purpose |
| --- | --- |
| POST /notifications/billing | Create a billing notification batch. |
| GET /notifications | List batches with recipient, read and delivery counts. Supports billingCycleId, type, page and size. |
| GET /notifications/summary | Aggregate batch and apartment read counts. Optionally filter by billingCycleId. |
| GET /notifications/{id} | Get the contents and counts for one batch. |
| GET /notifications/{id}/deliveries | Page the per-apartment, per-account and per-channel delivery status without returning contact addresses. |
| GET /me/notifications | Page the resident inbox by apartment delivery. Supports apartmentId, type, read (true or false), page and size. Use deliveryId as the UI row key. |
| GET /me/notifications/{id} | Open a resident notification by batch ID. Pass apartmentId when the batch reached multiple apartments. |
| PATCH /me/notifications/{id}/read | Mark a resident notification as read. Pass apartmentId to mark only that apartment, or omit it to mark all accessible apartments in this batch. Repeating the request is safe. |
| PATCH /me/notifications/read-all | Mark all accessible resident notifications as read. |

POST requires billingCycleId and channels (EMAIL, SMS or IN_APP). Optional targetStatus accepts ALL, UNPAID_ONLY (default) or OVERDUE_ONLY. Title and message are optional. Send either buildingId or apartmentId to narrow the recipients, or omit both. A billing cycle must be open. OVERDUE_ONLY requires the due date to be before the MySQL calendar date and the payable amount to exceed its confirmed allocations.

The batch and its delivery rows are written together. IN_APP is delivered when the batch commits and is immediately available through the inbox. V9 adds the read timestamp and delivery lookup indexes and publishes queued historical IN_APP rows. The API counts distinct accounts and apartments separately from channel deliveries.

EMAIL and SMS use asynchronous HTTP gateways. Set APP_NOTIFICATIONS_EMAIL_URL or APP_NOTIFICATIONS_SMS_URL to the team's gateway endpoint and optionally APP_NOTIFICATIONS_GATEWAY_TOKEN for bearer authentication. The gateway receives JSON containing deliveryId, channel, recipient, title and message. It must deduplicate the Idempotency-Key header. The backend records SENT when the gateway returns 2xx and FAILED for permanent HTTP errors or revoked access. It retains QUEUED on timeouts, 408, 429 and 5xx for another scheduled attempt. Without a configured gateway that channel remains queued. SENT means the gateway accepted delivery, not that the recipient opened it.

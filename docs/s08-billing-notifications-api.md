# S08 Billing notifications

All routes use /api/v1. ADMIN, MANAGER and ACCOUNTANT can send billing notifications. ADMIN and ACCOUNTANT can view staff notification history, summary and deliveries. RESIDENT can read their own in-app notifications for apartments with active access.

| Method and path | Purpose |
| --- | --- |
| POST /notifications/billing | Create a billing notification batch. |
| GET /notifications | List batches with recipient, read and delivery counts. Supports billingCycleId, type, page and size. |
| GET /notifications/summary | Aggregate batch and apartment read counts. Optionally filter by billingCycleId. |
| GET /notifications/{id} | Get the contents and counts for one batch. |
| GET /notifications/{id}/deliveries | Page the delivery status by apartment, account and channel. Returns recipientName when available and readAt when read. Contact addresses are omitted. |
| GET /me/notifications | Page the resident inbox by apartment delivery. Supports apartmentId, type, read (true or false), page and size. Use deliveryId as the UI row key. |
| GET /me/notifications/{id} | Open a resident notification by batch ID. Pass apartmentId when the batch reached multiple apartments. |
| PATCH /me/notifications/{id}/read | Mark a resident notification as read. Pass apartmentId to mark only that apartment, or omit it to mark all accessible apartments in this batch. Repeating the request is safe. |
| PATCH /me/notifications/read-all | Mark all accessible resident notifications as read. |

POST requires billingCycleId. The optional channels field accepts only ["IN_APP"]. Omit it to use IN_APP automatically. Optional targetStatus accepts ALL, UNPAID_ONLY (default) or OVERDUE_ONLY. Optional type accepts THONG_BAO_KY_THU or NHAC_NO_QUA_HAN and is independent of targetStatus. When type is omitted, OVERDUE_ONLY defaults to NHAC_NO_QUA_HAN and other targets default to THONG_BAO_KY_THU. Title and message are optional. Send either buildingId or apartmentId to narrow the recipients, or omit both. Notifications can be created for open and finalized billing cycles. Creating a batch never reopens a finalized cycle or changes the payable amounts. OVERDUE_ONLY requires the due date to be before the MySQL calendar date and the payable amount to exceed its confirmed allocations.

The batch and its delivery rows are written together. IN_APP is delivered when the batch commits and is immediately available through the inbox. V9 adds the read timestamp and delivery lookup indexes and publishes queued historical IN_APP rows. The API counts distinct accounts and apartments separately from channel deliveries.

The backend writes only IN_APP deliveries. It does not dispatch email or SMS. Delivery statistics may still include historical rows recorded before this change.

For new deliveries, the resident inbox returns the apartment code, the total charges, the remaining balance after confirmed allocations and the due date as part of notice.message. The API appends these details even when the sender enters a custom message. V10 stores the resulting text on each delivery at send time. Older deliveries fall back to the common batch message. Staff history continues to show the common message.

# S08 Billing notification API

POST /api/v1/notifications/billing queues notifications for an open billing cycle. ADMIN and ACCOUNTANT can call it.

Required fields are billingCycleId and channels (EMAIL, SMS, IN_APP). Optional targetStatus accepts ALL, UNPAID_ONLY (default) or OVERDUE_ONLY. Title and message are optional. OVERDUE_ONLY requires the due date to be earlier than the current MySQL date. Unpaid means the payable amount exceeds confirmed allocations in PHAN_BO_THANH_TOAN.

For the UI, optionally send buildingId to restrict the batch to one building, or apartmentId to restrict it to one apartment. Omit both to include all eligible apartments. Combining both fields returns 400. The targeted scope always intersects with the billing cycle and the payment-status filter.

The endpoint returns HTTP 201 with batchId, billingCycleId, recipientCount and deliveryStatus. The count is the number of distinct resident accounts represented in the queue. Accounts must be active and have an effective apartment grant. A requested email or SMS channel is skipped when the recipient lacks its destination. The request returns 409 when no delivery is possible.

THONG_BAO stores the batch and GUI_THONG_BAO stores queued deliveries in the same transaction. The endpoint creates queue records. Channel delivery workers and UI integration are separate work.

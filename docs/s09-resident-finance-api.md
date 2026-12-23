# S09 Resident debt and payment history

The API is read-only. ADMIN and ACCOUNTANT can read across apartments. RESIDENT can read apartments with a current QUYEN_CAN_HO grant. Requests that explicitly select an apartment outside the resident's scope return 403. All paths use the /api/v1 prefix.

| Endpoint | Filters | Result |
| --- | --- | --- |
| GET /resident/debt | apartmentId, periodId, feeCode, overdueOnly | totalDebt, overdueDebt and debt items. apartmentCode identifies the selected apartment when apartmentId is supplied. With overdueOnly, totals and details cover overdue items only. |
| GET /resident/payment-history | apartmentId, periodId, feeCode, status, page, size | Confirmed payment allocations and pending or rejected proofs. Omit status for all three, or select CONFIRMED, PENDING_CONFIRM or REJECTED. |

Debt equals the payable amount minus confirmed allocations from PHAN_BO_THANH_TOAN. An unpaid item becomes overdue the day after its due date. The status field reports UNPAID or OVERDUE. The paymentStatus field distinguishes UNPAID, PARTIALLY_PAID and PENDING_CONFIRM. A pending proof in MINH_CHUNG does not reduce the balance.

For confirmed entries, amount is the amount allocated to the individual charge and transactionAmount is the full payment amount. For proof entries, amount is null, transactionAmount is the declared amount and paidAt is the submission time. Residents see only their own proof entries. The endpoint does not expose proof contents or attachments. Accepted proofs are represented by their confirmed allocations to avoid duplicate history entries.

For the UI, map CONFIRMED to DA_XAC_NHAN, PENDING_CONFIRM to CHO_XAC_NHAN, and REJECTED to TU_CHOI. Use entryId as the row key, externalReference or paymentId for the transaction reference, and periodName for the billing period label. An unconfirmed proof can be identified by evidenceId. The base schema returns a null rejectionReason. Once S11 columns exist, history includes the rejectionReason for rejected proofs and includes proofs submitted against an apartment without a payable. Unallocated proofs are omitted when filtering by period or fee. Residents see only proofs they submitted and only for apartments they can still access.

S09 uses existing tables without a migration. It leaves the S05 /me/payables API and the S12 receipt workflow independent.

Confirmed history includes receiptNumber when a BIEN_NHAN row exists. Use this value to open the S12 receipt APIs. Proof entries and confirmed payments without a receipt return null for receiptNumber.


# S12 Confirmed receipts

All routes use /api/v1. ADMIN and ACCOUNTANT can access receipts across apartments. RESIDENT needs an active apartment grant. An inaccessible receipt returns 403 to a resident.

| Endpoint | Response |
| --- | --- |
| GET /receipts | Paginated receipt headers. Supports apartmentId, periodId, page and size. A period matches through the payment allocations. One receipt appears once even when several allocations match. |
| GET /receipts/{number}/details | Receipt header with all allocations, including billing period and fee labels. |
| GET /receipts/{number}/download | PDF attachment generated from the existing confirmed receipt and allocation records. |

The receipt number is the identifier issued by S11. The detail route coexists with the S11 HTML route. There is no schema migration and the download regenerates the PDF from persisted records. PDFBox renders Vietnamese using the bundled DejaVu Sans font and its license in resources/fonts.

# S02/S03 Residency API

All paths use the /api/v1 prefix and the existing S00 bearer token. ADMIN and MANAGER can write. ACCOUNTANT can use staff reads. A resident can read their own profile and movement history through the person linked to their account.

| Feature | Method and path | Contract |
| --- | --- | --- |
| S02 list profiles | GET /residents | Filters keyword, buildingId, apartmentId, status (ACTIVE or INACTIVE), page and size. |
| S02 profile | GET /residents/{id} | Returns the resident and most recent effective membership. |
| S02 register | POST /residents | Requires apartmentId, fullName, nationalId, relationship and moveInDate. Optional profile fields include gender, dateOfBirth, phone and email. |
| S02 edit | PATCH /residents/{id} | Updates profile fields and the current household relationship. |
| S02 archive | DELETE /residents/{id} | Archives the profile when account, pending proof and membership constraints permit it. |
| S02 household | GET /households and GET /households/{id} | Lists households and returns membership details. The list accepts apartmentId, page and size. |
| S03 movement | POST /residency-changes | Requires residentId, apartmentId, changeType and effectiveDate. Can accept householdId, endDate, residencyStatus and reason. |
| S03 household move-out | POST /households/{id}/move-out | Takes effectiveDate and optional reason. Returns the audit IDs for the affected members. |
| S03 history | GET /residency-changes and GET /residents/{id}/residency-changes | Staff history accepts residentId, householdId, apartmentId, changeType, from, to, page and size. Own history accepts page and size. |

Registration and S03 MOVE_IN can attach to an existing household via householdId. If no ID is given, the API uses the sole effective household in that apartment or creates a household when none exists. Registration can explicitly create a household via householdCode. When several effective households exist, supply householdId.

Use POST /residents to register a new person and record their first move-in in the same transaction. For existing people, use MOVE_IN, MOVE_OUT, TEMPORARY_RESIDENCE, TEMPORARY_ABSENCE or UPDATE_STATUS. UPDATE_STATUS requires residencyStatus (THUONG_TRU, TAM_TRU or TAM_VANG). The profile shows DA_CHUYEN_DI when it has no active membership.

Dates are ISO calendar dates. Membership and temporary-status end dates are exclusive. Scheduled movement writes its membership interval and audit event immediately. It leaves current occupancy unchanged before the effective date. The backend reconciles due occupancy every minute while running, including after a restart. Maintenance and non-operating buildings are excluded from scheduled occupancy writes. Effective dates use the MySQL calendar date.

Use UPDATE_MEMBER with relationship to record an effective household relationship change, or CHANGE_HEAD with the new head's residentId, relationship and previousHeadRelationship when the household already has a head. When the head moves out and other members remain, supply replacementHeadId as the successor's resident ID. The membership intervals retain the earlier role, and history contains the previous and new role. PATCH records a supplied relationship change effective today.

TEMP_ABSENCE and TEMP_RESIDENCE are accepted as request aliases for the existing temporary status values. The SRS and API specification differ on whether temporary status belongs to UC03. Apartment access for online accounts remains managed through the S00 apartment permission APIs.

Flyway V6 adds the optional gender and archive timestamp to CA_NHAN. The history entries use the existing BIEN_DONG_CU_TRU table.

## S02 Apartment ownership

Ownership uses SO_HUU_CAN_HO with the existing foreign keys to CAN_HO and CA_NHAN. It creates no residency membership and grants no account access. Different people can own the same apartment concurrently. MySQL prevents overlapping intervals for the same person and apartment.

All endpoints below require ADMIN or MANAGER and use the /api/v1 prefix.

| Method and path | Contract |
| --- | --- |
| GET /apartments/{apartmentId}/owners | Returns ownership history. Optional asOf (YYYY-MM-DD) filters records effective on that date. The status field reflects today. |
| GET /apartments/{apartmentId}/owners/{ownershipId} | Returns one ownership record for the requested apartment. |
| POST /apartments/{apartmentId}/owners | Requires startDate and either personId or a person object with fullName and nationalId. endDate is optional. replacesOwnershipId ends the outgoing ownership and starts the replacement in one transaction. |
| PATCH /apartments/{apartmentId}/owners/{ownershipId} | Sets endDate and preserves the record. The end date must follow the start and cannot extend a previously closed period. |

Ownership intervals include the start date and exclude the end date. Apartment and person IDs stay fixed. Person contact details can be edited through PATCH /residents/{id}. To add the same person to a household, use S03 MOVE_IN with personId as residentId.

The ownership feature uses the five existing ERD fields without adding a migration. V6 only adds the optional gender and archive timestamp of the underlying CA_NHAN profile. Those two fields extend the original ERD.

Temporary residence and absence are deferred from S03 acceptance until the team confirms the rules. Compatibility handlers remain in the local backend.

## EP01 query performance

Measured on local MySQL 8.4 with 1,000 synthetic apartments and resident memberships, 30,000 synthetic residency events and a page size of 20. Times below are median MySQL execution times from seven runs with warm data. They exclude HTTP and browser time.

| Query | Before | After |
| --- | ---: | ---: |
| Apartments in one building | 0.454 ms | 0.465 ms |
| Resident list | 514.408 ms | 9.547 ms |
| Global residency history | 50.981 ms | 0.331 ms |
| Global residency history filtered by recent date | 5.924 ms | 0.374 ms |
| History for one resident | 0.347 ms | 0.345 ms |

Resident list pagination now happens before the JSON-based residency status lookup. Global history uses the V7 effective-date index for its date filter and ordering. History scoped to a resident, household, apartment or type can still use its own join plan. V7 changes no ERD fields or relationships.

## Household and history fields for the UI

GET /households and the household object from GET /households/{id} include headPersonId, headFullName and memberCount. The head and member count use memberships effective today. An ended household has a null head and zero current members.

Both residency history endpoints include householdCode and nationalId, alongside the existing fullName. The UI can use these fields for the household code and the affected person column. Staff access and resident self-access follow the same history permissions as before.

Grant apartment access through the existing S00 account API by setting apartmentIds for the resident account. S01 apartment reads use active QUYEN_CAN_HO grants.

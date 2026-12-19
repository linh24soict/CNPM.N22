# S00 backend handoff

Use these routes under the existing backend URL. Successful responses wrap the
payload as `{ success, message, data, timestamp }`. Use `data.user` after login
and `data` after reading the profile.

| Method and path | Request | Result |
| --- | --- | --- |
| POST /api/v1/auth/login | JSON username and password | accessToken, refreshToken, tokenType, expiresIn, refreshExpiresIn, user |
| GET /api/v1/users/me | Bearer access token | userId, username, fullName, email, phone, role, roles, residentId, apartments |
| POST /api/v1/auth/refresh | JSON refreshToken | New access/refresh pair. Replace both tokens in the UI. |
| POST /api/v1/auth/logout | Bearer access token and JSON refreshToken from the same session | loggedOut |
| POST /api/v1/users | ADMIN Bearer token and JSON username, optional password, personId, role and apartmentIds | HTTP 201 with userId, username, role, status, createdAt and a temporaryPassword only when generated |
| GET /api/v1/persons | ADMIN Bearer token, optional page and size (maximum 100) | items with id and fullName for linking accounts |
| GET /api/v1/users | ADMIN Bearer token, optional page (default 1), size (default 50, maximum 100) and status (ACTIVE or INACTIVE, case-insensitive) | items, total, page, size |
| PUT /api/v1/users/{id} | ADMIN Bearer token and JSON personId (nullable), role, apartmentIds (array) | Updated account row |
| PATCH /api/v1/users/{id}/status | ADMIN Bearer token and JSON active (boolean) | active |
| POST /api/v1/users/{id}/reset-password | ADMIN Bearer token | temporaryPassword and passwordChangedAt |
| PUT /api/v1/users/change-password | Bearer token and JSON oldPassword, newPassword, confirmPassword | passwordChangedAt. All existing sessions for the account are revoked. |

Public IDs are decimal strings backed by the existing BIGINT keys in this
implementation. The S00 design adopts decimal strings in place of the original UUID proposal. Profile contact fields can be null for an account without contact
data. The API maps the database role codes ADMIN, QUAN_LY, KE_TOAN and CU_DAN
to ADMIN, MANAGER, ACCOUNTANT and RESIDENT. The backend validates current
roles and active sessions on each Bearer-authenticated request.

For local use, set JWT_SECRET to a random secret of at least 32 bytes, following
backend/.env.example. Flyway migration V3 adds the failed-login counter and
the two session tables. The standalone schema includes the same objects for
manual setup. V4 enforces unique contact emails for account creation. An existing database with duplicate non-null contact emails needs those duplicates resolved before V4. Use the Flyway path when starting the application.

Run `mvnw.cmd -B -ntp verify` on Windows or `mvn -B -ntp verify` with Maven
installed. Tests use isolated fixtures. A directory row contains id, username, personId, personName, role, roles,
apartmentIds, and active. Account, person, and apartment IDs are decimal strings.
Account edits replace the role and apartment access. An account with role
RESIDENT requires an existing person and may have an empty apartment list.
Other roles use an empty apartment list. The create endpoint links an existing CA_NHAN row through personId and can
grant apartments in the same transaction. For staff, personId may be null.
The create endpoint leaves personal records intact.

Omit password to let the server generate a strong temporary password. The
create response returns it once with Cache-Control: no-store. A supplied
password must meet the standard complexity policy, is hashed with BCrypt and
is not returned. The UI should omit its client-generated password to use
the server-generated value.

Locking, admin resets, and account edits revoke existing sessions. Unlocking
does not restore revoked sessions. An admin cannot lock or demote their own
account. Direct users to the self-service endpoint for their own password.
A reset returns a generated password in that response only, with
Cache-Control: no-store. Show it to the administrator once and hand it over
through the team's agreed channel. The reset preserves the account status.

The frontend integration and sample account seed are separate work.

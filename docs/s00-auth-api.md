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

Public IDs are decimal strings backed by the existing BIGINT keys in this
implementation. The S00 design adopts decimal strings in place of the original UUID proposal. Profile contact fields can be null for an account without contact
data. The API maps the database role codes ADMIN, QUAN_LY, KE_TOAN and CU_DAN
to ADMIN, MANAGER, ACCOUNTANT and RESIDENT. The backend validates current
roles and active sessions on each Bearer-authenticated request.

For local use, set JWT_SECRET to a random secret of at least 32 bytes, following
backend/.env.example. Flyway migration V3 adds the failed-login counter and
the two session tables. The standalone schema includes the same objects for
manual setup. Use the Flyway path when starting the application.

Run `mvnw.cmd -B -ntp verify` on Windows or `mvn -B -ntp verify` with Maven
installed. Tests use isolated fixtures. The frontend integration, sample
account seed, password change and account management are outside this patch.

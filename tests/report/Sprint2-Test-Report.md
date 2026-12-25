# Sprint 2 - Test Report

> Báo cáo này giữ kết quả của các lần chạy đã ghi nhận. Danh sách lỗi chuẩn hóa nằm ở [Bug Report](Bug-Report.md); ba kịch bản manual E2E và chỗ ghi kết quả mới nằm trong [Test Plan](../manual/Test-Plan-and-E2E.md).

## 1. Test Objective

Verify the S09 Resident Finance frontend functionality
and perform frontend/backend regression testing.

## 2. Frontend Testing

### 2.1 S09 Resident Finance Tests

Test file:
frontend/src/__tests__/S09.test.jsx

Results:
- Total tests: 6
- Passed: 6
- Failed: 0
- Skipped: 0

Test coverage:
- Load resident payables and debt summary.
- Request resident debt by apartment.
- Display resident payment history.
- Display confirmed and rejected payment statuses.
- Display payment details and rejection reason.
- Request rejected payment count.

Result: PASS

### 2.2 Frontend Regression Testing

Command:
npm test -- --run

Results:
- Test files passed: 9
- Tests passed: 39
- Failed: 0

Result: PASS

## 3. Backend Testing

### 3.1 Backend Compilation

Command:
./mvnw -DskipTests compile

Result: BUILD SUCCESS

### 3.2 Selected Backend Unit Tests

Selected test classes:
- AuthServiceTests
- FeeCategoryServiceTests
- ResidentPayablesServiceTests
- AreaFeeServiceTests
- CollectionReportServiceTests
- MyPaymentEvidenceServiceTests
- PaymentReconciliationServiceTests

Results:
- Total tests: 38
- Passed: 38
- Failed: 0
- Errors: 0
- Skipped: 0

Result: PASS

### 3.3 Backend Full Regression Test

Initial run:
- Tests run: 103
- Passed: 92
- Failed: 0
- Skipped: 11

After enabling RUN_MYSQL_TESTS=true:
- Tests run: 103
- Failures: 0
- Errors: 11
- Skipped: 0

Root cause identified:
Flyway migration failed in H2 because BOOLEAN
and INTEGER types were compared in the
THANH_VIEN_HO table constraint.

Error:
Values of types "BOOLEAN" and "INTEGER"
are not comparable.

Result: BLOCKED - requires backend migration investigation.

## 4. Changed Files

1. frontend/src/__tests__/S09.test.jsx
2. tests/report/Sprint2-Test-Report.md

Backend source code was not modified.

## 5. Conclusion

S09 frontend tests passed successfully.
The complete frontend regression suite passed.

Backend compilation and 38 selected unit tests
also passed successfully.

Backend integration testing remains blocked
by the identified H2/Flyway migration issue.

Further investigation by the backend maintainer
is required before full backend regression
acceptance.

## 6. Final Frontend Regression Update

A subsequent full frontend regression run included the S13 test suite.

Results:
- Test files passed: 10
- Tests passed: 43
- Failed: 0
- Skipped: 0

S13 Frontend Tests:
- TC01: Load collection report summary and detailed items.
- TC02: Display collection statistics and debt status.
- TC03: Export collection report as CSV.
- TC04: Handle collection report API failure.

Result: PASS

## 7. Final Backend and Database QA Update

### Backend CI
- Environment: MySQL 8.4
- Total tests: 106
- Failures: 0
- Errors: 0
- Skipped: 0
- Result: PASS

### Backup Testing
- Source database: bluemoon_test
- Backup completed successfully.
- Backup file size: approximately 114 KB.
- CREATE TABLE statements: 29.
- Result: PASS

### Restore Testing
- Target database: bluemoon_restore_verify
- Restore completed successfully.
- Restored tables: 29.
- Selected table row-count comparisons: PASS.

### Environment Notes
Local H2 integration tests encountered a
BOOLEAN/INTEGER compatibility issue.
Backend CI using MySQL 8.4 passed.

### Final QA Status
Ready for team review.

## 8. Local Regression Recheck — 2026-12-25

This recheck used the documentation branch at commit `350aaf5`; application and test source were unchanged from the fetched `develop` base. It does not replace the CI/MySQL run recorded above.

### Backend

Command: `backend/.\mvnw.cmd test`

- Tests run: 106
- Failures: 0
- Errors: 0
- Skipped: 14
- Result: `BUILD SUCCESS`
- Environment: Windows, Java 25.0.3, default H2 test setup.
- The 14 skipped tests require the gated MySQL integration setup. Docker Desktop's Linux engine was unavailable and no MySQL listener was present, so these tests were not run locally.

### Frontend

Commands: `npm ci`, `npm test`, `npm run build`

- Vitest files: 11 passed
- Vitest tests: 44 passed, 0 failed
- Vite production build: passed
- Build emitted the existing chunk-size warning: one minified JavaScript chunk is approximately 1.58 MB, above Vite's 500 kB advisory threshold.
- `npm ci` completed and reported 8 dependency audit findings (7 moderate, 1 high); this recheck did not update dependency versions.

### Manual E2E

E2E-01, E2E-02 and E2E-03 were not run. There was no local MySQL service, Docker daemon, or running API on port 8080. The scenarios remain planned and must be run against a disposable MySQL database before they can be marked passed.

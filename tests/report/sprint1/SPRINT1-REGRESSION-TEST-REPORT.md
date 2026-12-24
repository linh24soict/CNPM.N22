# SPRINT 1 - REGRESSION TEST REPORT

## 1. General Information

- Project: CNPM.N22 - BlueMoon
- Sprint: Sprint 1
- Branch: tv5/test/sprint1
- Test Date: 2026-12-22

## 2. Frontend Regression Test

- Framework: Vitest
- Command: npm test
- Test Files: 5 passed
- Total Tests: 26 passed
- Failed: 0
- Errors: 0
- Duration: 8.42 seconds

Result: PASS

Note:
Ant Design displayed deprecation warnings for Alert's
`message` property. Tests still passed.

## 3. Backend Regression Test

- Framework: JUnit / Maven
- Command: ./mvnw test
- Tests Run: 57
- Passed: 57
- Failures: 0
- Errors: 0
- Skipped: 0

Result: BUILD SUCCESS

Note:
All backend tests passed successfully,
including MySQL integration tests.

## 4. Overall Summary

| Component | Passed | Failed | Skipped |
|-----------|--------|--------|---------|
| Frontend  | 26     | 0      | 0       |
| Backend   | 57     | 0      | 0       |
| Total     | 83     | 0      | 0       |

## 5. Conclusion

Frontend and Backend regression tests completed successfully.

A total of 83 tests passed, with 0 failures,
0 errors, and 0 skipped tests.

All backend tests, including MySQL integration
tests, passed successfully after enabling the
RUN_MYSQL_TESTS environment variable.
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
- Passed: 51
- Failures: 0
- Errors: 0
- Skipped: 6
- Duration: 26.668 seconds

Result: BUILD SUCCESS

Note:
6 tests were skipped and should be reviewed separately.

## 4. Overall Summary

| Component | Passed | Failed | Skipped |
|-----------|-------:|-------:|--------:|
| Frontend  | 26     | 0      | 0       |
| Backend   | 51     | 0      | 6       |
| Total     | 77     | 0      | 6       |

## 5. Conclusion

Frontend and Backend regression tests completed
successfully.

A total of 77 tests passed, with 0 failures
and 0 errors. Six backend tests were skipped.

Further review of skipped tests and deprecation
warnings is recommended.

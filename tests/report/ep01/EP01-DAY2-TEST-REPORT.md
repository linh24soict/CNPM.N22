# EP01 - DAY 2 TEST REPORT

## 1. Test Environment

- Operating System: Windows 11
- Java: OpenJDK 21
- Maven: Apache Maven 3.10.2 (Maven Wrapper)
- Database: MySQL 8.0.46
- Database name: bluemoon_test
- Git branch: tv5/test/ep01

## 2. Test Scope

- Test class: ResidencyIntegrationTests
- Test type: Backend Integration Test
- Database integration: MySQL

## 3. Test Execution

Command:

RUN_MYSQL_TESTS=true
SPRING_DATASOURCE_URL=jdbc:mysql://127.0.0.1:3306/bluemoon_test
SPRING_DATASOURCE_USERNAME=bluemoon_test
SPRING_DATASOURCE_DRIVER_CLASS_NAME=com.mysql.cj.jdbc.Driver
./mvnw -Dtest=ResidencyIntegrationTests test

## 4. Test Results

- Tests run: 3
- Failures: 0
- Errors: 0
- Skipped: 0
- Test execution time: 8.791 seconds
- Maven build: SUCCESS

## 5. Conclusion

All 3 tests in ResidencyIntegrationTests passed successfully
against the local MySQL 8.0.46 test database.

This result confirms the selected integration test class passed.
It does not represent the full project's test suite.

## 6. Attachments

- com.cnpmn22.backend.ResidencyIntegrationTests.txt
- TEST-com.cnpmn22.backend.ResidencyIntegrationTests.xml

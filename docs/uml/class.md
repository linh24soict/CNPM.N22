# Class Diagram — mô hình khái niệm

```mermaid
classDiagram
  class Account {
    +Long id
    +String username
    +AccountStatus status
  }
  class Role {
    +String code
  }
  class Resident {
    +Long id
    +String fullName
  }
  class Household {
    +Long id
  }
  class HouseholdMembership {
    +String relationToHead
    +Boolean isHead
    +LocalDate startDate
    +LocalDate endDate
  }
  class Apartment {
    +Long id
    +String code
    +BigDecimal area
    +ApartmentStatus status
  }
  class Building {
    +Long id
    +String code
    +BuildingStatus status
  }
  class ApartmentGrant {
    +Long id
    +LocalDateTime validFrom
    +LocalDateTime revokedAt
  }
  class FeeCategory {
    +Long id
    +String code
    +String calculationType
  }
  class FeePeriod {
    +Long id
    +LocalDate startDate
    +LocalDate endDate
    +String status
  }
  class Payable {
    +Long id
    +BigDecimal amount
    +String status
  }
  class PaymentEvidence {
    +Long id
    +BigDecimal amount
    +String status
    +String rejectionReason
  }
  class Payment {
    +Long id
    +BigDecimal receivedAmount
  }
  class PaymentAllocation {
    +Long id
    +BigDecimal amount
  }
  class Receipt {
    +Long id
    +String receiptNumber
  }
  class Notification {
    +Long id
    +String channel = IN_APP
    +String content
  }

  Building "1" --> "0..*" Apartment : contains
  Apartment "1" --> "0..*" Household : has history
  Household "1" --> "0..*" HouseholdMembership : contains
  Resident "1" --> "0..*" HouseholdMembership : participates in
  Account "1" --> "0..*" Role : assigned roles
  Account "1" --> "0..*" ApartmentGrant : resident access
  ApartmentGrant "*" --> "1" Apartment : grants access to
  FeeCategory "1" --> "0..*" FeePeriod : charged in
  Apartment "1" --> "0..*" Payable : incurs
  FeePeriod "1" --> "0..*" Payable : generates
  Account "1" --> "0..*" PaymentEvidence : submits
  PaymentEvidence "0..1" --> "0..1" Payment : confirmed as
  Payment "1" --> "1..*" PaymentAllocation : allocates
  PaymentAllocation "*" --> "1" Payable : settles
  Payment "1" --> "1" Receipt : produces
  Notification "*" --> "1" Account : delivered to
```

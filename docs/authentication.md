# Authentication Design

## 1. Password Hashing

| Property | Decision |
|---|---|
| Algorithm | BCrypt |
| Cost factor | 12 |
| Database column | `TAI_KHOAN.mat_khau_bam` |
| Password storage | Hashed password only |
| Password verification | Spring Security `BCryptPasswordEncoder` |

### 1.1. Implementation Rules

- Never store plaintext passwords in the database.
- Use BCrypt to hash passwords before storing them.
- Use `BCryptPasswordEncoder.matches()` to verify login passwords.
- Do not hash the submitted password again when verifying it.
- BCrypt automatically generates and stores a salt as part of the hash.

### 1.2. Sample Accounts

All sample accounts currently use the password `Demo@123`.

| Username | Role |
|---|---|
| `admin.demo` | ADMIN |
| `manager.demo` | QUAN_LY |
| `accountant.demo` | KE_TOAN |
| `resident.demo` | CU_DAN |

**Note:** These are development/testing credentials only. Do not use them in production.

## 2. Authentication Architecture

The following decisions are pending team discussion:

- Authentication mechanism
- JWT token structure and expiration
- Token signing algorithm and secret management
- Spring Security configuration
- Role-based API authorization (RBAC)


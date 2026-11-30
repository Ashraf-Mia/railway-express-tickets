# 03 — User Roles and Permissions

## 3.1 Principles

1. Deny by default; server-side enforcement on every request.
2. Passengers see only their own bookings and profiles.
3. Staff actions are audited with a reason.
4. Roles are assigned server-side; no role field is accepted from signup input.

## 3.2 Roles

| Role | Also called | Description |
|---|---|---|
| `GUEST` | Visitor | Unauthenticated: browse/search only |
| `PASSENGER` | **Customer** | Default authenticated user: book, pay, view own tickets, manage own profiles |
| `OPERATOR` | **Staff** | Manage catalog, services, fares, capacity; view bookings; no role management |
| `ADMIN` | Administrator | Full operator capability plus role management, configuration, audit review |

> Naming note: the requested "Customer / Staff / Admin" map to `PASSENGER` / `OPERATOR` / `ADMIN`. Use the code names in APIs and the human names in the UI.

## 3.3 Permission matrix

✅ allowed · 🔒 allowed with audit/reason · ❌ denied

| Capability | GUEST | PASSENGER | OPERATOR | ADMIN |
|---|:---:|:---:|:---:|:---:|
| Browse stations/trains/schedules | ✅ | ✅ | ✅ | ✅ |
| Search availability/fare | ✅ | ✅ | ✅ | ✅ |
| Register / login / reset password | ✅ | ✅ | ✅ | ✅ |
| Own passenger profiles | ❌ | ✅ | ❌ | ❌ |
| Create hold / pay / view own ticket | ❌ | ✅ | ❌ | ❌ |
| View any booking | ❌ | ❌ | 🔒 | 🔒 |
| Create/edit/deactivate station | ❌ | ❌ | 🔒 | 🔒 |
| Create/edit train template | ❌ | ❌ | 🔒 | 🔒 |
| Publish/archive service | ❌ | ❌ | 🔒 | 🔒 |
| Set fare / capacity (≤100) | ❌ | ❌ | 🔒 | 🔒 |
| View inventory per segment | ❌ | ❌ | 🔒 | 🔒 |
| View audit log | ❌ | ❌ | ❌ | 🔒 |
| Manage user roles | ❌ | ❌ | ❌ | 🔒 |
| Change system config (hold TTL, email) | ❌ | ❌ | ❌ | 🔒 |
| Manually reconcile stuck payment | ❌ | ❌ | ❌ | 🔒 |

Cancellation, refund approval, and waitlist permissions are intentionally absent in MVP.

## 3.4 Conditional rules

- **Ownership:** booking queries always filter by `userId` from the verified session. Admin/operator access uses a separate staff path that writes an audit entry.
- **Reason required:** catalog/fare/capacity mutations and staff booking views include a `reason` string.
- **Least privilege:** operator cannot grant roles or edit system configuration.
- **Bootstrap:** the first admin is created by a one-time script/environment flag, never by public signup.
- **Role changes:** read from database for sensitive actions so revocation takes effect immediately.

## 3.5 Implementation guidance

Central policy module (`packages/shared/src/authz.ts`) exports `can(role, action)`. Middleware order: authenticate → validate → authorize → load scoped resource → handler. Return `401` unauthenticated, `403` authorized role missing, and `404` for out-of-scope resources to avoid leaking existence.

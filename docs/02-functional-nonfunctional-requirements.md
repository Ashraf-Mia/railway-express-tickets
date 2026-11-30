# 02 — Functional and Non-Functional Requirements

IDs are stable. `DFR-*` items are explicitly deferred to Phase 2 and must not be implemented in MVP.

## 2.1 Functional requirements — MVP

### Catalog and schedules

| ID | Requirement | Acceptance criteria |
|---|---|---|
| FR-001 | Operator can create/edit/deactivate a station with unique code and name. | Duplicate code rejected; inactive stations cannot be chosen in search. |
| FR-002 | Operator can create/edit a train template with ordered stops (arrival, departure, day offset). | ≥ 2 stops; strictly increasing sequence; arrival ≤ departure; deactivation does not delete history. |
| FR-003 | Operator can publish dated services from a template. | Stops are materialized at publish time; duplicate (train, date) rejected; editing template does not change published services. |
| FR-004 | Operator can set a flat fare and capacity for a published service. | Capacity is integer 1–100; fare is integer paisa ≥ 0; changes create audit entry and do not alter existing bookings. |

### Search

| ID | Requirement | Acceptance criteria |
|---|---|---|
| FR-010 | Guest can search services by origin, destination, date. | Origin ≠ destination; origin appears before destination in stops; results sorted by departure; paginated. |
| FR-011 | Results show availability and fare. | Available seats = minimum remaining across travelled segments; no stale/invalid inventory shown as available. |
| FR-012 | Invalid journeys are rejected. | Reverse direction, unknown station, same-station, past date → validation error. |
| FR-013 | Service detail shows stop timeline with day offsets. | Cross-midnight arrival labelled clearly (e.g., "+1 day"); times displayed in `Asia/Dhaka`. |

### Accounts and profiles

| ID | Requirement | Acceptance criteria |
|---|---|---|
| FR-020 | Passenger can register, optionally verify email, log in, reset password via Better Auth. | No custom password handling; generic auth errors; email verification is **not** required before booking (D-19). |
| FR-021 | Passenger can save/edit/delete passenger profiles. | Profiles are per user; booked ticket snapshots remain unchanged if a profile is deleted. |
| FR-022 | Role-based access is enforced server-side. | `GUEST` cannot book; `PASSENGER` cannot manage catalog; `OPERATOR` cannot manage roles; `ADMIN` can do all. |

### Booking and inventory

| ID | Requirement | Acceptance criteria |
|---|---|---|
| FR-030 | Passenger can place a hold for 1–10 passengers (10-minute TTL, D-03). | Server computes fare; inventory reserved atomically; `Idempotency-Key` prevents duplicate holds. |
| FR-031 | No seat is sold twice on overlapping segments. | Unique index on (service, seat number, segment index); concurrent tests prove safety. |
| FR-032 | Confirmed + held seats never exceed 100 on any segment. | Guard condition on every update; invariant verified after mutations. |
| FR-033 | Expired holds release seats exactly once. | Scheduled job uses guarded status transition; repeat runs are no-ops; audit entry written. |
| FR-034 | Price is locked at hold time. | Fare edits after hold do not change the payable amount. |
| FR-035 | No per-user ticket limit. | A passenger may create any number of bookings; rate limits apply per minute, not lifetime. |
| FR-036 | Per-booking passenger cap is configurable (default 10). | Request with 11 passengers rejected with clear message. |

### Payment

| ID | Requirement | Acceptance criteria |
|---|---|---|
| FR-040 | System creates an SSLCommerz checkout session (or mock intent in dev) with the server-computed amount only. | Client amount ignored/rejected; unique `tran_id` linked to one booking; `currency=BDT`; total must be 10.00–500000.00 BDT (gateway rule); checkout URL returned. |
| FR-041 | Booking confirms only after a validated SSLCommerz IPN (or equivalent signed mock event). | Gateway validation must succeed and `tran_id`/amount/currency must match the booking; browser success/fail/cancel redirects never confirm; invalid validation → no state change; replayed event → no-op. |
| FR-042 | Failed or expired payment releases the hold. | Status becomes `PAYMENT_FAILED` / `EXPIRED`; inventory released; user may start a new hold. |
| FR-043 | Stuck payments can be reconciled manually or by cron against the gateway. | Pending intents beyond threshold are verified via gateway validation; results audited. |
| FR-044 | Payment provider sits behind an interface with mock and SSLCommerz adapters. | Local dev/tests use mock; sandbox uses SSLCommerz; switching environment/adapter requires no domain changes. |
| FR-045 | SSLCommerz credentials and environment are server-side configuration. | `SSLCOMMERZ_STORE_ID`, `SSLCOMMERZ_STORE_PASSWD`, `SSLCOMMERZ_ENV=sandbox|live` from env only; never in client bundle or logs. |

### Tickets and email

| ID | Requirement | Acceptance criteria |
|---|---|---|
| FR-050 | Confirmation creates one ticket per passenger with an opaque reference and auto-allotted seat. | Ticket snapshots passenger, fare, seat, journey; unique ticket number. |
| FR-051 | Passenger can list/view own bookings and tickets. | Ownership enforced; no other user's data ever returned. |
| FR-052 | Confirmation email is queued and sent with ticket details. | Email dispatched via outbox; failures retried; ticket remains viewable in account even if email fails. |
| FR-053 | Email send attempts are logged (status, provider message id, timestamps). | Log contains no passenger PII beyond the recipient address required by provider. |

### Operations

| ID | Requirement | Acceptance criteria |
|---|---|---|
| FR-060 | Operator can manage stations, trains, services, fares, capacity and search bookings. | Every mutation requires a reason and writes an audit entry. |
| FR-061 | Admin can manage roles and system configuration. | Roles assigned server-side; self role-upgrade impossible. |
| FR-062 | System records append-only audit log for staff actions and security events. | Actor, action, entity, before/after summary, request id captured; no edit/delete API. |
| FR-063 | Health and basic metrics endpoints exist. | `/health/live`, `/health/ready`; metrics for holds, confirmations, expiries, emails. |

## 2.2 Deferred requirements (Phase 2 — do not implement in MVP)

| ID | Deferred item | Reason |
|---|---|---|
| DFR-070 | Cancel ticket / compute cancellation fee | Owner scope decision (D-07) |
| DFR-071 | Refund request, processing, and status | Owner scope decision (D-07) |
| DFR-072 | Waitlist and automatic promotion | Owner scope decision |
| DFR-073 | Travel classes, quotas, dynamic pricing | Owner scope decision |
| DFR-074 | Service-cancellation mass refund workflow | Depends on DFR-070/071 |

> The schema keeps references and states simple now; adding cancellation later means adding ticket status transitions and a `refunds` collection, not rewriting bookings.

## 2.3 Non-functional requirements

| ID | Area | Target |
|---|---|---|
| NFR-001 | Performance | Search p95 < 300 ms; hold p95 < 500 ms at 50 concurrent users. |
| NFR-002 | Scalability | Stateless API; indexed search; Vercel scales functions automatically. |
| NFR-003 | Availability | 99.9% read-path target; graceful error messages when DB is unavailable. |
| NFR-004 | Correctness | Zero oversell, zero duplicate seat, zero double charge; integer paisa only. |
| NFR-005 | Security | No critical/high OWASP findings at release; gateway-validated IPNs; server-side RBAC. |
| NFR-006 | Privacy | PII minimized; no card data stored; logs redacted; retention policy D-09. |
| NFR-007 | Accessibility | WCAG 2.1 AA on search → checkout → ticket. |
| NFR-008 | Usability | Mobile-first at 360 px; search to checkout ≤ 3 pages. |
| NFR-009 | Maintainability | Pure domain logic in `packages/domain`; shared DTOs; no business logic in UI. |
| NFR-010 | Testing | ≥ 80% domain line coverage; 100% critical branches in §12.2; E2E happy path. |
| NFR-011 | Observability | Structured logs with request IDs; error tracking; basic dashboards. |
| NFR-012 | Recovery | Atlas PITR enabled; one documented restore drill before launch. |
| NFR-013 | Compatibility | `/api/v1` versioning; evergreen browsers. |
| NFR-014 | Documentation | Every task links to FR/BR IDs; docs updated with behavior. |

## 2.4 Traceability example

FR-031/FR-032 → BR-03 (segment expansion), BR-05 (atomic hold), BR-06 (seat allocation) → `inventoryBuckets`/`seatReservations` → `POST /api/v1/bookings` → tests T-003…T-006.

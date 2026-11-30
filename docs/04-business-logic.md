# 04 — Business Logic (MVP)

Rules live in `packages/domain`, are framework-independent, and are testable without a database. Cancellation, refunds, waitlists, and travel classes are **not implemented in MVP**.

## Glossary

| Term | Meaning |
|---|---|
| Station | Named stop with unique code (e.g., `DAC`, `CMP`) |
| Train | Template: number, name, ordered stops, capacity ≤ 100 — not directly bookable |
| Service | Dated instance of a train; the bookable entity; stops materialized at publish |
| Stop | Station occurrence with sequence, arrival/departure, day offset |
| Segment | Ride between two adjacent stops, index `0..n−2`; unit of inventory |
| Journey | `fromStopIndex → toStopIndex` with `from < to` |
| Hold | Temporary seat reservation awaiting payment, with server-set expiry |
| Ticket | One passenger's confirmed travel document within a booking |

## 4.1 Rules

### BR-01 — Journey validity
Valid only if `fromStopIndex` and `toStopIndex` are integers with `0 ≤ from < to < stops.length`, both stops belong to the same published, non-archived service, and the departure is in the allowed window (BR-04). Reverse and same-station journeys are rejected. **FR-012.**

### BR-02 — Segment expansion
A journey `i → j` occupies segments `i … j−1`. Availability and reservation checks use **every** segment. A seat may be reused on non-overlapping segments (passenger A rides 0–2, passenger B rides 3–5).

### BR-03 — Availability
```
remaining(service, segment) = capacity − held − confirmed
available(journey, seats)   = all segments in journey have remaining ≥ seats
```
Search shows the minimum `remaining` across the journey. Capacity is 1–100 (FR-004).

### BR-04 — Booking window
Booking allowed only for services departing after `now + MIN_BOOKING_LEAD_MINUTES` (proposed 15) and within `SCHEDULE_HORIZON_DAYS` (proposed 60). Values are server config.

### BR-05 — Flat fare and snapshot
A service has one fare in paisa per passenger. Fare is snapshotted onto the booking at hold time, with currency `BDT`. Later fare edits never change an existing booking. The total sent to SSLCommerz must be between **1000 and 50,000,000 paisa** (10.00–500000.00 BDT); out-of-range totals are rejected before creating a hold. **FR-004, FR-034, FR-040.**

### BR-06 — Atomic hold
One MongoDB transaction: validate → check idempotency key → guard/increment `held` on each segment → insert seat reservations → insert booking (`AWAITING_PAYMENT`, `holdExpiresAt`) and pending tickets → write audit/outbox if needed. Any failure aborts all writes. **FR-030–FR-032.**

### BR-07 — Seat allocation
Pick the lowest seat number in `1..capacity` that is free on **all** journey segments. Insert one reservation per (seat, segment) with a unique index; on conflict retry with the next candidate (bounded attempts). Seats are auto-allotted; users do not choose. **FR-031.**

### BR-08 — Confirmation from validated payment notification
SSLCommerz sends an **IPN** (server-to-server) to our API. Browser success/fail/cancel redirects are UI-only and never confirm a booking. For each IPN: verify the `verify_sign` signature, call the Order Validation API with `val_id` + store credentials, require status `VALID` or `VALIDATED`, compare `tran_id`, `amount`, and `currency` with the stored snapshot, and require `risk_level = 0` (risky payments are deferred, D-21). Dedupe by provider event id. Only then, in one transaction: if booking is `AWAITING_PAYMENT` and not expired, move `held → confirmed`, set booking/tickets `CONFIRMED`, record payment, enqueue ticket email. If booking is `EXPIRED`/`PAYMENT_FAILED` or `risk_level = 1`, do **not** confirm; record an exception for manual handling (D-17/D-21). The mock adapter emits an equivalent signed event for tests. **FR-041, FR-050, FR-052.**

### BR-09 — Hold expiry
Scheduled endpoint (Vercel Schedules) finds `AWAITING_PAYMENT` with `holdExpiresAt ≤ now`. Guarded transition `AWAITING_PAYMENT → EXPIRED` happens before decrementing `held` and deleting reservations. Re-runs are no-ops. Lazy expiry also runs on booking read and payment-intent creation so a missed scheduled run cannot leave stale holds forever. **FR-033.**

### BR-10 — Payment failure
Provider failure event sets booking `PAYMENT_FAILED`, releases the hold exactly once, and allows a new hold. Tickets move to `VOID`. **FR-042.**

### BR-11 — Booking limits
1–10 passengers per booking (configurable); **no limit on number of bookings per user** — only per-minute rate limiting. Each passenger: name, age, gender; ID details not collected in MVP (D-09). **FR-035/FR-036.**

### BR-12 — Reconciliation
Scheduled check: inventory counters vs active tickets per segment, pending payments vs gateway state (SSLCommerz validation by `tran_id`), stale holds, and stuck email outbox entries. Drift is logged and alerted, never silently repaired for money-related data. **FR-043, FR-063.**

### BR-13 — Email dispatch
Outbox entries are claimed with a lease, sent through the email provider, retried with backoff, and parked in a dead-letter state after N attempts. Ticket remains visible in the account even if email fails. **FR-052/FR-053.**

### BR-14 — Capacity update guard
Capacity must satisfy `1 ≤ capacity ≤ 100` and `capacity ≥ confirmed` on every segment. Reject invalid updates, write audit. **FR-004.**

## 4.2 State machines

```mermaid
stateDiagram-v2
    [*] --> AWAITING_PAYMENT: hold created (BR-06)
    AWAITING_PAYMENT --> CONFIRMED: validated IPN (BR-08)
    AWAITING_PAYMENT --> EXPIRED: cron/lazy expiry (BR-09)
    AWAITING_PAYMENT --> PAYMENT_FAILED: provider failure (BR-10)
    EXPIRED --> [*]
    PAYMENT_FAILED --> [*]
```

```mermaid
stateDiagram-v2
    [*] --> PENDING: hold created
    PENDING --> CONFIRMED: payment verified
    PENDING --> VOID: hold expired or payment failed
```

```mermaid
stateDiagram-v2
    [*] --> PENDING: intent created
    PENDING --> SUCCEEDED: validated IPN
    PENDING --> FAILED: provider failure
    SUCCEEDED --> [*]
    FAILED --> [*]
```

Transitions use conditional updates on the expected current status. Illegal transitions return `409 CONFLICT`.

## 4.3 Algorithms (language-agnostic)

```
createHold(userId, serviceId, from, to, passengers, idempotencyKey):
  assert validJourney(...)                         // BR-01
  assert 1 <= len(passengers) <= MAX_PASSENGERS    // BR-11
  segments = [from .. to-1]                        // BR-02
  amount = service.fareMinor * len(passengers)     // BR-05, integer
  transaction:
    if idempotencyKey exists: return stored response
    for s in segments:
      update bucket where held + confirmed + n <= capacity
        held += n
    seats = allocateSeats(segments, n)             // BR-07
    insert booking(AWAITING_PAYMENT, amount, expiresAt)
    insert n pending tickets
    store idempotency response
  return booking + provider checkout instructions
```

```
confirmFromNotification(event):
  validate with gateway (SSLCommerz validation API; mock: HMAC)  // FR-041
  match tran_id + amount + currency to stored intent
  if eventId already stored: return OK_NOOP
  transaction:
    if booking.status == AWAITING_PAYMENT and not expired:
      held -= n; confirmed += n for each segment
      booking/tickets = CONFIRMED; payment = SUCCEEDED
      insert outbox("ticket.email")
    else:
      insert exception record for manual review
```

## 4.4 Edge cases

| # | Edge case | Required behavior |
|---|---|---|
| E-01 | Two passengers hold the last seat concurrently | One succeeds; other gets `INSUFFICIENT_AVAILABILITY`. |
| E-02 | Webhook arrives after expiry | Never confirm; log exception, email support notice (D-17). No refund in MVP. |
| E-03 | Webhook delivered twice | Unique `eventId` → no-op; no second confirmation or email. |
| E-04 | Double-click / network retry on hold | Same idempotency key returns original booking; one inventory decrement. |
| E-05 | Crash between status change and inventory release | Idempotent expiry/claim fields let cron finish; audit records it. |
| E-06 | Fare changed after hold | Payable amount unchanged (snapshot). |
| E-07 | Train template edited after service published | Published service unchanged. |
| E-08 | Cross-midnight journey | Stop records carry day offsets; UTC storage; "+1 day" in UI. |
| E-09 | Reverse / same-station journey | Rejected (BR-01). |
| E-10 | Capacity set to 101 or below confirmed seats | Rejected (BR-14). |
| E-11 | Client sends modified amount | Ignored/rejected; server amount used; suspicious attempts logged. |
| E-12 | Email provider down | Outbox retries; ticket still viewable in account. |
| E-13 | Vercel cron misses a run | Lazy expiry on read/payment; alert on stale holds. |
| E-14 | Saved passenger profile deleted | Ticket snapshot unaffected. |
| E-15 | Duplicate station code / train number | Unique index rejects. |
| E-16 | Invalid/failed gateway validation | 400 (or ignored for IPN); no state change; security log entry. |
| E-21 | Browser success redirect arrives without a valid IPN | UI may show "processing"; booking stays `AWAITING_PAYMENT` until IPN validation succeeds. |
| E-17 | Hold expires while user is on payment page | Payment submit returns `HOLD_EXPIRED`; user starts a new hold. |
| E-18 | 11 passengers submitted | Validation error. |
| E-19 | Past travel date | Rejected (BR-04). |
| E-20 | User creates many bookings | Allowed; only rate limit applies (FR-035). |

## 4.5 Invariants

1. Every bucket: `0 ≤ held + confirmed ≤ capacity ≤ 100`.
2. Every (service, seat, segment): at most one active reservation.
3. Confirmed booking has exactly one confirmed ticket per passenger; seat numbers match reservations.
4. Every succeeded payment confirms exactly one booking or creates a manual-review exception.
5. A booking's price snapshot never changes.
6. Held seats are released exactly once (status guard + idempotent worker).

## 4.6 Configuration (proposed defaults)

| Key | Default | Rule |
|---|---|---|
| `HOLD_TTL_MINUTES` | 10 | BR-06/09 |
| `MIN_BOOKING_LEAD_MINUTES` | 15 | BR-04 |
| `SCHEDULE_HORIZON_DAYS` | 60 | BR-04 |
| `MAX_PASSENGERS_PER_BOOKING` | 10 | BR-11 |
| `MAX_SEATS_PER_SERVICE` | 100 | BR-14 |
| `EMAIL_RETRY_ATTEMPTS` | 5 | BR-13 |
| `OPERATING_TIMEZONE` | `Asia/Dhaka` | UI |
| `PAYMENT_PROVIDER` | `mock` locally, `sslcommerz` in sandbox/live | BR-08 |
| `SSLCOMMERZ_ENV` | `sandbox` | BR-08, D-20 |

## 4.7 Deferred business logic (Phase 2)

Cancellation fee slabs, refund amount/idempotency, service-cancellation mass refund, waitlist promotion, class-based capacity, quota logic. See `DFR-070…074` in [02-functional-nonfunctional-requirements.md](02-functional-nonfunctional-requirements.md).

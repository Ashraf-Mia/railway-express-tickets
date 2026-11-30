# API Design — REST Contract (Detailed)

> **Status:** Authoritative deep-dive. The concise MVP summary remains [07-api-design.md](07-api-design.md); this document expands it with validation rules, ownership rules, examples, and consistency flows. Scope lock: [15-deferred-backlog.md](15-deferred-backlog.md).

## 1. Scope and assumptions

| Assumption | Basis |
|---|---|
| Base path `/api/v1`; Better Auth owns `/api/auth/*` | D-06, §07 |
| Same origin on Vercel — no browser CORS configuration | D-06 |
| Money = integer paisa + `currency: "BDT"`; no class/quota fields | D-05, D-04 |
| Travel date `YYYY-MM-DD` in `Asia/Dhaka`; timestamps ISO 8601 UTC | D-05 |
| Cancellation/refund endpoints **do not exist in MVP** | D-07, DFR-070/071 |
| No standalone seat endpoint: seats are auto-allotted, availability is part of service detail | BR-07, §07 |
| "Route"/"schedule" are views of `services` + `stops`; no separate resource | §04, §06 |
| Browser payment return URLs are UI-only; only validated IPN confirms | BR-08, E-21 |
| Staff booking detail includes passenger names for operations; every access is audited | FR-060/062 (assumption A-4) |

### Unresolved decisions (no endpoint may implement them)

| ID | Item | MVP API behavior |
|---|---|---|
| D-09 | PII collection/retention | Accept name/age/gender only |
| D-17 | Paid after expiry | `409 HOLD_EXPIRED` on UI; IPN creates `payment.exception` outbox entry |
| D-18 | Passenger cap | 1–10; no lifetime limit |
| D-20 | SSLCommerz live credentials | Sandbox default; live is deployment gate |
| D-21 | `risk_level = 1` | No confirmation; exception entry |

## 2. Conventions

- JSON only, UTF-8; `Content-Type: application/json` except SSLCommerz IPN (form-encoded or JSON per gateway config).
- `X-Request-Id` is accepted or generated and echoed on every response; it appears in logs and errors.
- Success envelope: `{ "data": ... }`; list envelope: `{ "data": [...], "page": { "nextCursor": ..., "hasMore": ... } }`. Health endpoints return plain `{ "status": "ok" }`.
- Pagination: `?limit=20&cursor=<opaque>`; `limit` 1–100, default 20; `hasMore` false when `nextCursor` is null.
- `Idempotency-Key` header is **required** on `POST /bookings` and `POST /bookings/:reference/payment-intent`.
- All request bodies are validated with shared Zod schemas in `packages/shared`; unknown fields are rejected.
- Timestamps in responses are UTC ISO 8601 with milliseconds; the UI converts to `Asia/Dhaka`.
- `/api/v1/openapi.json` is generated from shared schemas and served behind auth outside production (NFR-013).

## 3. Authentication, authorization, ownership

```mermaid
flowchart LR
    G[GUEST] --> P1[health · stations · trains/:id]
    G --> P2[services/search · services/:id]
    G --> P3[webhooks · payment return URLs]
    C[PASSENGER / Customer] --> P4[/me · /passengers · /bookings]
    C --> P5[/tickets/:number · payment-intent]
    O[OPERATOR / Staff] --> P6[/admin/stations · trains · services · pricing]
    O --> P7[/admin/bookings · inventory]
    A[ADMIN] --> P8[/admin/users · settings · audit-logs · email-logs]
```

| Capability | GUEST | PASSENGER | OPERATOR | ADMIN |
|---|---|---|---|---|
| Health, stations, trains, service search/detail | Yes | Yes | Yes | Yes |
| Own profiles, bookings, tickets | No | Yes | Yes | Yes |
| Catalog CRUD, pricing, inventory view | No | No | Yes | Yes |
| Staff booking search | No | No | Yes | Yes |
| Role management, settings, audit/email logs | No | No | No | Yes |

**Ownership rules (FR-051, FR-022)**

1. Every passenger-scoped query includes `userId` taken from the verified session — never from the request body or path alone.
2. Accessing another user's booking/ticket by reference returns **404**, not 403, to avoid resource enumeration.
3. `payment-intent` and `resend-email` are valid only for the owner's booking in `AWAITING_PAYMENT` / `CONFIRMED` status respectively.
4. Staff mutations require a `reason` field and write an append-only audit entry (FR-060/062).
5. Webhook endpoints are authenticated by provider signature, **not** by a user session.
6. Internal scheduled endpoints require `Authorization: Bearer <CRON_SECRET>` plus scheduler header verification; a browser session is never sufficient.

## 4. Error format and catalog

```json
{ "error": {
    "code": "INSUFFICIENT_AVAILABILITY",
    "message": "Seats are no longer available for this journey.",
    "requestId": "req_01J9...",
    "details": {}
  } }
```

| Code | HTTP | Meaning | Typical trigger |
|---|---|---|---|
| `VALIDATION_ERROR` | 400 | Invalid input | Zod failure; `details.fieldErrors` |
| `UNAUTHORIZED` | 401 | Missing/invalid session | Protected route without cookie |
| `FORBIDDEN` | 403 | Role not allowed | PASSENGER hitting `/admin/*` |
| `NOT_FOUND` | 404 | Missing or out-of-scope | Other user's reference |
| `CONFLICT` | 409 | Illegal state transition / duplicate | Wrong status, idempotency hash mismatch |
| `INSUFFICIENT_AVAILABILITY` | 409 | Capacity/seat check failed | E-01 concurrent last seat |
| `HOLD_EXPIRED` | 410 | Hold no longer valid | E-17 |
| `PAYMENT_VERIFICATION_FAILED` | 400 | Bad signature/amount mismatch | E-11/E-16 |
| `RATE_LIMITED` | 429 | Too many requests | `Retry-After` header present |
| `INTERNAL` | 500 | Generic message | Details logged server-side only |

No stack traces, DB errors, secrets, or other users' data ever appear in a response. Business failures (`PAYMENT_FAILED`, `EXPIRED`) are **statuses**, not error codes, except when an action is attempted on them.

## 5. Endpoint surface

```mermaid
flowchart TB
    subgraph Public
      H[GET /health/live, /health/ready]
      S[GET /stations, /trains/:id]
      SE[GET /services/search, /services/:id]
      WH[POST /webhooks/payments/sslcommerz, /mock]
      BR[GET /payments/sslcommerz/success, /fail, /cancel]
    end
    subgraph Passenger
      ME[GET /me]
      PP[CRUD /passengers]
      BK[POST /bookings · GET /bookings · GET /bookings/:ref]
      PI[POST /bookings/:ref/payment-intent]
      RE[POST /bookings/:ref/resend-email]
      TK[GET /tickets/:number]
    end
    subgraph StaffAdmin
      ADM[GET/POST/PATCH /admin/stations,/trains,/services]
      PRI[PUT /admin/services/:id/pricing]
      AB[GET /admin/bookings · GET /admin/inventory/:serviceId]
      AUD[GET /admin/audit-logs, /admin/users, /admin/settings, /admin/email-logs]
    end
    subgraph Internal
      IN[POST /internal/expire-holds, /dispatch-email, /reconcile]
    end
```

## 6. Public endpoints

| Method | Path | Auth | Purpose |
|---|---|---|---|
| GET | `/health/live` | None | Process liveness |
| GET | `/health/ready` | None | DB readiness check |
| GET | `/api/v1/stations?q=&limit=&cursor=` | None | Station typeahead (FR-001) |
| GET | `/api/v1/trains/:id` | None | Train template + ordered stops |
| GET | `/api/v1/services/search?from=&to=&date=&limit=&cursor=` | None | Service search with availability |
| GET | `/api/v1/services/:id` | None | Service detail, stops, fare, seat availability |
| POST | `/api/v1/webhooks/payments/sslcommerz` | Provider signature | Authoritative IPN |
| POST | `/api/v1/webhooks/payments/mock` | HMAC | Local dev/tests only |
| GET | `/api/v1/payments/sslcommerz/success`, `/fail`, `/cancel` | None | UI status only; **never confirms** |

### 6.1 Station typeahead

Request: `GET /api/v1/stations?q=dha&limit=10`

| Query | Type | Rule |
|---|---|---|
| `q` | string | 1–120 chars; matches code or name; blank → 400 |
| `limit` | int | 1–100, default 20 |
| `cursor` | string | Opaque; from previous `page.nextCursor` |

```json
{ "data": [{ "id": "66f0b1b2c3d4e5f607182901", "code": "DAC",
  "name": "Dhaka (Kamalapur)", "city": "Dhaka" }],
  "page": { "nextCursor": null, "hasMore": false } }
```

### 6.2 Service search

Request: `GET /api/v1/services/search?from=DAC&to=CMP&date=2026-12-10&limit=20`

| Query | Type | Validation (FR-010/012) |
|---|---|---|
| `from`, `to` | string | Station codes; exist, active, `from ≠ to`, `from` before `to` in stops |
| `date` | string | Calendar date `YYYY-MM-DD`; within `[now + 15min, now + 60 days]` (BR-04) |
| `limit`, `cursor` | int/string | Standard pagination |

```json
{ "data": [{
    "id": "66f0d1b2c3d4e5f607182904",
    "train": { "number": "101", "name": "Sample Express" },
    "serviceDate": "2026-12-10",
    "departureAt": "2026-12-09T22:30:00.000Z",
    "arrivalAt": "2026-12-10T08:20:00.000Z",
    "durationMinutes": 590,
    "fromStopIndex": 0, "toStopIndex": 2,
    "availableSeats": 98,
    "seats": { "total": 100, "held": 2, "confirmed": 0, "minimumRemaining": 98 },
    "fareMinor": 45000, "currency": "BDT"
  }],
  "page": { "nextCursor": null, "hasMore": false } }
```

`availableSeats` = minimum remaining across journey segments (BR-03). Seat numbers are **never** returned here (BR-07 auto-allotment).

### 6.3 Service detail

`GET /api/v1/services/:id` returns the same fields as a search item plus:

```json
{ "data": { "id": "66f0d1b2c3d4e5f607182904", "status": "PUBLISHED",
  "capacity": 100, "fareMinor": 45000, "currency": "BDT",
  "stops": [
    { "sequence": 0, "station": { "code": "DAC", "name": "Dhaka (Kamalapur)" },
      "arrivalAt": null, "departureAt": "2026-12-09T22:30:00.000Z", "dayOffset": 0 },
    { "sequence": 1, "station": { "code": "NAR", "name": "Narayanganj" },
      "arrivalAt": "2026-12-10T00:30:00.000Z", "departureAt": "2026-12-10T00:35:00.000Z", "dayOffset": 0 },
    { "sequence": 2, "station": { "code": "CMP", "name": "Chittagong" },
      "arrivalAt": "2026-12-10T08:20:00.000Z", "departureAt": null, "dayOffset": 0 }
  ] } }
```

`dayOffset > 0` is rendered by the UI as "+1 day" (FR-013, E-08). Archived/draft services return 404 to the public.

### 6.4 Payment notification handlers

**SSLCommerz IPN** — `POST /api/v1/webhooks/payments/sslcommerz` (server-to-server; authoritative).

| Field | Type | Rule |
|---|---|---|
| `tran_id`, `val_id` | string | Required; unique per event |
| `amount`, `currency` | string | Must match stored intent exactly (`BDT`) |
| `status` | string | `VALID` / `VALIDATED` accepted |
| `verify_sign`, `verify_key` | string | Signature verified before any state change |
| `risk_level` | int | Must be `0` (D-21) |

Processing order: verify signature → call Order Validation API (`val_id` + store credentials) → require status → match `tran_id`/amount/currency → dedupe by `(provider, tran_id:val_id)` → transaction → respond `200` quickly. Invalid events return `400 PAYMENT_VERIFICATION_FAILED` and change no state (E-16). Endpoints and amount range (10.00–500000.00 BDT): [14-technology-decisions.md](14-technology-decisions.md).

**Mock IPN** — `POST /api/v1/webhooks/payments/mock`, header `X-Webhook-Signature: <HMAC-SHA256(raw body)>`:

```json
{ "eventId": "evt_7f1c", "type": "payment.succeeded",
  "bookingReference": "RET8F3K2Q", "providerIntentId": "RET8F3K2Q_pi_1",
  "amountMinor": 90000, "currency": "BDT", "occurredAt": "2026-11-29T12:01:00Z" }
```

## 7. Passenger endpoints

All require a Better Auth session (FR-020/021/051).

| Method | Path | Purpose | Key rules |
|---|---|---|---|
| GET | `/api/v1/me` | Current user + role | Never returns password hash |
| GET/POST | `/api/v1/passengers` | List/create saved profiles | Owner-scoped; name/age/gender only |
| PATCH/DELETE | `/api/v1/passengers/:id` | Update/remove profile | Owner-scoped; tickets unaffected (E-14) |
| POST | `/api/v1/bookings` | Create hold | `Idempotency-Key` required |
| GET | `/api/v1/bookings` | List own bookings | Cursor pagination, `?status=` filter |
| GET | `/api/v1/bookings/:reference` | Detail + tickets | Lazy expiry runs here |
| POST | `/api/v1/bookings/:reference/payment-intent` | Create/retry intent | `Idempotency-Key`; lazy expiry |
| POST | `/api/v1/bookings/:reference/resend-email` | Resend ticket email | Owner-scoped, rate-limited (FR-052) |
| GET | `/api/v1/tickets/:ticketNumber` | Ticket detail | Owner-scoped; printable view data |

### 7.1 Create hold — `POST /api/v1/bookings`

Headers: `Idempotency-Key: 7f1c9d2e`, `X-Request-Id` optional.

| Body field | Type | Validation |
|---|---|---|
| `serviceId` | string | ObjectId; published, within booking window |
| `fromStopIndex`, `toStopIndex` | int | `0 ≤ from < to < stops.length` (BR-01) |
| `passengers` | array | 1–10 items (BR-11) |
| `passengers[].name` | string | 1–100 chars |
| `passengers[].age` | int | 1–120 |
| `passengers[].gender` | string | `M` / `F` / `O` |
| `passengers[].passengerProfileId` | string? | Must belong to session user |

**Client-supplied amount fields are rejected** (`400 VALIDATION_ERROR`) — the server derives `fareMinor × passengerCount` (BR-05/E-11).

```json
{ "serviceId": "66f0d1b2c3d4e5f607182904", "fromStopIndex": 0, "toStopIndex": 2,
  "passengers": [
    { "name": "Sumi Ahmed", "age": 28, "gender": "F", "passengerProfileId": "66f1c1b2c3d4e5f60718290a" },
    { "name": "Rahim Ahmed", "age": 31, "gender": "M", "passengerProfileId": null }
  ] }
```

Response `201`:

```json
{ "data": {
  "reference": "RET8F3K2Q", "status": "AWAITING_PAYMENT",
  "holdExpiresAt": "2026-11-29T12:10:00.000Z",
  "amountMinor": 90000, "currency": "BDT",
  "tickets": [{ "ticketNumber": "TKT000001", "seatNumber": 1 },
              { "ticketNumber": "TKT000002", "seatNumber": 2 }],
  "payment": { "provider": "sslcommerz", "environment": "sandbox",
    "intentId": "RET8F3K2Q_pi_1", "checkoutUrl": "https://sandbox.sslcommerz.com/..." }
} }
```

Possible errors: `400 VALIDATION_ERROR`, `409 CONFLICT` (duplicate key/hash), `409 INSUFFICIENT_AVAILABILITY`, `410 HOLD_EXPIRED` (stale service state), `429 RATE_LIMITED`.

### 7.2 Payment intent — `POST /api/v1/bookings/:reference/payment-intent`

Body may be empty. Server re-checks hold expiry, uses the **stored** amount, and returns a checkout URL for a new attempt (`attempt` increments, new `tran_id`). Same idempotency key returns the original URL. Wrong owner → 404; terminal booking status → `409 CONFLICT`.

### 7.3 Ticket detail — `GET /api/v1/tickets/:ticketNumber`

```json
{ "data": {
  "ticketNumber": "TKT000001", "bookingReference": "RET8F3K2Q", "status": "CONFIRMED",
  "train": { "number": "101", "name": "Sample Express" }, "serviceDate": "2026-12-10",
  "from": { "code": "DAC", "name": "Dhaka (Kamalapur)", "departureAt": "2026-12-09T22:30:00.000Z" },
  "to": { "code": "CMP", "name": "Chittagong", "arrivalAt": "2026-12-10T08:20:00.000Z" },
  "passenger": { "name": "Sumi Ahmed", "age": 28, "gender": "F" },
  "seatNumber": 1, "fareMinor": 45000, "currency": "BDT"
} }
```

## 8. Staff and admin endpoints

| Method | Path | Role | Purpose | Reason required |
|---|---|---|---|---|
| GET/POST | `/api/v1/admin/stations` | OP/ADMIN | List/create stations | POST only |
| PATCH | `/api/v1/admin/stations/:id` | OP/ADMIN | Edit/deactivate | Yes |
| GET/POST | `/api/v1/admin/trains` | OP/ADMIN | List/create templates | POST only |
| PATCH | `/api/v1/admin/trains/:id` | OP/ADMIN | Edit template | Yes |
| POST | `/api/v1/admin/services/generate` | OP/ADMIN | Generate dated services from template | Yes |
| PATCH | `/api/v1/admin/services/:id` | OP/ADMIN | Publish/archive | Yes |
| PUT | `/api/v1/admin/services/:id/pricing` | OP/ADMIN | Set fare and capacity | Yes |
| GET | `/api/v1/admin/inventory/:serviceId` | OP/ADMIN | Segment counters | — |
| GET | `/api/v1/admin/bookings?status=&q=&limit=&cursor=` | OP/ADMIN | Booking search (audited) | — |
| GET | `/api/v1/admin/audit-logs` | ADMIN | Audit trail | — |
| GET/PATCH | `/api/v1/admin/users/:id` | ADMIN | Role management | Yes |
| GET | `/api/v1/admin/email-logs` | ADMIN | Email delivery status | — |
| PATCH | `/api/v1/admin/settings` | ADMIN | Hold TTL, email config | Yes |

**Capacity guard:** `PUT .../pricing` accepts `capacity` 1–100 and rejects any value below the maximum `confirmed` counter on any segment (`409 CONFLICT`, BR-14). Fare changes never alter existing bookings (E-06).

**No cancellation/refund endpoint exists in MVP** — `DELETE /bookings/:ref`, `POST /bookings/:ref/cancel`, and `/refunds/*` are deliberately absent (D-07).

## 9. Internal scheduled endpoints

| Method | Path | Purpose |
|---|---|---|
| POST | `/api/v1/internal/expire-holds` | Expire stale holds, release seats |
| POST | `/api/v1/internal/dispatch-email` | Claim and send queued emails |
| POST | `/api/v1/internal/reconcile` | Inventory/payment/email drift report |

Auth: `Authorization: Bearer <CRON_SECRET>` + scheduler header verification (`x-vercel-cron-schedule`, `vercel-cron/1.0`). Invoked by Vercel Schedules roughly every minute (expiry/email) and hourly (reconciliation). These endpoints are never reachable with a browser session and are not part of the public OpenAPI spec.

## 10. Double-booking prevention

```mermaid
sequenceDiagram
    actor U as Passenger
    participant A as API
    participant D as MongoDB
    U->>A: POST /bookings (from=0, to=2, n=2)
    A->>A: validate journey + passenger cap + window
    A->>D: txn: check idempotency key
    A->>D: txn: for segments 0,1 - update where held+confirmed+2 ≤ capacity
    alt capacity guard fails
        D-->>A: no match
        A-->>U: 409 INSUFFICIENT_AVAILABILITY
    else capacity ok
        A->>D: txn: insert reservations (seat, segment) - unique index
        alt duplicate key (seat already taken)
            D-->>A: E11000
            A->>A: retry next lowest free seat (bounded)
        else inserted
            A->>D: txn: insert booking AWAITING_PAYMENT + 2 pending tickets
            A->>D: txn: store idempotency response
            D-->>A: commit
            A-->>U: 201 + reference + checkout URL
        end
    end
```

Concurrent holds for the last seat are serialized by the guarded bucket update and the unique reservation index; exactly one returns `201`, the other returns `409` (E-01). Full schema detail: [database-design.md §7](database-design.md).

## 11. Payment consistency

```mermaid
sequenceDiagram
    participant B as Browser
    participant A as API
    participant G as SSLCommerz
    participant D as MongoDB
    A->>G: create session (server amount, tran_id)
    G-->>A: GatewayPageURL
    A-->>B: checkoutUrl
    B->>G: pays on hosted checkout
    G-->>A: IPN (server-to-server)
    A->>G: verify_sign + Order Validation API (val_id)
    G-->>A: VALID / VALIDATED + risk_level
    A->>D: txn: dedupe event; match tran_id/amount/currency
    alt booking AWAITING_PAYMENT and not expired and risk_level 0
        A->>D: held->confirmed; booking+tickets CONFIRMED; payment SUCCEEDED; outbox email
    else expired / failed / risky
        A->>D: insert payment.exception outbox entry; no confirmation
    end
    A-->>G: 200 OK
    B->>A: GET /payments/sslcommerz/success (UI only)
    A-->>B: status snapshot; never mutates state
    B->>A: GET /bookings/:reference (bounded polling)
    A-->>B: CONFIRMED + ticket numbers
```

Guarantees: no unpaid confirmation, no second charge from a replayed IPN, no state change from a forged browser redirect, and a visible outcome for paid-after-expiry without a refund (D-17).

## 12. Pagination, filtering, duplicate requests

| Concern | Rule |
|---|---|
| Pagination | Cursor-based on every list; stable sort `(departureAt, _id)` for search, `(createdAt, _id)` for bookings/logs |
| Filtering | Search: `from`, `to`, `date`; bookings: `status`; staff bookings: `status`, `q` (reference or train number); audit: `entityType`, `actorId` |
| Duplicate hold/intent | `Idempotency-Key` + request hash: same key/hash → cached response; same key/different hash → `409 CONFLICT` |
| Duplicate IPN | Unique `(provider, eventId)` → `200 OK` no-op; one email only |
| Duplicate email request | Owner-scoped and rate-limited; outbox dedupe by booking + ticket set |
| Rate limits | Search 60/min per IP; auth 10/min per IP; booking 5/min per user; intent 5/10min per booking; webhook signature required |

## 13. Security notes

- RBAC is enforced server-side in middleware; UI hiding is never the control (FR-022).
- Zod schemas reject unknown fields and `$`/`.` in user-controlled object keys (NoSQL injection).
- Booking/ticket queries always include the session `userId`; other users' references return 404.
- Store credentials, `CRON_SECRET`, and webhook secrets are server-only and never logged.
- Webhook payloads are stored sanitized; no raw card or credential data.
- All staff mutations require `reason` and write an audit entry.

## 14. Deferred endpoints (future version — do NOT implement in MVP)

| Future endpoint | Enables | Dependency |
|---|---|---|
| `POST /api/v1/bookings/:reference/cancel` | Ticket cancellation + fee preview | DFR-070 |
| `POST /api/v1/refunds` / `GET /api/v1/refunds/:id` | Refund request/status | DFR-071 |
| `POST /api/v1/services/:id/cancel` | Mass cancellation/refund | DFR-074 |
| `POST /api/v1/bookings/:reference/waitlist` | Waitlist promotion | DFR-072 |
| `?class=` filters, quota fields | Classes/quotas | DFR-073 |

These are listed only so the current contract stays additive. No route, schema field, or status value for them is part of MVP.

## 15. Consistency review checklist

- [x] Routes match [07-api-design.md](07-api-design.md); no endpoint removed or silently renamed.
- [x] No cancellation/refund endpoint in MVP (D-07).
- [x] Amount rules match BR-05/FR-040 (10.00–500000.00 BDT, server-derived).
- [x] IPN validation steps match [14-technology-decisions.md](14-technology-decisions.md) and BR-08.
- [x] Ownership, RBAC, and audit rules match §03 and FR-022/051/060/062.
- [x] Pagination/errors/idempotency match §07 conventions.
- [x] Deferred decisions D-09/D-17/D-18/D-20/D-21 have conservative behavior.
- [x] Mermaid diagrams use valid flowchart/sequence syntax.

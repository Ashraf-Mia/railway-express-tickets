# 07 — API Design (MVP)

> **Detailed contract:** [api-design.md](api-design.md) holds the authoritative request/response schemas, ownership rules, error catalog, and consistency diagrams. This file remains the concise MVP summary.

## 7.1 Conventions

- Base `/api/v1`; Better Auth endpoints at `/api/auth/*` (verify exact paths against installed version).
- Same origin as the web app on Vercel — no CORS configuration needed for browser calls.
- JSON only, UTF-8; travel dates `YYYY-MM-DD` in `Asia/Dhaka`; timestamps ISO 8601 UTC.
- Money: integer paisa + `currency: "BDT"`. No travel class fields.
- `Idempotency-Key` required on `POST /bookings` and payment-intent creation.
- Pagination: `?limit=20&cursor=…` → `{ data, page: { nextCursor, hasMore } }`.
- `X-Request-Id` accepted/echoed and included in errors.
- Scheduled endpoints require `Authorization: Bearer <CRON_SECRET>` (plus scheduler header verification) and are never reachable from the browser with a user session.

## 7.2 Error format

```json
{ "error": { "code": "INSUFFICIENT_AVAILABILITY",
  "message": "Seats are no longer available for this journey.",
  "requestId": "req_01J9...", "details": {} } }
```

| Code | HTTP | Meaning |
|---|---|---|
| `VALIDATION_ERROR` | 400 | Invalid input (`details.fieldErrors`) |
| `UNAUTHORIZED` | 401 | No/invalid session |
| `FORBIDDEN` | 403 | Insufficient role |
| `NOT_FOUND` | 404 | Missing or out-of-scope resource |
| `CONFLICT` | 409 | Invalid state transition / duplicate |
| `INSUFFICIENT_AVAILABILITY` | 409 | Capacity/seat check failed |
| `HOLD_EXPIRED` | 410 | Hold no longer valid |
| `PAYMENT_VERIFICATION_FAILED` | 400 | Bad signature/amount mismatch |
| `RATE_LIMITED` | 429 | `Retry-After` header present |
| `INTERNAL` | 500 | Generic message; details logged server-side |

No stack traces, DB errors, secrets, or other users' data in responses.

## 7.3 Public endpoints

| Method | Path | Purpose |
|---|---|---|
| GET | `/health/live`, `/health/ready` | Liveness/readiness (ready checks DB) |
| GET | `/api/v1/stations?q=&limit=` | Station typeahead |
| GET | `/api/v1/trains/:id` | Train template + stops |
| GET | `/api/v1/services/search?from=&to=&date=&limit=&cursor=` | Search services |
| GET | `/api/v1/services/:id` | Service detail + stops + fare + availability |
| POST | `/api/v1/webhooks/payments/sslcommerz` | SSLCommerz IPN (authoritative confirmation; server-validated) |
| POST | `/api/v1/webhooks/payments/mock` | Signed mock event for local dev/tests only |
| GET | `/api/v1/payments/sslcommerz/success`, `/fail`, `/cancel` | Browser return URLs — UI status only; never confirm a booking |

### Search example

```
GET /api/v1/services/search?from=DAC&to=CMP&date=2026-12-10
```
```json
{ "data": [{
  "id": "66e1...",
  "train": { "number": "101", "name": "Subarna Express" },
  "departureAt": "2026-12-10T04:30:00.000Z",
  "arrivalAt": "2026-12-10T14:20:00.000Z",
  "durationMinutes": 590,
  "fromStopIndex": 0, "toStopIndex": 6,
  "availableSeats": 12,
  "fareMinor": 45000, "currency": "BDT"
}], "page": { "nextCursor": null, "hasMore": false } }
```

### Payment notification examples

**SSLCommerz IPN** (server-to-server; authoritative):
```
POST /api/v1/webhooks/payments/sslcommerz
Content-Type: application/x-www-form-urlencoded or application/json (per gateway config)
```
```json
{ "tran_id": "RET8F3K2Q_pi_123", "val_id": "231129114522...", "amount": "900.00",
  "currency": "BDT", "status": "VALID", "store_id": "..." }
```
Rules: verify `verify_sign`; call the Order Validation API (`sandbox.sslcommerz.com/validator/api/validationserverAPI.php` or live `securepay.sslcommerz.com/...`) with `val_id`, `store_id`, `store_passwd`, `v=1`, `format=json`; require status `VALID` or `VALIDATED`; compare `tran_id`, amount, and currency to the stored intent; require `risk_level = 0` (D-21); dedupe by `(provider, tran_id:val_id)`; never trust the IPN body alone; respond 200 quickly and enqueue heavy work. Browser return URLs (`/success`, `/fail`, `/cancel`) only render a status page and must never mutate booking state. Official reference and amount range (10.00–500000.00 BDT): [14-technology-decisions.md](14-technology-decisions.md).

**Mock provider** (local dev/tests only):
```
POST /api/v1/webhooks/payments/mock
X-Webhook-Signature: <HMAC-SHA256 of raw body>
```
```json
{ "eventId": "evt_7f1c", "type": "payment.succeeded",
  "bookingReference": "RET8F3K2Q", "providerIntentId": "pi_mock_123",
  "amountMinor": 90000, "currency": "BDT", "occurredAt": "2026-11-29T11:22:00Z" }
```
Rules: verify HMAC against raw body; dedupe by `(provider, eventId)`; compare amount to stored booking snapshot.

## 7.4 Passenger endpoints

All require a Better Auth session.

| Method | Path | Purpose |
|---|---|---|
| GET | `/api/v1/me` | Current user + role |
| GET/POST | `/api/v1/passengers` | List/create saved profiles |
| PATCH/DELETE | `/api/v1/passengers/:id` | Update/remove profile |
| POST | `/api/v1/bookings` | Create hold (`Idempotency-Key`) |
| GET | `/api/v1/bookings` | List own bookings |
| GET | `/api/v1/bookings/:reference` | Detail + tickets (lazy expiry runs here) |
| POST | `/api/v1/bookings/:reference/payment-intent` | Create/retry intent (lazy expiry runs here) |
| POST | `/api/v1/bookings/:reference/resend-email` | Resend ticket email (FR-052) |
| GET | `/api/v1/tickets/:ticketNumber` | Ticket detail |

### Create hold

`POST /api/v1/bookings`, header `Idempotency-Key: 7f1c…`
```json
{ "serviceId": "66e1...", "fromStopIndex": 0, "toStopIndex": 6,
  "passengers": [{ "name": "Sumi Ahmed", "age": 28, "gender": "F", "passengerProfileId": null }] }
```
Response `201`:
```json
{ "data": { "reference": "RET8F3K2Q", "status": "AWAITING_PAYMENT",
  "holdExpiresAt": "2026-11-29T12:10:00.000Z",
  "amountMinor": 90000, "currency": "BDT",
  "payment": { "provider": "sslcommerz", "checkoutUrl": "https://sandbox.sslcommerz.com/...",
    "intentId": "RET8F3K2Q_pi_123", "environment": "sandbox" } } }
```
Client-supplied amounts are ignored/rejected. Same idempotency key returns the original response. The payable total must satisfy SSLCommerz's 10.00–500000.00 BDT range. In local development with `PAYMENT_PROVIDER=mock`, `provider` is `mock` and the checkout URL points to a local mock page that emits a signed mock event. `tran_id` is unique per payment attempt (max 30 characters) and derived server-side from the booking reference plus attempt number.

## 7.5 Staff endpoints

| Method | Path | Role | Purpose |
|---|---|---|---|
| GET | `/api/v1/admin/bookings?status=&q=` | Operator/Admin | Search bookings (audited) |
| GET/POST | `/api/v1/admin/stations` | Operator/Admin | Station catalog |
| PATCH | `/api/v1/admin/stations/:id` | Operator/Admin | Deactivate/edit |
| GET/POST | `/api/v1/admin/trains` | Operator/Admin | Train templates |
| PATCH | `/api/v1/admin/trains/:id` | Operator/Admin | Edit template |
| POST | `/api/v1/admin/services/generate` | Operator/Admin | Generate dated services |
| PATCH | `/api/v1/admin/services/:id` | Operator/Admin | Publish/archive, reason required |
| PUT | `/api/v1/admin/services/:id/pricing` | Operator/Admin | Set fare (1–100 capacity guard) |
| GET | `/api/v1/admin/inventory/:serviceId` | Operator/Admin | Segment counters |
| GET | `/api/v1/admin/audit-logs` | Admin | Audit trail |
| GET/PATCH | `/api/v1/admin/users/:id` | Admin | Role management |
| GET | `/api/v1/admin/email-logs` | Admin | Email delivery status |
| PATCH | `/api/v1/admin/settings` | Admin | Hold TTL, email config |

No cancellation/refund endpoints in MVP.

## 7.6 Internal cron endpoints

| Method | Path | Purpose |
|---|---|---|
| POST | `/api/v1/internal/expire-holds` | Expire stale holds and release seats |
| POST | `/api/v1/internal/dispatch-email` | Claim and send queued emails |
| POST | `/api/v1/internal/reconcile` | Inventory/payment/email drift report |

Protected by `CRON_SECRET`; invoked by Vercel Schedules (Cron Jobs are legacy) roughly every minute for expiry/email and hourly for reconciliation. Scheduler requests carry `x-vercel-cron-schedule` and `vercel-cron/1.0` user agent.

## 7.7 Rate limits (proposed)

| Scope | Limit |
|---|---|
| Search (per IP) | 60/min |
| Auth (per IP) | 10/min |
| Booking (per user) | 5/min — no lifetime cap |
| Payment intent (per booking) | 5/10 min |
| Webhook | Signature required + provider rate limit |

## 7.8 Documentation generation

Zod schemas in `packages/shared` → OpenAPI 3.1 via `zod-to-openapi`; generated spec served at `/api/v1/openapi.json` behind auth outside production. Contract tests compare documented examples to runtime responses.

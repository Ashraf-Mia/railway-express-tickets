# 06 — Database Design (MongoDB, MVP)

> **Detailed design:** [database-design.md](database-design.md) holds the authoritative BSON schemas, validation rules, sample documents, indexing strategy, and scalability notes. This file remains the concise MVP summary.

## 6.1 Principles

- Reference mutable entities; snapshot immutable history (price, passenger, stops).
- Embed small lists read together (service stops, booking passengers).
- Unique indexes enforce invariants; application services enforce referential integrity.
- No travel class field: one capacity and one fare per service.
- Max 100 seats per service; all money in paisa.

## 6.2 Collection map

```mermaid
erDiagram
    USERS ||--o{ BOOKINGS : places
    USERS ||--o{ PASSENGER_PROFILES : owns
    TRAINS ||--o{ SERVICES : generates
    SERVICES ||--o{ INVENTORY_BUCKETS : has
    SERVICES ||--o{ SEAT_RESERVATIONS : has
    BOOKINGS ||--|{ TICKETS : contains
    BOOKINGS ||--o| PAYMENTS : funded_by
    BOOKINGS ||--o{ OUTBOX_EVENTS : emits
```

Better Auth owns `users`, `sessions`, `accounts`, `verification` collections. Application collections reference the Better Auth user `_id`.

## 6.3 Collections

### `stations`
```ts
{ _id, code: string /* unique, uppercase */, name: string, city: string,
  active: boolean, createdAt, updatedAt }
```
Indexes: `{ code: 1 }` unique; `{ name: "text", city: "text" }`.

### `trains` (template)
```ts
{ _id, number: string /* unique */, name: string, type: string, active: boolean,
  stops: [{ stationId: ObjectId, sequence: number, arrivalMinutes?: number,
            departureMinutes?: number, dayOffset: number }],
  capacity: number /* 1..100 */, createdAt, updatedAt }
```
Indexes: `{ number: 1 }` unique; `{ active: 1 }`.

### `services` (dated, bookable)
```ts
{ _id, trainId: ObjectId, serviceDate: "YYYY-MM-DD",
  status: "DRAFT" | "PUBLISHED" | "ARCHIVED",
  stops: [{ stationId, sequence, arrivalAt: Date, departureAt: Date, dayOffset }],
  capacity: number /* <=100 */, fareMinor: number /* paisa */, currency: "BDT",
  departureAt: Date, arrivalAt: Date, version: number, publishedAt?, createdAt, updatedAt }
```
Indexes: `{ trainId: 1, serviceDate: 1 }` unique; `{ serviceDate: 1, status: 1, departureAt: 1 }`; `{ "stops.stationId": 1, serviceDate: 1 }`.

### `inventoryBuckets`
```ts
{ _id, serviceId: ObjectId, segmentIndex: number /* 0..n-2 */,
  capacity: number, held: number, confirmed: number, version: number, updatedAt }
```
Index: `{ serviceId: 1, segmentIndex: 1 }` **unique**.  
Guard: update only if `held + confirmed + n ≤ capacity`.

### `seatReservations`
```ts
{ _id, serviceId: ObjectId, seatNumber: number /* 1..100 */, segmentIndex: number,
  bookingId: ObjectId, ticketId: ObjectId, status: "HELD" | "CONFIRMED", createdAt }
```
Indexes: `{ serviceId: 1, seatNumber: 1, segmentIndex: 1 }` **unique**; `{ bookingId: 1 }`; `{ ticketId: 1 }`.

### `bookings`
```ts
{ _id, reference: string /* unique, opaque */, userId: ObjectId, serviceId: ObjectId,
  fromStopIndex: number, toStopIndex: number,
  passengers: [{ name, age, gender, passengerProfileId? }] /* snapshot */,
  status: "AWAITING_PAYMENT" | "CONFIRMED" | "EXPIRED" | "PAYMENT_FAILED",
  pricing: { amountMinor: number, currency: "BDT", fareSnapshotMinor: number },
  holdExpiresAt?: Date, confirmedAt?: Date, paymentRef?: string,
  createdAt, updatedAt }
```
Indexes: `{ reference: 1 }` unique; `{ userId: 1, createdAt: -1 }`; `{ serviceId: 1, status: 1 }`; `{ status: 1, holdExpiresAt: 1 }`.

### `tickets`
```ts
{ _id, bookingId: ObjectId, userId: ObjectId, ticketNumber: string /* unique */,
  serviceId: ObjectId, fromStopIndex, toStopIndex,
  passenger: { name, age, gender }, seatNumber: number,
  fareMinor: number, currency: "BDT",
  status: "PENDING" | "CONFIRMED" | "VOID", createdAt, updatedAt }
```
Indexes: `{ ticketNumber: 1 }` unique; `{ bookingId: 1 }`; `{ userId: 1, createdAt: -1 }`.

### `payments`
```ts
{ _id, bookingId: ObjectId, provider: "mock" | "sslcommerz",
  providerEnvironment: "sandbox" | "live" | "test",
  providerIntentId: string /* SSLCommerz tran_id */,
  amountMinor: number, currency: "BDT",
  status: "PENDING" | "SUCCEEDED" | "FAILED",
  valId?: string, providerStatus?: string,
  providerEventIds: string[], createdAt, updatedAt }
```
Indexes: `{ provider: 1, providerIntentId: 1 }` unique; `{ bookingId: 1 }`; `{ status: 1, createdAt: 1 }`. Mock and SSLCommerz payments share this shape; only `provider`, `providerEnvironment`, and validation fields differ.

### `webhookEvents`
```ts
{ _id, provider: "sslcommerz" | "mock", eventId: string /* e.g. tran_id:val_id */,
  eventType: string, payload: object /* sanitized */, validationPassed: boolean,
  processedAt?, error?, receivedAt }
```
Index: `{ provider: 1, eventId: 1 }` **unique**. For SSLCommerz, `eventId` is derived from the validated transaction reference (typically `tran_id` + `val_id`), so a replayed IPN is a no-op.

### `idempotencyKeys`
```ts
{ _id, userId: ObjectId, key: string, endpoint: string, requestHash: string,
  responseStatus: number, responseBody: object, expiresAt: Date, createdAt }
```
Indexes: `{ userId: 1, endpoint: 1, key: 1 }` unique; TTL on `expiresAt`.

### `outboxEvents`
```ts
{ _id, type: "ticket.email" | "expiry.notice" | "payment.exception",
  payload: object, status: "PENDING" | "PROCESSING" | "SENT" | "FAILED",
  attempts: number, leaseUntil?: Date, availableAt: Date, createdAt }
```
Index: `{ status: 1, availableAt: 1 }`; `{ leaseUntil: 1 }`.

### `emailLogs`
```ts
{ _id, outboxEventId: ObjectId, to: string, subject: string,
  providerMessageId?: string, status: "SENT" | "FAILED", error?, createdAt }
```
Indexes: `{ outboxEventId: 1 }`; `{ createdAt: -1 }`. No passenger PII beyond recipient email.

### `auditLogs`
```ts
{ _id, actorId: ObjectId, actorRole: string, action: string,
  entityType: string, entityId: string, before?, after?, reason?,
  ip?, userAgent?, requestId?, createdAt }
```
Indexes: `{ entityType: 1, entityId: 1, createdAt: -1 }`; `{ actorId: 1, createdAt: -1 }`. Append-only.

### `passengerProfiles`
```ts
{ _id, userId: ObjectId, label: string, name: string, age: number,
  gender: string, createdAt, updatedAt }
```
Index: `{ userId: 1, label: 1 }` unique.

### Phase 2 only (do not create in MVP)
`refunds`, `waitlistEntries`, `fareRules`, `classConfigs`.

## 6.4 Transaction boundaries

| Use case | Documents | Atomic? |
|---|---|---|
| Hold | idempotencyKeys, inventoryBuckets (n), seatReservations (n), bookings, tickets | Yes |
| Confirm | webhookEvents (validated IPN), payments, bookings, tickets, inventoryBuckets, outboxEvents | Yes (DB); gateway validation happens before the transaction |
| Expire | bookings, inventoryBuckets, seatReservations, outboxEvents | Yes |
| Payment failure | bookings, tickets, inventoryBuckets, seatReservations | Yes |
| Fare/capacity edit | services/inventoryBuckets + auditLogs | Yes |
| Email send | outboxEvents + external provider + emailLogs | No — lease + idempotency |

## 6.5 Operations

- Indexes created by versioned migration scripts, never ad hoc in production.
- Atlas PITR enabled; quarterly restore drill.
- Retention: audit logs ≥ 12 months (D-09), webhook events 30–90 days, idempotency keys 24 h, expired bookings 30 days.
- Search projections exclude passenger PII.
- Local development requires a single-node replica set for transactions (`docker-compose.yml`).

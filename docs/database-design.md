# Database Design — MongoDB (Production Detail)

> **Status:** Authoritative deep-dive. The concise MVP summary remains [06-database-design.md](06-database-design.md); this document expands it with exact BSON types, validation, samples, and design justification. Scope lock: [15-deferred-backlog.md](15-deferred-backlog.md).

## 1. Scope and assumptions

| Assumption | Basis |
|---|---|
| One flat fare and one capacity (≤100) per service; no class/quota fields | D-04, D-12, BR-14 |
| Cancellation, refunds, waitlist are **not implemented in MVP** | D-07, DFR-070…074 |
| Money = integer **paisa** (`int32`) + `currency: "BDT"`; max payable 50,000,000 paisa | D-05, BR-05, FR-040 |
| Dates stored as UTC `Date`; `serviceDate` stored as `"YYYY-MM-DD"` string (stable local calendar key) | D-05, §06 |
| MongoDB **replica set required** (multi-document transactions); Atlas M10+ in production | D-10, NFR-012 |
| Better Auth owns `users`, `sessions`, `accounts`, `verification`; we only reference `users._id` | D-06 |
| PII limited to name/age/gender; no ID numbers or card data | D-09, NFR-006 |
| Driver passes the same `session` to **every** operation inside a transaction | Official MongoDB guidance, [14](14-technology-decisions.md) |

### Unresolved decisions (do not implement without approval)

| ID | Item | MVP DB behavior |
|---|---|---|
| D-09 | Retention/PII details | Audit ≥12 months, webhook events 90 days, idempotency keys 24 h |
| D-17 | Valid payment after expiry | Store an `outboxEvents` entry of type `payment.exception`; no refund data |
| D-18 | Passenger cap | 10 per booking, no per-user lifetime collection |
| D-20 | SSLCommerz live credentials | Sandbox default; no schema impact |
| D-21 | `risk_level = 1` | `payment.exception` outbox entry; no confirmation |

## 2. Collection inventory

| Collection | Owner | Purpose | Growth | MVP? |
|---|---|---|---|---|
| `users`, `sessions`, `accounts`, `verification` | Better Auth | Identity and sessions | Linear with users | Yes (not designed here) |
| `stations` | App | Station catalog | Low | Yes |
| `trains` | App | Train templates | Low | Yes |
| `services` | App | Dated bookable instances + materialized stops | High (days × trains) | Yes |
| `inventoryBuckets` | App | Per-segment counters (hot documents) | services × segments | Yes |
| `seatReservations` | App | Per-seat/segment exclusivity | bookings × passengers × segments | Yes |
| `bookings` | App | Hold and lifecycle state | High | Yes |
| `tickets` | App | One document per passenger | High | Yes |
| `passengerProfiles` | App | Saved passenger details | Linear with users | Yes |
| `payments` | App | Payment intents and outcomes | Linear with bookings | Yes |
| `webhookEvents` | App | Provider event dedupe + audit | Linear with payments | Yes |
| `idempotencyKeys` | App | Duplicate request suppression | Short-lived | Yes |
| `outboxEvents` | App | Email, expiry side effects, exceptions | Linear with bookings | Yes |
| `emailLogs` | App | Delivery attempts | Linear with outbox | Yes |
| `auditLogs` | App | Staff/security append-only trail | Linear with mutations | Yes |
| `cancellations`, `refunds` | App | Future money-back workflow | — | **No** (DFR-070/071) |
| `waitlistEntries`, `fareRules`, `classConfigs` | App | Future flexibility | — | **No** (DFR-072/073) |

## 3. Relationship diagram

```mermaid
erDiagram
    USERS {
        ObjectId _id PK
        string email UK
        string role
    }
    STATIONS {
        ObjectId _id PK
        string code UK
        string name
        boolean active
    }
    TRAINS {
        ObjectId _id PK
        string number UK
        int32 capacity
        boolean active
    }
    TRAIN_STOPS {
        ObjectId stationId FK
        int32 sequence
        int32 dayOffset
    }
    SERVICES {
        ObjectId _id PK
        ObjectId trainId FK
        string serviceDate
        string status
        int32 capacity
        int32 fareMinor
    }
    SERVICE_STOPS {
        ObjectId stationId FK
        int32 sequence
        date arrivalAt
        date departureAt
    }
    INVENTORY_BUCKETS {
        ObjectId _id PK
        ObjectId serviceId FK
        int32 segmentIndex
        int32 held
        int32 confirmed
    }
    SEAT_RESERVATIONS {
        ObjectId _id PK
        ObjectId serviceId FK
        int32 seatNumber
        int32 segmentIndex
        ObjectId bookingId FK
        string status
    }
    BOOKINGS {
        ObjectId _id PK
        string reference UK
        ObjectId userId FK
        ObjectId serviceId FK
        string status
        int32 amountMinor
    }
    TICKETS {
        ObjectId _id PK
        string ticketNumber UK
        ObjectId bookingId FK
        int32 seatNumber
        string status
    }
    PASSENGER_PROFILES {
        ObjectId _id PK
        ObjectId userId FK
        string label
    }
    PAYMENTS {
        ObjectId _id PK
        ObjectId bookingId FK
        string providerIntentId UK
        string status
        int32 amountMinor
    }
    WEBHOOK_EVENTS {
        ObjectId _id PK
        string eventId UK
        boolean validationPassed
    }
    IDEMPOTENCY_KEYS {
        ObjectId _id PK
        string key
        string endpoint
    }
    OUTBOX_EVENTS {
        ObjectId _id PK
        string type
        string status
    }
    EMAIL_LOGS {
        ObjectId _id PK
        ObjectId outboxEventId FK
        string status
    }
    AUDIT_LOGS {
        ObjectId _id PK
        ObjectId actorId FK
        string action
    }

    USERS ||--o{ BOOKINGS : places
    USERS ||--o{ PASSENGER_PROFILES : owns
    USERS ||--o{ AUDIT_LOGS : acts
    STATIONS ||--o{ TRAIN_STOPS : referenced_by
    TRAINS ||--o{ TRAIN_STOPS : defines
    TRAINS ||--o{ SERVICES : generates
    STATIONS ||--o{ SERVICE_STOPS : referenced_by
    SERVICES ||--o{ SERVICE_STOPS : materializes
    SERVICES ||--o{ INVENTORY_BUCKETS : has
    SERVICES ||--o{ SEAT_RESERVATIONS : has
    SERVICES ||--o{ BOOKINGS : booked_on
    BOOKINGS ||--|{ TICKETS : contains
    BOOKINGS ||--o{ SEAT_RESERVATIONS : holds
    BOOKINGS ||--o| PAYMENTS : funded_by
    BOOKINGS ||--o{ OUTBOX_EVENTS : emits
    PAYMENTS ||--o{ WEBHOOK_EVENTS : verified_by
    OUTBOX_EVENTS ||--o{ EMAIL_LOGS : produces
```

## 4. Embedding vs referencing

| Data | Decision | Reason |
|---|---|---|
| Train template stops | **Embed** in `trains.stops` | Small (≤~20), always read with the train, edited as a unit |
| Published service stops | **Embed** in `services.stops` | Materialized snapshot at publish; immune to later template edits (BR/E-07) |
| Booking passengers | **Embed** in `bookings.passengers` | ≤10, read with booking, must survive profile deletion (E-14) |
| Ticket passenger | **Embed** in `tickets.passenger` | E-ticket must be self-contained and immutable |
| `user ↔ booking` | **Reference** `userId` | User data mutable; no PII duplication in booking reads |
| `service ↔ booking/ticket` | **Reference** `serviceId` | Service is large; referenced by many bookings |
| `booking ↔ payment` | **Reference** + unique payment intent | One intent per booking attempt; amount compared to snapshot |
| `station ↔ stop` | **Reference** `stationId` | Station name/city mutable; optional denormalized `stationCode` in stops (see §10) |
| Inventory counters | **Separate documents** | Hot counters must be independently guarded in a single-document update |
| Seat reservations | **Separate documents** | Need a unique compound index across (service, seat, segment) |

## 5. Collection schemas and samples

Conventions: `ObjectId` = BSON ObjectId, `int32` = BSON 32-bit integer, `date` = BSON Date (UTC), `string` = UTF-8, `bool` = BSON boolean, `object` = embedded document, `array` = BSON array. `createdAt`/`updatedAt` are `date` on every app-owned collection unless stated otherwise. All samples use one consistent journey: 2 passengers, DAC → CMP, 45000 paisa each = 90000 paisa (900 BDT), reference `RET8F3K2Q`.

### 5.1 Auth-owned collections (not designed here)

`users`, `sessions`, `accounts`, `verification` are created and indexed by Better Auth. We reference `users._id` as `ObjectId` and read `role` from the user document. Do not add application fields to these collections; store app-specific data in `passengerProfiles` and `bookings`.

### 5.2 `stations`

| Field | BSON type | Constraint |
|---|---|---|
| `_id` | ObjectId | Generated |
| `code` | string | Uppercase, 2–8 chars, unique, immutable after creation |
| `name` | string | 1–120 chars, trimmed |
| `city` | string | 1–120 chars |
| `active` | bool | Inactive stations excluded from search (FR-001) |
| `createdAt`, `updatedAt` | date | Server-set |

**Indexes:** `{ code: 1 }` unique; `{ name: "text", city: "text" }`; `{ active: 1, name: 1 }`.

```json
{ "_id": "66f0b1b2c3d4e5f607182901", "code": "DAC", "name": "Dhaka (Kamalapur)",
  "city": "Dhaka", "active": true,
  "createdAt": "2026-11-01T06:00:00.000Z", "updatedAt": "2026-11-01T06:00:00.000Z" }
```

### 5.3 `trains` (template)

| Field | BSON type | Constraint |
|---|---|---|
| `_id` | ObjectId | Generated |
| `number` | string | Unique, 1–20 chars |
| `name` | string | 1–120 chars |
| `type` | string | e.g. `Express`, `Intercity` |
| `active` | bool | Deactivation preserves history |
| `stops` | array | ≥2 items; `sequence` strictly increasing |
| `stops[].stationId` | ObjectId | Ref `stations._id` |
| `stops[].sequence` | int32 | 0…n−1, unique within array |
| `stops[].arrivalMinutes` | int32? | Minutes from template origin; first stop may be null |
| `stops[].departureMinutes` | int32? | Last stop may be null; `arrival ≤ departure` when both present |
| `stops[].dayOffset` | int32 | 0…2 |
| `capacity` | int32 | 1–100 (BR-14) |
| `createdAt`, `updatedAt` | date | Server-set |

**Indexes:** `{ number: 1 }` unique; `{ active: 1 }`.

```json
{ "_id": "66f0c1b2c3d4e5f607182903", "number": "101", "name": "Sample Express",
  "type": "Express", "active": true, "capacity": 100,
  "stops": [
    { "stationId": "66f0b1b2c3d4e5f607182901", "sequence": 0, "arrivalMinutes": null, "departureMinutes": 0, "dayOffset": 0 },
    { "stationId": "66f0b1b2c3d4e5f607182911", "sequence": 1, "arrivalMinutes": 120, "departureMinutes": 125, "dayOffset": 0 },
    { "stationId": "66f0b1b2c3d4e5f607182902", "sequence": 2, "arrivalMinutes": 590, "departureMinutes": null, "dayOffset": 0 }
  ],
  "createdAt": "2026-11-01T06:00:00.000Z", "updatedAt": "2026-11-01T06:00:00.000Z" }
```

### 5.4 `services` (dated, bookable)

| Field | BSON type | Constraint |
|---|---|---|
| `_id` | ObjectId | Generated |
| `trainId` | ObjectId | Ref `trains._id` |
| `serviceDate` | string | `YYYY-MM-DD`, validated calendar date |
| `status` | string | `DRAFT` / `PUBLISHED` / `ARCHIVED` |
| `stops` | array | Materialized at publish; never edited in place after publish |
| `stops[].stationId` | ObjectId | Ref `stations._id` |
| `stops[].sequence` | int32 | 0…n−1 |
| `stops[].arrivalAt`, `stops[].departureAt` | date | UTC; `arrival ≤ departure` |
| `stops[].dayOffset` | int32 | 0…2; drives "+1 day" UI |
| `capacity` | int32 | 1–100 |
| `fareMinor` | int32 | 0–50,000,000 paisa |
| `currency` | string | Constant `"BDT"` |
| `departureAt`, `arrivalAt` | date | Derived from stops, stored for fast sorting |
| `version` | int32 | Optimistic concurrency on edits |
| `publishedAt` | date? | Set when status becomes `PUBLISHED` |
| `createdAt`, `updatedAt` | date | Server-set |

**Indexes:** `{ trainId: 1, serviceDate: 1 }` unique; `{ serviceDate: 1, status: 1, departureAt: 1 }`; `{ "stops.stationId": 1, serviceDate: 1 }` (multikey); `{ status: 1, publishedAt: 1 }`.

```json
{ "_id": "66f0d1b2c3d4e5f607182904", "trainId": "66f0c1b2c3d4e5f607182903",
  "serviceDate": "2026-12-10", "status": "PUBLISHED", "capacity": 100,
  "fareMinor": 45000, "currency": "BDT", "version": 1,
  "departureAt": "2026-12-09T22:30:00.000Z", "arrivalAt": "2026-12-10T08:20:00.000Z",
  "publishedAt": "2026-11-05T09:00:00.000Z",
  "stops": [
    { "stationId": "66f0b1b2c3d4e5f607182901", "sequence": 0, "arrivalAt": null, "departureAt": "2026-12-09T22:30:00.000Z", "dayOffset": 0 },
    { "stationId": "66f0b1b2c3d4e5f607182911", "sequence": 1, "arrivalAt": "2026-12-10T00:30:00.000Z", "departureAt": "2026-12-10T00:35:00.000Z", "dayOffset": 0 },
    { "stationId": "66f0b1b2c3d4e5f607182902", "sequence": 2, "arrivalAt": "2026-12-10T08:20:00.000Z", "departureAt": null, "dayOffset": 0 }
  ],
  "createdAt": "2026-11-05T08:55:00.000Z", "updatedAt": "2026-11-05T09:00:00.000Z" }
```

### 5.5 `inventoryBuckets`

| Field | BSON type | Constraint |
|---|---|---|
| `_id` | ObjectId | Generated |
| `serviceId` | ObjectId | Ref `services._id` |
| `segmentIndex` | int32 | 0…`stops.length−2` |
| `capacity` | int32 | Snapshot of service capacity, ≤100 |
| `held` | int32 | ≥0 |
| `confirmed` | int32 | ≥0 |
| `version` | int32 | Incremented on every guarded update |
| `updatedAt` | date | Server-set |

**Index:** `{ serviceId: 1, segmentIndex: 1 }` **unique**.

**Invariant:** `0 ≤ held + confirmed ≤ capacity ≤ 100` on every segment.

```json
{ "_id": "66f2b1b2c3d4e5f60718290f", "serviceId": "66f0d1b2c3d4e5f607182904",
  "segmentIndex": 0, "capacity": 100, "held": 2, "confirmed": 0,
  "version": 1, "updatedAt": "2026-11-29T12:00:00.000Z" }
```

### 5.6 `seatReservations`

| Field | BSON type | Constraint |
|---|---|---|
| `_id` | ObjectId | Generated |
| `serviceId` | ObjectId | Ref `services._id` |
| `seatNumber` | int32 | 1…capacity |
| `segmentIndex` | int32 | 0…n−2 |
| `bookingId` | ObjectId | Ref `bookings._id` |
| `ticketId` | ObjectId | Ref `tickets._id` |
| `status` | string | `HELD` / `CONFIRMED` |
| `createdAt` | date | Server-set |

**Indexes:** `{ serviceId: 1, seatNumber: 1, segmentIndex: 1 }` **unique** (the double-booking barrier); `{ bookingId: 1 }`; `{ ticketId: 1 }`.

**Lifecycle:** inserted as `HELD`; flipped to `CONFIRMED` on validated IPN; **deleted** on expiry/payment failure so seats become reusable. Deletion is idempotent via the booking status guard.

```json
{ "_id": "66f2c1b2c3d4e5f607182910", "serviceId": "66f0d1b2c3d4e5f607182904",
  "seatNumber": 1, "segmentIndex": 0, "bookingId": "66f0e1b2c3d4e5f607182905",
  "ticketId": "66f0f1b2c3d4e5f607182906", "status": "HELD",
  "createdAt": "2026-11-29T12:00:00.000Z" }
```

### 5.7 `bookings`

| Field | BSON type | Constraint |
|---|---|---|
| `_id` | ObjectId | Generated |
| `reference` | string | Unique, opaque, uppercase alphanumeric (e.g. `RET8F3K2Q`) |
| `userId` | ObjectId | Ref `users._id` (owner) |
| `serviceId` | ObjectId | Ref `services._id` |
| `fromStopIndex`, `toStopIndex` | int32 | `0 ≤ from < to < stops.length` (BR-01) |
| `passengers` | array | 1–10 items (BR-11) |
| `passengers[].name` | string | 1–100 chars |
| `passengers[].age` | int32 | 1–120 |
| `passengers[].gender` | string | `M` / `F` / `O` |
| `passengers[].passengerProfileId` | ObjectId? | Optional; snapshot is independent |
| `status` | string | `AWAITING_PAYMENT` / `CONFIRMED` / `EXPIRED` / `PAYMENT_FAILED` |
| `pricing.amountMinor` | int32 | `fareSnapshotMinor × passengers.length`, 1000…50,000,000 |
| `pricing.currency` | string | `"BDT"` |
| `pricing.fareSnapshotMinor` | int32 | Immutable after hold (BR-05/E-06) |
| `holdExpiresAt` | date? | Present while `AWAITING_PAYMENT` |
| `confirmedAt` | date? | Set on confirmation |
| `paymentRef` | string? | Current `providerIntentId` (`tran_id`) |
| `createdAt`, `updatedAt` | date | Server-set |

**Indexes:** `{ reference: 1 }` unique; `{ userId: 1, createdAt: -1 }`; `{ serviceId: 1, status: 1 }`; `{ status: 1, holdExpiresAt: 1 }` (scheduler scan).

```json
{ "_id": "66f0e1b2c3d4e5f607182905", "reference": "RET8F3K2Q",
  "userId": "66f0a1b2c3d4e5f60718293a", "serviceId": "66f0d1b2c3d4e5f607182904",
  "fromStopIndex": 0, "toStopIndex": 2,
  "passengers": [
    { "name": "Sumi Ahmed", "age": 28, "gender": "F", "passengerProfileId": "66f1c1b2c3d4e5f60718290a" },
    { "name": "Rahim Ahmed", "age": 31, "gender": "M", "passengerProfileId": null }
  ],
  "status": "AWAITING_PAYMENT",
  "pricing": { "amountMinor": 90000, "currency": "BDT", "fareSnapshotMinor": 45000 },
  "holdExpiresAt": "2026-11-29T12:10:00.000Z", "confirmedAt": null,
  "paymentRef": "RET8F3K2Q_pi_1",
  "createdAt": "2026-11-29T12:00:00.000Z", "updatedAt": "2026-11-29T12:00:00.000Z" }
```

### 5.8 `tickets`

| Field | BSON type | Constraint |
|---|---|---|
| `_id` | ObjectId | Generated |
| `bookingId` | ObjectId | Ref `bookings._id` |
| `userId` | ObjectId | Ref `users._id` (owner shortcut for scoped reads) |
| `ticketNumber` | string | Unique, opaque |
| `serviceId` | ObjectId | Ref `services._id` |
| `fromStopIndex`, `toStopIndex` | int32 | Copied from booking |
| `passenger` | object | `{ name, age, gender }` snapshot |
| `seatNumber` | int32 | Must match a reservation for every journey segment |
| `fareMinor` | int32 | Equals booking `fareSnapshotMinor` |
| `currency` | string | `"BDT"` |
| `status` | string | `PENDING` / `CONFIRMED` / `VOID` |
| `createdAt`, `updatedAt` | date | Server-set |

**Indexes:** `{ ticketNumber: 1 }` unique; `{ bookingId: 1 }`; `{ userId: 1, createdAt: -1 }`.

```json
{ "_id": "66f0f1b2c3d4e5f607182906", "bookingId": "66f0e1b2c3d4e5f607182905",
  "userId": "66f0a1b2c3d4e5f60718293a", "ticketNumber": "TKT000001",
  "serviceId": "66f0d1b2c3d4e5f607182904", "fromStopIndex": 0, "toStopIndex": 2,
  "passenger": { "name": "Sumi Ahmed", "age": 28, "gender": "F" },
  "seatNumber": 1, "fareMinor": 45000, "currency": "BDT", "status": "PENDING",
  "createdAt": "2026-11-29T12:00:00.000Z", "updatedAt": "2026-11-29T12:00:00.000Z" }
```

### 5.9 `passengerProfiles`

| Field | BSON type | Constraint |
|---|---|---|
| `_id` | ObjectId | Generated |
| `userId` | ObjectId | Ref `users._id` |
| `label` | string | Unique per user, 1–50 chars |
| `name`, `age`, `gender` | string/int32/string | Same rules as booking passengers |
| `createdAt`, `updatedAt` | date | Server-set |

**Index:** `{ userId: 1, label: 1 }` unique.

```json
{ "_id": "66f1c1b2c3d4e5f60718290a", "userId": "66f0a1b2c3d4e5f60718293a",
  "label": "Self", "name": "Sumi Ahmed", "age": 28, "gender": "F",
  "createdAt": "2026-11-20T10:00:00.000Z", "updatedAt": "2026-11-20T10:00:00.000Z" }
```

### 5.10 `payments`

| Field | BSON type | Constraint |
|---|---|---|
| `_id` | ObjectId | Generated |
| `bookingId` | ObjectId | Ref `bookings._id` |
| `attempt` | int32 | ≥1; increments per payment intent |
| `provider` | string | `mock` / `sslcommerz` |
| `providerEnvironment` | string | `test` / `sandbox` / `live` |
| `providerIntentId` | string | Unique per provider; SSLCommerz `tran_id`, ≤30 chars |
| `amountMinor` | int32 | Must equal booking snapshot; never client-supplied |
| `currency` | string | `"BDT"` |
| `status` | string | `PENDING` / `SUCCEEDED` / `FAILED` |
| `valId` | string? | SSLCommerz validation id from IPN |
| `providerStatus` | string? | Raw status after validation (`VALID`/`VALIDATED`) |
| `providerEventIds` | array of string | Deduped event ids recorded for this intent |
| `createdAt`, `updatedAt` | date | Server-set |

**Indexes:** `{ provider: 1, providerIntentId: 1 }` unique; `{ bookingId: 1, attempt: -1 }`; `{ status: 1, createdAt: 1 }` (reconciliation scan).

```json
{ "_id": "66f1a1b2c3d4e5f607182908", "bookingId": "66f0e1b2c3d4e5f607182905",
  "attempt": 1, "provider": "sslcommerz", "providerEnvironment": "sandbox",
  "providerIntentId": "RET8F3K2Q_pi_1", "amountMinor": 90000, "currency": "BDT",
  "status": "PENDING", "valId": null, "providerStatus": null, "providerEventIds": [],
  "createdAt": "2026-11-29T12:00:05.000Z", "updatedAt": "2026-11-29T12:00:05.000Z" }
```

### 5.11 `webhookEvents`

| Field | BSON type | Constraint |
|---|---|---|
| `_id` | ObjectId | Generated |
| `provider` | string | `sslcommerz` / `mock` |
| `eventId` | string | Unique per provider; `tran_id:val_id` (or mock `eventId`) |
| `eventType` | string | e.g. `payment.succeeded`, `payment.failed` |
| `payload` | object | Sanitized; no secrets or full PII |
| `validationPassed` | bool | Signature + Order Validation API + snapshot match |
| `processedAt` | date? | Set after successful state change |
| `error` | string? | Safe error code, not raw exception |
| `receivedAt` | date | Server receipt time; TTL key (90 days) |

**Indexes:** `{ provider: 1, eventId: 1 }` **unique**; TTL `{ receivedAt: 1 }` with `expireAfterSeconds = 7776000` (90 days).

```json
{ "_id": "66f1d1b2c3d4e5f60718290b", "provider": "sslcommerz",
  "eventId": "RET8F3K2Q_pi_1:231129114522ABC123", "eventType": "payment.succeeded",
  "payload": { "tran_id": "RET8F3K2Q_pi_1", "val_id": "231129114522ABC123",
               "amount": "900.00", "currency": "BDT", "status": "VALID", "risk_level": 0 },
  "validationPassed": true, "processedAt": "2026-11-29T12:01:10.000Z",
  "error": null, "receivedAt": "2026-11-29T12:01:09.000Z" }
```

### 5.12 `idempotencyKeys`

| Field | BSON type | Constraint |
|---|---|---|
| `_id` | ObjectId | Generated |
| `userId` | ObjectId | Owning user |
| `key` | string | Client-supplied `Idempotency-Key`, 1–128 chars |
| `endpoint` | string | e.g. `/api/v1/bookings` |
| `requestHash` | string | Hash of canonical request body; mismatch → 409 |
| `responseStatus` | int32 | Cached HTTP status |
| `responseBody` | object | Cached response |
| `expiresAt` | date | 24 h TTL |
| `createdAt` | date | Server-set |

**Indexes:** `{ userId: 1, endpoint: 1, key: 1 }` unique; TTL `{ expiresAt: 1 }`.

```json
{ "_id": "66f1e1b2c3d4e5f60718290c", "userId": "66f0a1b2c3d4e5f60718293a",
  "key": "7f1c9d2e", "endpoint": "/api/v1/bookings",
  "requestHash": "sha256:3a91...", "responseStatus": 201,
  "responseBody": { "data": { "reference": "RET8F3K2Q", "status": "AWAITING_PAYMENT" } },
  "expiresAt": "2026-11-30T12:00:00.000Z", "createdAt": "2026-11-29T12:00:00.000Z" }
```

### 5.13 `outboxEvents`

| Field | BSON type | Constraint |
|---|---|---|
| `_id` | ObjectId | Generated |
| `type` | string | `ticket.email` / `expiry.notice` / `payment.exception` |
| `payload` | object | Minimal ids and display values only |
| `status` | string | `PENDING` / `PROCESSING` / `SENT` / `FAILED` / `DEAD` |
| `attempts` | int32 | ≥0; `DEAD` after `EMAIL_RETRY_ATTEMPTS` |
| `leaseUntil` | date? | Set when claimed by a worker |
| `availableAt` | date | Earliest retry time (backoff) |
| `createdAt` | date | Server-set |

**Indexes:** `{ status: 1, availableAt: 1 }`; `{ leaseUntil: 1 }`; `{ type: 1, createdAt: -1 }`.

`DEAD` and `payment.exception` entries are the manual-review record for D-17/D-21; no separate exceptions collection in MVP.

```json
{ "_id": "66f1b1b2c3d4e5f607182909", "type": "ticket.email",
  "payload": { "bookingReference": "RET8F3K2Q", "userId": "66f0a1b2c3d4e5f60718293a",
               "ticketNumbers": ["TKT000001", "TKT000002"] },
  "status": "SENT", "attempts": 1, "leaseUntil": null,
  "availableAt": "2026-11-29T12:01:00.000Z", "createdAt": "2026-11-29T12:01:00.000Z" }
```

### 5.14 `emailLogs`

| Field | BSON type | Constraint |
|---|---|---|
| `_id` | ObjectId | Generated |
| `outboxEventId` | ObjectId | Ref `outboxEvents._id` |
| `to` | string | Recipient email (required by provider) |
| `subject` | string | Template subject |
| `providerMessageId` | string? | Resend message id |
| `status` | string | `SENT` / `FAILED` |
| `error` | string? | Safe provider error code |
| `createdAt` | date | Server-set |

**Indexes:** `{ outboxEventId: 1 }`; `{ createdAt: -1 }`.

```json
{ "_id": "66f1f1b2c3d4e5f60718290d", "outboxEventId": "66f1b1b2c3d4e5f607182909",
  "to": "sumi@example.com", "subject": "Your tickets for RET8F3K2Q",
  "providerMessageId": "resend_msg_abc123", "status": "SENT", "error": null,
  "createdAt": "2026-11-29T12:01:05.000Z" }
```

### 5.15 `auditLogs`

| Field | BSON type | Constraint |
|---|---|---|
| `_id` | ObjectId | Generated |
| `actorId` | ObjectId | Ref `users._id` |
| `actorRole` | string | `OPERATOR` / `ADMIN` / `SYSTEM` |
| `action` | string | e.g. `service.publish`, `booking.expire` |
| `entityType`, `entityId` | string | Target |
| `before`, `after` | object? | Summary only, no PII/payment secrets |
| `reason` | string? | Required for staff catalog mutations (FR-060) |
| `ip`, `userAgent`, `requestId` | string? | Security context |
| `createdAt` | date | Append-only; no update/delete API |

**Indexes:** `{ entityType: 1, entityId: 1, createdAt: -1 }`; `{ actorId: 1, createdAt: -1 }`; TTL `{ createdAt: 1 }` with `expireAfterSeconds = 31536000` (≥12 months, D-09).

```json
{ "_id": "66f2a1b2c3d4e5f60718290e", "actorId": "66f0a1b2c3d4e5f60718293a",
  "actorRole": "OPERATOR", "action": "service.publish",
  "entityType": "services", "entityId": "66f0d1b2c3d4e5f607182904",
  "before": { "status": "DRAFT" }, "after": { "status": "PUBLISHED", "fareMinor": 45000 },
  "reason": "Scheduled 2026-12-10 service", "ip": "203.0.113.9",
  "userAgent": "Mozilla/5.0", "requestId": "req_01J9...",
  "createdAt": "2026-11-05T09:00:00.000Z" }
```

## 6. Validation rules and integrity

### 6.1 Layered validation

1. **Shared Zod schemas** (`packages/shared`) validate every request before DB access — primary gate.
2. **Domain functions** (`packages/domain`) enforce BR-01…BR-14 — framework-free, unit-tested.
3. **MongoDB collection validators** are the last line of defense against direct/buggy writes.
4. **Unique indexes** enforce the invariants that cannot be expressed in a validator.

### 6.2 Example collection validators (abbreviated)

```js
// bookings — type/shape guard; business guards live in the domain layer
{
  validator: { $jsonSchema: {
    bsonType: "object",
    required: ["reference", "userId", "serviceId", "fromStopIndex", "toStopIndex",
               "passengers", "status", "pricing", "createdAt"],
    properties: {
      reference:     { bsonType: "string", pattern: "^RET[A-Z0-9]{6}$" },
      fromStopIndex: { bsonType: "int", minimum: 0 },
      toStopIndex:   { bsonType: "int", minimum: 1 },
      passengers:    { bsonType: "array", minItems: 1, maxItems: 10,
                       items: { bsonType: "object", required: ["name", "age", "gender"],
                         properties: {
                           name:   { bsonType: "string", minLength: 1, maxLength: 100 },
                           age:    { bsonType: "int", minimum: 1, maximum: 120 },
                           gender: { enum: ["M", "F", "O"] }
                         } } },
      status:        { enum: ["AWAITING_PAYMENT", "CONFIRMED", "EXPIRED", "PAYMENT_FAILED"] },
      pricing:       { bsonType: "object", required: ["amountMinor", "currency", "fareSnapshotMinor"],
                       properties: {
                         amountMinor:       { bsonType: "int", minimum: 1000, maximum: 50000000 },
                         currency:          { enum: ["BDT"] },
                         fareSnapshotMinor: { bsonType: "int", minimum: 0 }
                       } }
    }
  } },
  validationLevel: "strict",
  validationAction: "error"
}
```

```js
// inventoryBuckets — combine $jsonSchema with $expr for cross-field invariants
{
  validator: { $and: [
    { $jsonSchema: {
        bsonType: "object",
        required: ["serviceId", "segmentIndex", "capacity", "held", "confirmed"],
        properties: {
          capacity:     { bsonType: "int", minimum: 1, maximum: 100 },
          held:         { bsonType: "int", minimum: 0 },
          confirmed:    { bsonType: "int", minimum: 0 },
          segmentIndex: { bsonType: "int", minimum: 0 }
        } } },
    { $expr: { $lte: [ { $add: ["$held", "$confirmed"] }, "$capacity" ] } }
  ] }
}
```

Other validators follow the same pattern: `services.capacity` 1–100, `fareMinor` ≤ 50,000,000, `payments.amountMinor` > 0, `outboxEvents.attempts` ≥ 0, `webhookEvents.validationPassed` boolean, `seatReservations.seatNumber` 1–100.

### 6.3 Integrity rules

| # | Rule | Enforced by |
|---|---|---|
| I-1 | `0 ≤ held + confirmed ≤ capacity ≤ 100` per segment | Guarded `updateOne` + `$expr` validator |
| I-2 | At most one active reservation per (service, seat, segment) | Unique compound index |
| I-3 | Every confirmed booking has exactly one confirmed ticket per passenger | Transaction + count assertion in tests |
| I-4 | Ticket seat numbers match reservations on all journey segments | Transaction writes both together |
| I-5 | Booking price snapshot never changes | No update path writes `pricing` after creation |
| I-6 | Held seats released exactly once | Status CAS `AWAITING_PAYMENT → EXPIRED` + idempotent worker |
| I-7 | One provider event confirms at most once | Unique `(provider, eventId)` index |
| I-8 | Duplicate client request returns original response | Unique `(userId, endpoint, key)` |
| I-9 | Ownership: passenger sees only own bookings/tickets | Query always includes `userId` from session |
| I-10 | Referenced entities exist | Application repositories; MongoDB has no FK |

## 7. Overlapping journeys and double-booking prevention

```mermaid
flowchart TD
    A[Request: service, from, to, n passengers] --> B{BR-01 valid journey?}
    B -- no --> Z[400 VALIDATION_ERROR]
    B -- yes --> C[segments = from .. to-1]
    C --> D[Compute amount = fareMinor x n]
    D --> E[Transaction starts]
    E --> F{for each segment: held + confirmed + n ≤ capacity?}
    F -- no --> G[Abort: 409 INSUFFICIENT_AVAILABILITY]
    F -- yes --> H[Increment held on every segment]
    H --> I[Find lowest free seat for ALL segments]
    I --> J[Insert n x segments reservations]
    J --> K{Unique index conflict?}
    K -- yes --> L[Retry next seat, bounded attempts]
    L --> J
    K -- no --> M[Insert booking + n pending tickets]
    M --> N[Store idempotency response]
    N --> O[Commit]
```

**Why both mechanisms are required**

- The **bucket guard** prevents exceeding physical capacity even when seats appear free (e.g., capacity reduced below previously sold seats is rejected by BR-14, but the guard still enforces the invariant atomically).
- The **unique reservation index** prevents the same seat being assigned twice on overlapping segments. Two concurrent holds attempting seat 1 on segment 0 collide: one transaction commits, the other aborts with a duplicate-key/write-conflict and retries with the next seat.
- **Non-overlapping reuse is intentional:** a seat held for segments 0–1 can be assigned to another passenger for segments 2–3 because the unique key includes `segmentIndex`.
- **Availability shown to users** is `min over journey segments of (capacity − held − confirmed)` (BR-03), computed from the same buckets the guard updates.

**Retry policy:** catch `TransientTransactionError` / `DuplicateKey` on the hold transaction, retry the whole transaction with exponential backoff and a bounded attempt count; surface `409` after exhaustion. No external I/O (gateway, email) ever happens inside the transaction.

## 8. Atomic operations and transactions

| Use case | Documents in one transaction | Boundary note |
|---|---|---|
| Hold | `idempotencyKeys`, `inventoryBuckets` (n), `seatReservations` (n×m), `bookings`, `tickets` | Entire BR-06 |
| Confirm | `webhookEvents`, `payments`, `bookings`, `tickets`, `inventoryBuckets`, `outboxEvents` | Gateway validation **before** transaction (BR-08) |
| Expire | `bookings`, `inventoryBuckets`, `seatReservations`, `outboxEvents` | Status CAS first (BR-09) |
| Payment failure | `bookings`, `tickets`, `inventoryBuckets`, `seatReservations` | Release exactly once (BR-10) |
| Fare/capacity edit | `services`, `inventoryBuckets`, `auditLogs` | Capacity ≥ confirmed guard (BR-14) |
| Email send | `outboxEvents` claim + provider call + `emailLogs` | **Not atomic** — lease + idempotency (BR-13) |

```mermaid
sequenceDiagram
    participant W as Web
    participant A as API
    participant D as MongoDB
    participant P as Payment provider
    participant Q as Vercel Scheduler

    W->>A: POST /bookings (Idempotency-Key)
    A->>D: txn: guard buckets, insert reservations, booking, tickets
    D-->>A: committed
    A->>P: create session (server amount, tran_id)
    A-->>W: reference + checkout URL
    P-->>A: IPN (server-to-server)
    A->>P: validate signature + Order Validation API
    A->>D: txn: dedupe event, held->confirmed, booking/tickets CONFIRMED, outbox email
    Q->>A: expire-holds / dispatch-email / reconcile
    A->>D: guarded updates + lease claims
```

## 9. Indexing strategy and justification

| Collection | Index | Type | Justification |
|---|---|---|---|
| `stations` | `{ code: 1 }` | unique | FR-001 duplicate rejection + typeahead lookup |
| `stations` | `{ name: "text", city: "text" }` | text | Typeahead search |
| `trains` | `{ number: 1 }` | unique | E-15 duplicate train number |
| `services` | `{ trainId: 1, serviceDate: 1 }` | unique | FR-003 one service per train/date |
| `services` | `{ serviceDate: 1, status: 1, departureAt: 1 }` | compound | Primary search path (FR-010), supports sort |
| `services` | `{ "stops.stationId": 1, serviceDate: 1 }` | multikey | Origin/destination filtering |
| `inventoryBuckets` | `{ serviceId: 1, segmentIndex: 1 }` | unique | One counter per segment; hot-path point update |
| `seatReservations` | `{ serviceId: 1, seatNumber: 1, segmentIndex: 1 }` | unique | **Double-booking barrier** (I-2) |
| `seatReservations` | `{ bookingId: 1 }`, `{ ticketId: 1 }` | single | Release and ticket lookups |
| `bookings` | `{ reference: 1 }` | unique | Public reference lookup |
| `bookings` | `{ userId: 1, createdAt: -1 }` | compound | Ownership-scoped list (FR-051) |
| `bookings` | `{ status: 1, holdExpiresAt: 1 }` | compound | Scheduler expiry scan (BR-09) |
| `tickets` | `{ ticketNumber: 1 }` | unique | E-ticket lookup |
| `payments` | `{ provider: 1, providerIntentId: 1 }` | unique | Intent idempotency (`tran_id`) |
| `payments` | `{ status: 1, createdAt: 1 }` | compound | Reconciliation scan (FR-043) |
| `webhookEvents` | `{ provider: 1, eventId: 1 }` | unique | Dedupe (I-7) |
| `webhookEvents` | `{ receivedAt: 1 }` | TTL | 90-day retention (D-09) |
| `idempotencyKeys` | `{ userId: 1, endpoint: 1, key: 1 }` | unique | I-8 |
| `idempotencyKeys` | `{ expiresAt: 1 }` | TTL | 24-hour cleanup |
| `outboxEvents` | `{ status: 1, availableAt: 1 }` | compound | Worker claim query |
| `outboxEvents` | `{ leaseUntil: 1 }` | single | Stale lease recovery |
| `emailLogs` | `{ outboxEventId: 1 }`, `{ createdAt: -1 }` | single | Delivery trace, admin view |
| `auditLogs` | `{ entityType: 1, entityId: 1, createdAt: -1 }` | compound | Entity history |
| `auditLogs` | `{ createdAt: 1 }` | TTL | ≥12-month retention (D-09) |
| `passengerProfiles` | `{ userId: 1, label: 1 }` | unique | Per-user label uniqueness |

**Rules:** all indexes created by versioned migration scripts; no ad hoc production index builds; verify with `explain("executionStats")` in P2-3 and monitor `$indexStats` after launch.

## 10. Scalability and performance

| Concern | Impact | Mitigation |
|---|---|---|
| Hot `inventoryBuckets` documents on popular services | Transaction contention serializes holds | Keep transactions short, no external calls inside; bounded retry with backoff; consider per-seat documents or sharding by `serviceId` only if measured demand requires it |
| Multikey index on `services.stops.stationId` | Larger index, but bounded by stop count (≤~20) | Acceptable; exclude from projections when not needed |
| Search p95 < 300 ms (NFR-001) | Large service collection | Query `{serviceDate, status, departureAt}` + limit/cursor; fetch buckets for **page items only**; no `$lookup` on search path |
| Booking/ticket growth | Storage and index size | TTL on idempotency keys/webhook events/audit logs; archive expired bookings after 30 days (documented retention) |
| Serverless connection storms (Vercel) | Too many connections | Reuse a single MongoClient per function instance; pool sizing aligned to Atlas M10 limits |
| Multi-document transactions cost | Higher latency than single-document writes | Only hold/confirm/expire/edits use transactions; all other writes are single-document atomic |
| Cross-midnight display | Wrong local date in UI | Store UTC; keep `dayOffset` in stops; render in `Asia/Dhaka` |
| Optional station denormalization | Avoids a lookup per result row | If load tests justify it, add `stationCode`/`stationName` snapshot inside `services.stops`; not required for MVP |
| Read consistency | Stale reads could show wrong availability | Read primary for inventory/booking paths; no secondary reads for writes |
| Backup/restore | Data loss | Atlas PITR + one documented restore drill (P8-5) |

## 11. Deferred models (future version — do NOT create in MVP)

These sketches exist only to keep the current schema additive. No collection, field, state, or endpoint for them is part of MVP (D-07, DFR-070…074).

| Model | Future shape (illustrative) | Enables |
|---|---|---|
| `cancellations` | `{ _id, bookingId, ticketId, requestedBy, reason, status, feeMinor, createdAt, decidedAt }` | DFR-070; adds `CANCELLED` to ticket status |
| `refunds` | `{ _id, cancellationId, paymentId, amountMinor, provider, providerRefundId, status, attempts, createdAt, updatedAt }` | DFR-071; idempotent refund adapter |
| `waitlistEntries` | `{ _id, serviceId, userId, fromStopIndex, toStopIndex, createdAt }` | DFR-072 |
| `fareRules`, `classConfigs` | Rule/config documents | DFR-073 |

Forward-compatible choices already made: booking and ticket `status` are strings with room for new values; `payments` keeps a provider-neutral `providerIntentId`; no schema depends on a single fare or class.

## 12. Consistency review checklist

- [x] Every MVP collection from [06](06-database-design.md) is present; no new MVP collection added.
- [x] Field names/types match BR-01…BR-14 and FR-001…FR-063.
- [x] Unique indexes cover E-01 (oversell), E-03 (replay), E-04 (double click), E-15 (duplicates).
- [x] Cancellation/refund appear only in the deferred section (D-07).
- [x] D-09/D-17/D-18/D-20/D-21 documented with conservative MVP defaults.
- [x] All sample documents share one coherent booking/payment scenario.
- [x] Transaction boundaries match [06 §6.4](06-database-design.md) and §5.5 sequence.
- [x] Mermaid ER diagram parses (entity/attribute/relationship syntax checked).

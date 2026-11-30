# 05 — System Architecture (Vercel-first, simplified)

## 5.1 Principles

1. Pure domain rules, framework-free.
2. Stateless API; state in MongoDB only (no Redis in MVP).
3. Strong local invariants via MongoDB transactions; external effects via outbox.
4. One deployment platform; no self-managed servers.
5. Replaceable payment and email providers behind interfaces.

## 5.2 Context diagram

```mermaid
flowchart LR
    Passenger -->|HTTPS| Web[Next.js on Vercel]
    Staff -->|HTTPS| Web
    Web -->|same-origin /api| API[Express function on Vercel]
    Passenger -->|hosted checkout| Gateway[SSLCommerz]
    Gateway -->|validated IPN| API
    API --> DB[(MongoDB Atlas<br/>replica set)]
    Cron[Vercel Schedules] -->|secret-protected| API
    API --> Email[Email Provider]
    API --> Obs[Logs / Error Tracking]
```

Because web and API share one Vercel domain, Better Auth cookies stay first-party (D-06) and no CORS preflight is needed for same-origin calls.

## 5.3 Containers and hosting

| Container | Responsibility | Technology | Hosting |
|---|---|---|---|
| `apps/web` | UI, SSR pages, auth forms | Next.js App Router, TypeScript, Tailwind | Vercel |
| `apps/api` | Express routes, auth, IPN handler, scheduled handlers | Node.js, Express, TypeScript | Vercel serverless function (Express wrapped for serverless runtime) |
| `packages/domain` | Pure rules: validation, fare, availability, seat allocation, state guards | TypeScript + Zod | Monorepo package |
| `packages/shared` | DTOs, schemas, enums, authz policy | TypeScript + Zod | Shared by web and API |
| Scheduled jobs | Hold expiry, email dispatch, reconciliation | Vercel Schedules (Cron Jobs are legacy) → protected API endpoints | Vercel |
| Database | All persistent state | MongoDB Atlas replica set (M10+ required for transactions) | Atlas |
| External | Payment (mock for dev/tests, SSLCommerz sandbox/live), email (Resend, D-16) | Provider SDK/HTTP | Vendor |

No Redis in MVP: rate limiting is per-function in-memory (acceptable for a demo), and job claiming uses MongoDB documents with leases. Revisit if traffic grows.

### Monorepo layout (planned)

```
/
├── apps/
│   ├── api/            # Express app + Vercel entrypoint + cron handlers
│   └── web/            # Next.js App Router
├── packages/
│   ├── domain/         # pure business logic + unit tests
│   └── shared/         # types, zod schemas, constants, authz
├── docs/               # this documentation
├── docker-compose.yml  # local MongoDB replica set for transactions
├── vercel.json         # cron schedule + function config
└── .github/workflows/  # CI
```

## 5.4 API component structure

```mermaid
flowchart TB
    Client --> MW[Middleware: request-id · validation · session · RBAC · rate limit]
    MW --> Router[Routes /api/v1]
    Router --> Ctrl[Controllers: HTTP mapping only]
    Ctrl --> Svc[Application Services: use-case orchestration]
    Svc --> Dom[Domain Functions: pure rules]
    Svc --> Repo[Repositories: MongoDB]
    Svc --> Pay[PaymentProvider interface<br/>mock | SSLCommerz]
    Svc --> Mail[EmailProvider interface]
    Svc --> Outbox[(Outbox)]
    Repo --> DB[(MongoDB)]
    Cron[Cron handlers] --> Svc
    Pay --> Gateway[SSLCommerz / mock]
    Mail --> Vendor[Email vendor]
```

## 5.5 Booking sequence (SSLCommerz; mock adapter is equivalent in tests)

```mermaid
sequenceDiagram
    actor U as Passenger
    participant W as Web (Vercel)
    participant A as API function
    participant D as MongoDB
    participant P as SSLCommerz (or mock in tests)
    U->>W: Choose train, passengers
    W->>A: POST /bookings (Idempotency-Key)
    A->>D: Transaction: guard 100-seat capacity, allocate seats, insert booking/tickets
    A->>P: Create checkout session with server amount + unique tran_id
    A-->>W: booking ref + hosted checkout URL
    W->>P: Passenger pays on hosted checkout
    P-->>A: POST /webhooks/payments/sslcommerz (IPN)
    A->>P: Validate IPN (val_id + store credential)
    A->>D: Transaction: confirm booking, held→confirmed, outbox email
    A-->>P: 200 OK
    W->>A: Browser redirect to success page (UI only, no confirmation)
    A->>D: Cron dispatch email → EmailProvider
    W->>A: GET /bookings/:ref (poll once)
    A-->>W: Confirmed ticket + seat
```

## 5.6 Failure and recovery patterns

| Pattern | Use |
|---|---|
| Unique indexes | Booking/ticket references, idempotency keys, seat reservations, webhook events |
| Guarded CAS transitions | Status changes include expected current status |
| Transaction | Hold, confirm, expiry — all inventory and booking writes |
| Outbox + lease | Ticket email, expiry side effects, reconciliation |
| Idempotent workers | Cron handlers safe to run twice |
| Lazy expiry | Expire stale holds on read/payment attempt as cron backstop |
| Manual exception | Paid-but-expired case recorded for staff (D-17); no automatic refund in MVP |

## 5.7 Cross-cutting concerns

- **Config:** Zod-validated env at startup; `.env.example` with names only; fail fast on missing values.
- **Errors:** `AppError` with `code`, `httpStatus`, safe message, request ID. Generic 500 messages.
- **Logging:** JSON logs with request ID and non-PII fields; redaction of passenger/payment data.
- **Metrics:** hold success/failure, confirmations, expiries, email failures, webhook rejections.
- **Auth mounting:** Better Auth handler must be mounted **before** `express.json()` (official requirement); ESM only; see [14-technology-decisions.md](14-technology-decisions.md).
- **Validation:** shared Zod schemas; reject `$`/`.` in user object keys to prevent NoSQL injection.
- **Rate limits:** per-IP search/auth, per-user booking (per-minute only — no lifetime cap).
- **Health:** `/health/live` and `/health/ready` (DB check).
- **Time:** store UTC, display `Asia/Dhaka`; money as integer paisa.

## 5.8 ADRs

| ADR | Decision | Rationale |
|---|---|---|
| ADR-001 | Strict TypeScript everywhere | Shared contract safety |
| ADR-002 | pnpm monorepo | Share types without publishing packages |
| ADR-003 | MongoDB transactions | Prevent oversell across segments |
| ADR-004 | Materialized service stops | Published history immune to template edits |
| ADR-005 | Integer paisa | No floating-point money errors |
| ADR-006 | `PaymentProvider` interface with mock + SSLCommerz adapters | Domain stays provider-agnostic; tests never call a real gateway; SSLCommerz chosen for Bangladesh (D-15) |
| ADR-010 | Gateway-validated IPN is the only confirmation source | Browser redirects can be forged or lost; validation API + snapshot comparison prevents unpaid confirmation |
| ADR-007 | Vercel serverless + Schedules, no Redis | Simplest deployment for the stated scope; Vercel documents Cron Jobs as legacy |
| ADR-008 | Auto seat allotment, no classes | Owner scope simplification |
| ADR-009 | No cancellation/refund in MVP | Owner scope decision D-07 |

## 5.9 Decision status affecting architecture

All architecture-shaping decisions are locked for MVP. **Deferred (conservative MVP defaults apply — do not implement):** D-09 PII retention, D-17 paid-after-expiry, D-18 max passengers per booking, D-21 risky payments; D-20 live credentials are a deployment gate only. **Decided and applied:** 10-minute hold (D-03), flat fare (D-12), SSLCommerz gateway (D-15), Resend email (D-16), no verification gate (D-19). See [10-open-decisions.md](10-open-decisions.md) and [15-deferred-backlog.md](15-deferred-backlog.md).

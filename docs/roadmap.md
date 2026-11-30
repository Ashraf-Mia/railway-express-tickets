# Development Roadmap — Phases, Dependencies, Gates

> **Status:** Authoritative deep-dive. The concise MVP task list remains [11-development-roadmap.md](11-development-roadmap.md); this document adds dependencies, milestones, and acceptance criteria. Scope lock: [15-deferred-backlog.md](15-deferred-backlog.md).

## 1. Scope and rules

1. One feature at a time; each phase has a **gate** that must pass before the next phase starts.
2. Task IDs (`P#-#`) are stable and identical to [11-development-roadmap.md](11-development-roadmap.md).
3. Every task links to `FR-*`/`BR-*` IDs; every behavior change updates the docs first.
4. Deferred items (`DFR-*`, `D-09`, `D-17`, `D-18`, `D-21`) **never** enter MVP without a new approval.
5. Automated tests never call a real payment gateway; SSLCommerz live credentials are a deployment gate (D-20), not a task.
6. Before each implementation session: explain purpose → design → expected behavior, then wait for approval.

## 2. Phase dependencies and milestones

```mermaid
flowchart LR
    P0[Phase 0<br/>Foundation] --> P1[Phase 1<br/>Domain rules]
    P1 --> P2[Phase 2<br/>Data + transactions]
    P2 --> P3[Phase 3<br/>Auth + API]
    P3 --> P4[Phase 4<br/>Booking lifecycle]
    P4 --> P5[Phase 5<br/>Customer UI]
    P5 --> P6[Phase 6<br/>Email]
    P3 --> P7[Phase 7<br/>Staff console]
    P6 --> P8[Phase 8<br/>Hardening]
    P7 --> P8
    P8 --> P9[Phase 9<br/>Deployment]
    P9 --> M1((MVP approved))
    P4 --> M0((No oversell<br/>No unpaid confirmation))
    M0 --> P5
```

| Phase | Gate / milestone | Exit evidence |
|---|---|---|
| 0 | Local stack ready | Clean checkout: install, lint, typecheck, transaction smoke test all green |
| 1 | Pure rules proven | ≥80% domain coverage; edge cases E-01…E-20 have tests |
| 2 | Transactions verified | Concurrent oversell test passes; indexes asserted via migrations |
| 3 | Contract stable | Public endpoints pass integration tests; OpenAPI generated |
| 4 | **Critical milestone** | No oversell, no unpaid confirmation, dedupe and expiry proven |
| 5 | Flow usable | Playwright: search → hold → mock pay → ticket |
| 6 | Ticket delivered or visibly pending | Retry/dead-letter and duplicate-webhook tests pass |
| 7 | Operations possible | RBAC matrix passes across all staff endpoints |
| 8 | Checklist passed | Security, load, a11y, observability, restore drill signed off |
| 9 | Production smoke passes | Login → booking works on preview; rollback rehearsed |

## 3. Phase details

### Phase 0 — Foundation (depends on: approved scope lock)

| ID | Task | Depends on | Acceptance criteria |
|---|---|---|---|
| P0-1 | Confirm scope lock (D-20 details verified) | — | Register updated; no deferred work scheduled |
| P0-2 | pnpm monorepo: `apps/api`, `apps/web`, `packages/domain`, `packages/shared` | P0-1 | Install/lint/typecheck scripts green on clean checkout |
| P0-3 | `docker-compose.yml`: single-node MongoDB replica set | P0-2 | Transaction smoke test passes locally |
| P0-4 | Typed env config + `.env.example` (BDT/timezone/CRON_SECRET/email) | P0-2 | Missing env fails fast; no secrets in git |
| P0-5 | CI: lint, typecheck, unit tests | P0-2, P0-4 | Green on a fresh clone and PR |
| P0-6 | `vercel.json` skeleton + root README local setup | P0-2, P0-4 | Deploy target and local steps documented |

### Phase 1 — Domain layer (depends on: P0-2)

| ID | Task | Depends on | Acceptance criteria |
|---|---|---|---|
| P1-1 | Shared types/enums (BDT money, statuses) | P0-2 | Single source of truth imported by web + API (FR-050) |
| P1-2 | `validateJourney` + `segmentsForJourney` | P1-1 | BR-01/02 cases incl. reverse, same-station, cross-midnight |
| P1-3 | Availability evaluation (capacity ≤100) | P1-2 | BR-03 minimum-remaining across segments proven |
| P1-4 | Flat fare calculation + price snapshot | P1-1 | BR-05 integer paisa; bounds 1000…50,000,000 |
| P1-5 | Seat allocation (lowest free, overlapping-safe) | P1-2, P1-3 | BR-07 reuse on non-overlapping segments tested |
| P1-6 | Hold expiry/state transition guards | P1-1 | Illegal transitions rejected (§04 state machines) |
| P1-7 | Booking limit validation (≤10, no lifetime cap) | P1-1 | 11 passengers rejected; many bookings allowed (FR-035/036) |
| P1-8 | Unit tests for all rules | P1-2…P1-7 | ≥80% domain coverage; E-01…E-20 covered (NFR-010) |

### Phase 2 — Data layer (depends on: P1-8, P0-3)

| ID | Task | Depends on | Acceptance criteria |
|---|---|---|---|
| P2-1 | Mongo connection + health readiness | P0-3, P0-4 | `/health/ready` reports DB state (FR-063) |
| P2-2 | Versioned index migrations + synthetic seed | P2-1 | Unique indexes asserted; reproducible seed (E-15) |
| P2-3 | Station/train/service repositories | P2-2 | Indexed search; `explain()` shows expected index use |
| P2-4 | Inventory repository: guarded updates + reservations | P2-2, P1-3 | Concurrent oversell test passes (FR-031/032) |
| P2-5 | Booking/ticket/idempotency repositories + txn helper | P2-4, P1-5 | Hold/confirm/expire transactions tested (BR-06/08/09) |
| P2-6 | Payment/webhook/outbox/email-log repositories | P2-5 | Dedupe and uniqueness tests pass (E-03) |
| P2-7 | Test harness with replica set + factories | P2-1 | CI runs with no external services |

Schema basis: [database-design.md](database-design.md).

### Phase 3 — Auth and API foundation (depends on: P2-7)

| ID | Task | Depends on | Acceptance criteria |
|---|---|---|---|
| P3-1 | Better Auth integration; verification optional | P2-1 | Handler mounted **before** `express.json()`; ESM; FR-020/D-19 |
| P3-2 | Middleware: request ID, Zod validation, errors, rate limits | P3-1 | Error catalog from §04 of [api-design.md](api-design.md) matches responses |
| P3-3 | RBAC policy + middleware | P3-2 | Full matrix: GUEST/PASSENGER/OPERATOR/ADMIN (FR-022) |
| P3-4 | Public catalog + search + availability endpoints | P2-3, P3-2 | FR-001…013; pagination and filters work |
| P3-5 | OpenAPI generation from shared schemas | P1-1, P3-4 | `/api/v1/openapi.json` served behind auth outside prod |
| P3-6 | API integration tests for public endpoints | P3-4 | Happy path + validation errors |

### Phase 4 — Booking lifecycle (depends on: P3-6) — **critical gate**

| ID | Task | Depends on | Acceptance criteria |
|---|---|---|---|
| P4-1 | Hold use case with transaction + idempotency | P2-5, P3-3 | BR-06; same key returns original booking (E-04) |
| P4-2 | `PaymentProvider` interface + mock implementation | P4-1 | Local dev/tests never call a gateway (FR-044) |
| P4-2b | SSLCommerz sandbox adapter | P4-2, D-20 details | Session + signature + Order Validation + `risk_level` guard; redirects UI-only |
| P4-3 | Payment intent endpoint (server amount, lazy expiry) | P4-2b, P3-4 | Client amount ignored; `tran_id` ≤30 chars (FR-040/E-11) |
| P4-4 | IPN validation + dedupe + confirmation | P4-2b, P2-6 | Only validated IPN confirms; replay is no-op (BR-08/E-03/E-16) |
| P4-5 | Expiry scheduled handler + lazy expiry on read | P4-1 | Seats released exactly once; repeat run no-op (BR-09/E-13) |
| P4-6 | Payment failure path; release inventory | P4-4 | `PAYMENT_FAILED`; tickets `VOID`; new hold allowed (BR-10) |
| P4-7 | Outbox dispatcher + exception record | P2-6, P4-4 | Paid-after-expiry/risky → exception, no confirmation (D-17/D-21) |
| P4-8 | Reconciliation scheduled job | P4-5, P4-6 | Drift logged/alerted; money data never silently repaired (BR-12) |
| P4-9 | Concurrency/race tests | P4-1…P4-8 | Oversell, duplicate IPN, late payment, forged redirect all covered |
| P4-10 | Manual sandbox smoke test | P4-4 | One successful sandbox booking; no automated real calls |

### Phase 5 — Customer UI (depends on: P4-9)

| ID | Task | Depends on | Acceptance criteria |
|---|---|---|---|
| P5-1 | Tailwind design system + layout | P0-2 | Mobile-first at 360 px (NFR-008) |
| P5-2 | Auth pages tied to Better Auth | P3-1 | Register/login/reset; verification optional |
| P5-3 | Search + station typeahead + filters | P3-4 | FR-010/011; honest loading/empty states |
| P5-4 | Service detail with stop timeline | P3-4 | "+1 day" rendered; times in `Asia/Dhaka` (FR-013) |
| P5-5 | Checkout with passenger forms + countdown | P4-1 | 1–10 passengers; 10-minute visible timer |
| P5-6 | Mock payment page + bounded polling | P4-2 | UI never confirms on redirect alone (E-21) |
| P5-7 | Confirmation + ticket view | P4-4 | Seat, fare, BDT, reference shown (FR-050) |
| P5-8 | My bookings + detail + saved profiles | P3-3 | Owner-scoped only (FR-021/051) |
| P5-9 | Playwright E2E: search → book → ticket | P5-7 | Full happy path green in CI (NFR-010) |

### Phase 6 — Email (depends on: P5-7, P4-7)

| ID | Task | Depends on | Acceptance criteria |
|---|---|---|---|
| P6-1 | Email provider interface + Resend | P4-7 | Domain independent of Resend (D-16) |
| P6-2 | Ticket email template | P6-1 | BDT, `Asia/Dhaka` times, ticket numbers |
| P6-3 | Outbox worker + retries + dead-letter | P6-1 | BR-13; `DEAD` after N attempts |
| P6-4 | Resend endpoint + email log | P6-3 | Owner-scoped, rate-limited (FR-052/053) |
| P6-5 | Admin email-log view | P3-3 | Admin-only (FR-062) |
| P6-6 | Email failure tests | P6-3 | Provider failure, retry, duplicate webhook → one email (E-03/E-12) |

### Phase 7 — Staff console (depends on: P3-3, P4-8; can overlap Phase 6)

| ID | Task | Depends on | Acceptance criteria |
|---|---|---|---|
| P7-1 | Station CRUD + deactivation | P3-3 | FR-001; duplicate code rejected |
| P7-2 | Train template CRUD with stop editor | P7-1 | FR-002; ≥2 stops, increasing sequence |
| P7-3 | Service generation/publish/archive | P7-2 | FR-003; stops materialized at publish (E-07) |
| P7-4 | Fare/capacity editor | P7-3 | ≤100 and ≥ confirmed guard (FR-004, BR-14, E-10) |
| P7-5 | Booking search/detail for staff | P3-3 | Audited access (FR-060) |
| P7-6 | Role management + settings | P3-3 | Admin-only; no self-upgrade (FR-061) |
| P7-7 | Audit log viewer | P7-6 | Admin-only; append-only data (FR-062) |
| P7-8 | RBAC tests across staff endpoints | P7-1…P7-7 | Every role/endpoint combination tested |

### Phase 8 — Hardening (depends on: P6-6, P7-8)

| ID | Task | Depends on | Acceptance criteria |
|---|---|---|---|
| P8-1 | Security checklist and fixes | P7-8 | No critical/high OWASP findings (NFR-005) |
| P8-2 | Load test search/hold; tune indexes | P5-9 | p95 search <300 ms, hold <500 ms at 50 concurrent users (NFR-001) |
| P8-3 | Accessibility audit + keyboard walkthrough | P5-9 | WCAG 2.1 AA on search → checkout → ticket (NFR-007) |
| P8-4 | Logs, metrics, error tracking, alerts | P4-8 | Structured logs with request IDs (NFR-011) |
| P8-5 | PITR restore drill + runbook | P2-2 | One documented successful restore (NFR-012) |

### Phase 9 — Deployment (depends on: P8-5)

| ID | Task | Depends on | Acceptance criteria |
|---|---|---|---|
| P9-1 | Provision Atlas M10+ and Vercel project | P8-1 | Private network, least-privilege DB user |
| P9-2 | Env/secrets + migrations in deploy pipeline | P9-1 | Repeatable deploy; no manual DB edits; live keys only in prod |
| P9-3 | Deploy web + API function + schedules | P9-2 | Same-origin session works on preview URL (D-06) |
| P9-4 | Smoke test + rollback rehearsal | P9-3 | Documented rollback steps executed |
| P9-5 | Portfolio README, diagram, screenshots, demo account | P9-3 | Reviewer can run in <10 min |

## 4. Testing plan by phase

| Phase | Test type | Tool / evidence |
|---|---|---|
| 1 | Unit | Vitest; ≥80% domain coverage; E-01…E-20 |
| 2 | Integration + concurrency | Supertest + `mongodb-memory-server` replica set; oversell test |
| 3 | Contract | Integration tests + generated OpenAPI vs runtime responses |
| 4 | Race/idempotency | Concurrent holds, duplicate/replayed IPN, forged redirect, late payment |
| 5 | E2E | Playwright happy path + responsive/a11y smoke |
| 6 | Failure injection | Provider down, retry/backoff, duplicate webhook → one email |
| 7 | RBAC matrix | Every role × endpoint; audit entries asserted |
| 8 | Load + a11y + restore | k6/Artillery-style load run, axe/keyboard walkthrough, restore drill |
| 9 | Smoke + rollback | Preview deployment checklist executed |

Automated payment tests use the mock adapter only. SSLCommerz sandbox verification is a manual smoke test (P4-10); production credentials remain a deployment gate (D-20).

## 5. Deployment plan

1. **Infrastructure:** Atlas M10+ replica set with PITR; Vercel project with web + API function + Vercel Schedules; verified Resend domain.
2. **Secrets:** `DATABASE_URL`, Better Auth secret, `CRON_SECRET`, `RESEND_API_KEY`, `SSLCOMMERZ_STORE_ID`, `SSLCOMMERZ_STORE_PASSWD`, `SSLCOMMERZ_ENV=sandbox|live`. Typed config fails fast (P0-4).
3. **Migrations:** index and validator scripts run in the deploy pipeline before the new function version is promoted; no ad hoc production index builds.
4. **Rollout:** preview deploy → smoke → production; rollback = redeploy previous function version (DB changes are additive only).
5. **Observation:** health checks, structured logs, error tracking, alerts on stale holds and email dead letters.
6. **Live gateway:** switch `SSLCOMMERZ_ENV` only after credentials are supplied and verified; run P9 smoke again.

## 6. Phase 10 — Deferred (do not implement in MVP)

See [15-deferred-backlog.md](15-deferred-backlog.md): cancellation/refunds (`DFR-070/071`), waitlist (`DFR-072`), classes/quotas (`DFR-073`), service cancellation (`DFR-074`), seat preference, SMS/PDF/QR/i18n, and deferred ambiguities D-09/D-17/D-18/D-21. These require a new approval and a new version, not a Phase 10 task in this plan.

## 7. Definition of Done

1. Linked `FR`/`BR` IDs; docs updated with behavior.
2. Typed, linted, formatted; security/performance/edge review done.
3. Tests written and passing (unit + integration/E2E as appropriate).
4. No unrelated files changed without justification.
5. Purpose → design → expected behavior explained before implementation starts.

## 8. Consistency review checklist

- [x] Task IDs and phase gates match [11-development-roadmap.md](11-development-roadmap.md).
- [x] Dependencies form a DAG; no circular waits (Phase 7 may overlap Phase 6 only).
- [x] Critical milestone (no oversell, no unpaid confirmation) precedes UI work.
- [x] Cancellation/refund absent from MVP tasks (D-07).
- [x] Testing and deployment tasks included with measurable criteria.
- [x] Mermaid dependency diagram uses valid `flowchart LR` syntax.

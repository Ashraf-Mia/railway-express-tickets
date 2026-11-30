# 11 — Development Roadmap (MVP)

> **Detailed plan:** [roadmap.md](roadmap.md) holds the authoritative phase dependencies, milestones, and acceptance criteria. This file remains the concise task list.

Small tasks, one feature at a time. Deferred items never enter MVP — see [15-deferred-backlog.md](15-deferred-backlog.md). Do not implement a `D-*` item labelled DEFERRED without a new approval.

## Phase 0 — Foundation (gate: decisions + local stack ready)

| ID | Task | DoD |
|---|---|---|
| P0-1 | Confirm scope lock in [15-deferred-backlog.md](15-deferred-backlog.md); SSLCommerz API details verified (D-20) | Register updated; no deferred work scheduled |
| P0-2 | pnpm monorepo: `apps/api`, `apps/web`, `packages/domain`, `packages/shared` | Install/lint/typecheck scripts green |
| P0-3 | `docker-compose.yml`: MongoDB replica set for local transactions | Transaction smoke test passes |
| P0-4 | Typed env config + `.env.example` (BDT/timezone/cron secret/email) | Fail-fast validation; no secrets in git |
| P0-5 | CI: lint, typecheck, unit tests | Green on clean checkout |
| P0-6 | `vercel.json` skeleton + root README local setup | Deploy target documented |

## Phase 1 — Domain layer (gate: pure rules tested)

| ID | Task | Rules |
|---|---|---|
| P1-1 | Shared types/enums (BDT money, statuses) | FR-050 |
| P1-2 | `validateJourney` + `segmentsForJourney` | BR-01/02 |
| P1-3 | Availability evaluation (capacity ≤100) | BR-03 |
| P1-4 | Flat fare calculation + price snapshot | BR-05 |
| P1-5 | Seat allocation (lowest free seat, overlapping-safe) | BR-07 |
| P1-6 | Hold expiry/state transition guards | BR-08/09 |
| P1-7 | Booking limit validation (≤10, no user lifetime cap) | BR-11 |
| P1-8 | Unit tests for all rules, including edge cases E-01…E-20 | NFR-010 |

## Phase 2 — Data layer (gate: transactions verified)

| ID | Task | DoD |
|---|---|---|
| P2-1 | Mongo connection + health readiness | `/health/ready` works |
| P2-2 | Versioned index migrations + synthetic seed stations/trains | Unique indexes asserted; reproducible seed |
| P2-3 | Station/train/service repositories | Indexed search; explain plan checked |
| P2-4 | Inventory repository with guarded updates + seat reservations | Concurrent oversell test passes |
| P2-5 | Booking/ticket/idempotency repositories + transaction helper | Hold/confirm/expire transactions tested |
| P2-6 | Payment/webhook/outbox/email-log repositories | Dedupe and uniqueness tests pass |
| P2-7 | Test harness with replica set + factories | Runs in CI with no external services |

## Phase 3 — Auth and API foundation (gate: contract stable)

| ID | Task | Rules |
|---|---|---|
| P3-1 | Better Auth integration; verification optional, not a booking gate (D-19) | FR-020 |
| P3-2 | Middleware: request ID, Zod validation, errors, rate limits | NFR-005/011 |
| P3-3 | RBAC policy + middleware for passenger/operator/admin | FR-022 |
| P3-4 | Public catalog + search + availability endpoints | FR-001–013 |
| P3-5 | OpenAPI generation from shared schemas | NFR-013 |
| P3-6 | API integration tests for public endpoints | Happy path + validation |

## Phase 4 — Booking lifecycle (gate: no oversell, no unpaid confirmation)

| ID | Task | Rules |
|---|---|---|
| P4-1 | Hold use case with transaction + idempotency | FR-030–036 |
| P4-2 | `PaymentProvider` interface + mock implementation | FR-044 |
| P4-2b | SSLCommerz sandbox adapter: create session, IPN signature check, Order Validation API call (`VALID`/`VALIDATED`), `risk_level` guard, redirects (UI-only), env config | FR-040/041/045 |
| P4-3 | Payment intent endpoint (server amount, lazy expiry) | FR-040 |
| P4-4 | IPN validation + dedupe + confirmation; browser redirects never confirm | FR-041/050 |
| P4-5 | Expiry scheduled handler + lazy expiry on read | FR-033, E-02/E-13/E-17 |
| P4-6 | Payment failure path; release inventory | FR-042 |
| P4-7 | Outbox dispatcher (scheduled) + exception record for paid-after-expiry | D-17 |
| P4-8 | Reconciliation scheduled job (inventory, payments, stale holds) | FR-043 |
| P4-9 | Concurrency/race tests: oversell, duplicate IPN, late payment, forged redirect | T-003–T-011, T-028–T-030 |
| P4-10 | Manual sandbox smoke test with SSLCommerz test credentials (no automated real calls) | FR-040/041, D-20 |

## Phase 5 — Customer UI (gate: full flow usable)

| ID | Task | Rules |
|---|---|---|
| P5-1 | Tailwind design system + layout | §08.6 |
| P5-2 | Auth pages tied to Better Auth | FR-020 |
| P5-3 | Search + station typeahead + filters | FR-010/011 |
| P5-4 | Service detail with stop timeline | FR-013 |
| P5-5 | Checkout with passenger forms + countdown | FR-030/036 |
| P5-6 | Mock payment page + bounded polling | FR-040/041 |
| P5-7 | Confirmation + ticket view | FR-050 |
| P5-8 | My bookings + booking detail + saved profiles | FR-021/051 |
| P5-9 | Playwright E2E: search → book (mock) → ticket | NFR-010 |

## Phase 6 — Email (gate: ticket delivered or visibly pending)

| ID | Task | Rules |
|---|---|---|
| P6-1 | Email provider interface + Resend integration (D-16) | FR-052 |
| P6-2 | Ticket email template (BDT, times in Asia/Dhaka) | FR-052 |
| P6-3 | Outbox email worker + retries + dead-letter | BR-13 |
| P6-4 | Resend endpoint (owner-scoped, rate-limited) + email log | FR-052/053 |
| P6-5 | Admin email-log view | FR-062 |
| P6-6 | Tests: provider failure, retry, duplicate webhook → one email | E-03/E-12 |

## Phase 7 — Staff console (gate: operations possible)

| ID | Task | Rules |
|---|---|---|
| P7-1 | Station CRUD + deactivation | FR-001 |
| P7-2 | Train template CRUD with stop editor | FR-002 |
| P7-3 | Service generation/publish/archive | FR-003 |
| P7-4 | Fare/capacity editor (≤100 guard) | FR-004, BR-14 |
| P7-5 | Booking search/detail for staff (audited) | FR-060 |
| P7-6 | Role management + settings (admin) | FR-061 |
| P7-7 | Audit log viewer (admin) | FR-062 |
| P7-8 | RBAC tests across staff endpoints | §03 |

## Phase 8 — Hardening (gate: checklist passed)

| ID | Task | DoD |
|---|---|---|
| P8-1 | Security checklist and fixes | §9.10 |
| P8-2 | Load test search/hold; tune indexes | NFR-001/002 |
| P8-3 | Accessibility audit + keyboard walkthrough | NFR-007 |
| P8-4 | Logs, metrics, error tracking, alerts | NFR-011 |
| P8-5 | PITR restore drill + runbook | NFR-012 |

## Phase 9 — Deployment (gate: production smoke passes)

| ID | Task | DoD |
|---|---|---|
| P9-1 | Provision Atlas M10+ and Vercel project | Private network, least-privilege credentials |
| P9-2 | Env/secrets (Resend, SSLCommerz sandbox/live) + migrations in deploy pipeline | Repeatable deploy, no manual DB edits; live keys only in production env |
| P9-3 | Deploy web + API function + schedules; verify same-origin session | Login → booking works on preview URL |
| P9-4 | Smoke test + rollback rehearsal | Documented rollback steps verified |
| P9-5 | Portfolio README, diagram, screenshots, demo account | Reviewer can run in < 10 min |

## Phase 10 — Deferred (do not implement in MVP)

See [15-deferred-backlog.md](15-deferred-backlog.md): cancellation/refunds (`DFR-070/071`), waitlist (`DFR-072`), classes/quotas (`DFR-073`), service cancellation (`DFR-074`), seat preference, SMS/PDF/QR/i18n, and deferred ambiguities D-09/D-17/D-18/D-21. SSLCommerz live credentials are a deployment gate (D-20), not a deferred feature.

## Definition of Done

1. Linked FR/BR IDs; docs updated with behavior.
2. Typed, linted, formatted; security/performance/edge review done.
3. Tests written and passing (unit + integration/E2E as appropriate).
4. No unrelated files changed without justification.
5. Purpose → design → expected behavior explained before implementation starts.

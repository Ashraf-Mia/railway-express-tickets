# Railway Ticket Booking System — Documentation Index

**Document status:** Draft v0.6 (planning complete; scope locked for MVP; frontend design tokens finalized — Manrope/Inter with the green/gold palette; homepage built; frontend auth pages, session navbar and client route guards implemented, backend auth integration pending)  
**Audience:** Project owner, implementation team, reviewers  
**Last updated:** 2026-12-03

> **Scope lock:** Per owner instruction, all unresolved ambiguities and advanced edge cases are **out of MVP scope** and are recorded in [15-deferred-backlog.md](15-deferred-backlog.md). They will be handled in a future version after a new approval.

## Agreed MVP scope (v0.2)

| Topic | Decision |
|---|---|
| In scope | Search, book (hold → payment → confirmed ticket), accounts, email notification |
| Out of scope (MVP) | Cancellation, refunds, waitlist, travel classes, quotas |
| Market / locale | Bangladesh, `Asia/Dhaka`, BDT (paisa as minor units) |
| Capacity | Maximum 100 seats per train/service; one flat fare per service (D-12) |
| Booking limits | No limit on tickets per person; max 10 passengers per booking (configurable UI cap) |
| Roles | `PASSENGER`, `OPERATOR`, `ADMIN` |
| Payment | SSLCommerz hosted checkout (sandbox first) with validated IPN; mock adapter for dev/tests (D-01/D-15) |
| Auth | Better Auth, same-origin API under Vercel (D-06); email verification optional (D-19) |
| Hold / email | 10-minute hold (D-03); ticket email via Resend (D-16) |
| Inventory | Segment capacity buckets + seat reservations with unique index, MongoDB transactions |
| Deployment | Vercel for web + Express API (serverless) + cron; MongoDB Atlas replica set |

Deferred topics remain documented as **Phase 2** so the design does not paint us into a corner.

## Reading order

| # | Document | What it answers |
|---|---|---|
| 00 | [README.md](README.md) | Index and current scope |
| 01 | [01-project-requirements.md](01-project-requirements.md) | Vision, scope, stakeholders, constraints, risks |
| 02 | [02-functional-nonfunctional-requirements.md](02-functional-nonfunctional-requirements.md) | Testable functional and quality requirements |
| 03 | [03-user-roles-permissions.md](03-user-roles-permissions.md) | Who can do what |
| 04 | [04-business-logic.md](04-business-logic.md) | Domain rules, workflows, state machines, edge cases |
| 05 | [05-system-architecture.md](05-system-architecture.md) | System shape, technology, deployment, cross-cutting concerns |
| 06 | [06-database-design.md](06-database-design.md) | Collections, indexes, consistency and transaction boundaries |
| 07 | [07-api-design.md](07-api-design.md) | HTTP contract, errors, idempotency, webhooks |
| 08 | [08-ui-ux-structure.md](08-ui-ux-structure.md) | Pages, flows, components, accessibility |
| FS | [frontend-design-system.md](frontend-design-system.md) | Authoritative visual identity, tokens, component library, page-by-page UI specs |
| 09 | [09-security.md](09-security.md) | Threat model, controls, secure coding rules |
| 10 | [10-open-decisions.md](10-open-decisions.md) | Decision register; open items moved to deferred backlog |
| 11 | [11-development-roadmap.md](11-development-roadmap.md) | Small, ordered, reviewable implementation tasks |
| 12 | [12-testing-strategy.md](12-testing-strategy.md) | Test pyramid, critical cases, CI gates |
| 13 | [13-user-journeys.md](13-user-journeys.md) | Step-by-step user flows with Mermaid journey diagrams |
| 14 | [14-technology-decisions.md](14-technology-decisions.md) | Stack evaluation, alternatives, dependencies, official references |
| 15 | [15-deferred-backlog.md](15-deferred-backlog.md) | Ambiguities and edge cases excluded from MVP |
| DB | [database-design.md](database-design.md) | Authoritative MongoDB deep-dive: BSON types, samples, indexes, validation, transactions |
| API | [api-design.md](api-design.md) | Authoritative REST deep-dive: schemas, RBAC/ownership, errors, idempotency, consistency |
| PLAN | [roadmap.md](roadmap.md) | Authoritative roadmap deep-dive: dependencies, milestones, acceptance criteria |

## Conventions

- **Must / Should / May** follow RFC 2119 meaning.
- IDs: `FR-*` functional, `NFR-*` non-functional, `BR-*` business rule, `DFR-*` deferred requirement, `D-*` decision, `P#-*` roadmap task.
- A `DEFERRED` decision or any `DFR-*` item is **out of MVP scope**; see [15-deferred-backlog.md](15-deferred-backlog.md). Check [10-open-decisions.md](10-open-decisions.md) before implementing.
- Money is an **integer number of paisa** plus `currency: "BDT"` — never a floating-point value.
- Times are stored in UTC and displayed in `Asia/Dhaka`.
- **Terminology:** the word "cron"/"scheduled job" in these docs means **Vercel Schedules** (Vercel documents Cron Jobs as legacy). Local/monorepo variables such as `CRON_SECRET` keep that name for compatibility.

## Maintenance rules

1. Behavior changes start as doc changes with rationale.
2. Update requirement, business rule, API contract, and tests together.
3. Add a `D-*` entry whenever a decision cannot be derived from existing docs.
4. Keep diagrams in Mermaid and under version control.
5. Never commit secrets, real passenger data, or payment credentials.

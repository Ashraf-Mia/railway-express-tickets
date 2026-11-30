# Project instructions — Railway Ticket Booking System

These rules apply to the whole repository. More specific instructions may be added later in `apps/api/AGENTS.md` or `apps/web/AGENTS.md`; repository-wide rules here still apply.

## 1. Project status

- This repository is in **planning + skeleton phase**. `docs/` is complete; `apps/` contains empty placeholders only.
- **Do not implement application features until the user explicitly approves implementation.**
- Before any implementation task, explain its purpose, design, and expected behavior, then wait for approval.
- Ask before any destructive or architecture-changing operation (deleting files, moving directories, changing the approved layout, adding new top-level folders).

## 2. Scope lock (highest priority)

- MVP: search, book (hold → payment → confirmed ticket), accounts, email.
- **Out of MVP:** cancellation, refunds, waitlist, travel classes, quotas, seat selection, coupons, SMS/PDF/QR/i18n.
- Unresolved decisions `D-09`, `D-17`, `D-18`, `D-20`, `D-21` use the conservative defaults recorded in [docs/15-deferred-backlog.md](docs/15-deferred-backlog.md). Do not guess or "improve" them.
- Any new ambiguity is logged as a new `D-*` entry and excluded from MVP until approved.

## 3. Authoritative sources

Read the relevant document before changing behavior; update the document before changing code.

| Topic | Source |
|---|---|
| Requirements and IDs | `docs/02-functional-nonfunctional-requirements.md` |
| Business rules | `docs/04-business-logic.md` |
| Architecture / layout | `docs/05-system-architecture.md` |
| Database | `docs/database-design.md` (deep-dive), `docs/06-database-design.md` (summary) |
| API contract | `docs/api-design.md` (deep-dive), `docs/07-api-design.md` (summary) |
| Roadmap | `docs/roadmap.md` (deep-dive), `docs/11-development-roadmap.md` (summary) |
| Decisions | `docs/10-open-decisions.md`, `docs/15-deferred-backlog.md` |

## 4. Repository structure and boundaries

Approved layout (do not restructure without approval):

```text
apps/api/src/{application,infrastructure,modules,platform}
apps/web/{app,components,lib,public}
docs/
.opencode/opencode.json
AGENTS.md
README.md
```

- **Never mix frontend and backend source.** Web code lives only in `apps/web`; server code only in `apps/api`.
- The web app calls the API through same-origin `/api/v1/*`; no duplicate business logic in the UI.
- Shared types and Zod schemas belong in a dedicated shared package when Phase 0 tooling is approved — not copied into both apps.

### Backend layering

| Directory | Allowed responsibility |
|---|---|
| `application/` | Use cases and workflow orchestration; depends on domain interfaces, not Express or MongoDB types |
| `infrastructure/` | MongoDB repositories, SSLCommerz/mock/Resend adapters, concrete integrations |
| `modules/` | Feature grouping (catalog, booking, payment, tickets) — routes/controllers that call application use cases |
| `platform/` | Cross-cutting core: config, errors, logging, auth middleware, health, rate limiting |

Rules: dependencies point inward (modules → application → domain/interfaces); infrastructure implements interfaces, never the reverse. No provider SDK import outside `infrastructure/`.

### Frontend structure

- Next.js App Router in `app/`; reusable presentational components in `components/`; client helpers and generated API types in `lib/`; static files in `public/`.
- Keep domain rules out of components; call the API and render states. Mobile-first at 360 px and WCAG 2.1 AA on the critical path.

## 5. Coding standards

- Strict TypeScript everywhere; no `any` in domain or API contracts.
- Money is an **integer number of paisa** plus `currency: "BDT"` — never floating point.
- Store timestamps in UTC; display in `Asia/Dhaka`; travel dates are `YYYY-MM-DD`.
- Validate all input with shared Zod schemas; reject unknown fields and `$`/`.` in user object keys.
- Server computes all prices and holds; never trust client amounts.
- Better Auth handler must be mounted **before** `express.json()`; ESM only.
- Use MongoDB transactions only for hold, confirm, expiry, payment failure, and guarded catalog edits; pass the session to every operation. No external I/O inside a transaction.
- Only a validated IPN confirms a booking. Browser return URLs are UI-only.
- Email is outbox-based with leases, retries, and dead-lettering; the ticket stays visible even if email fails.

## 6. Development rules

1. One feature at a time; follow the phase gates in `docs/roadmap.md`.
2. Every task links to `FR-*`/`BR-*` IDs; docs and tests change with behavior.
3. Tests use the mock payment adapter; automated tests never call a real gateway.
4. `≥80%` domain line coverage; 100% of critical concurrency/payment branches.
5. No secrets, real passenger data, or payment credentials in git, logs, URLs, or client bundles.
6. Append-only audit entries for every staff mutation with a `reason`.
7. After changes: run typecheck, lint, and the relevant tests (commands will be defined in Phase 0).
8. Do not add collections, endpoints, folders, dependencies, or abstractions "just in case".

## 7. OpenCode configuration

- `AGENTS.md` is discovered automatically by OpenCode and applies repository-wide.
- Project config is `.opencode/opencode.json` (OpenCode V2, `$schema` included); config changes reload automatically.
- `.agents/` is an empty compatibility placeholder; no custom agent or skill is defined because none is yet genuinely useful. Add skills under `.opencode/skills/<id>/SKILL.md` only when a repeated workflow is proven.
- The config asks for approval before destructive Git shell commands; respect those prompts.

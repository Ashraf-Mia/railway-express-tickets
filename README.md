# Railway Ticket Booking System

Bangladesh-focused railway ticket booking demo/portfolio project: search trains, hold seats for 10 minutes, pay through SSLCommerz (mock adapter for local development), and receive an e-ticket by email.

**Status (2026-11-30): planning and skeleton phase.** All approved design work is in `docs/`. No application code has been written and no dependencies have been installed.

## Current state

| Item | State |
|---|---|
| Documentation | 19 Markdown files in `docs/` — complete MVP design |
| Source code | None — empty, git-tracked placeholder folders only |
| Tooling / `package.json` | Not created yet (Phase 0 task) |
| Dependencies | Not installed |
| Root instructions | `AGENTS.md` |
| OpenCode project config | `.opencode/opencode.json` |

## Project structure

The approved layout in `docs/05-system-architecture.md` is authoritative:

```text
railway-express-tickets/
├── apps/
│   ├── api/
│   │   └── src/
│   │       ├── application/     # Use cases and business workflows (planned)
│   │       ├── infrastructure/  # MongoDB, providers, external services (planned)
│   │       ├── modules/         # Feature modules: catalog, booking, payment (planned)
│   │       └── platform/        # Shared backend core: config, errors, logging (planned)
│   └── web/
│       ├── app/                 # Next.js App Router (planned)
│       ├── components/          # Shared UI components (planned)
│       ├── lib/                 # Client helpers and API types (planned)
│       └── public/              # Static assets (planned)
├── docs/                        # Approved design documentation
├── .agents/                     # Reserved placeholder for shared agent/skill assets
├── .opencode/
│   └── opencode.json            # OpenCode V2 project configuration
├── AGENTS.md                    # Repository-wide rules for coding agents
├── skills-lock.json             # Intentionally omitted — see note below
└── README.md                    # This file
```

The placeholder folders contain only `.gitkeep` files so the intended structure is tracked by Git. Nothing in `apps/` is implemented yet.

> **Note on `skills-lock.json`:** this is not an OpenCode V2 convention. OpenCode discovers skills from `.opencode/skills/<id>/SKILL.md` (with `.agents/skills/` as a compatibility source). A lockfile would be fabricated metadata, so it is not created.

## Technology decisions (approved)

| Layer | Choice |
|---|---|
| Frontend | Next.js (App Router), TypeScript, Tailwind CSS |
| Backend | Node.js, Express, TypeScript |
| Database | MongoDB Atlas replica set (transactions required) |
| Auth | Better Auth, same-origin API |
| Payments | SSLCommerz behind a `PaymentProvider` interface; mock adapter for dev/tests |
| Email | Resend |
| Hosting | Vercel (web + API function + Schedules) |

See [docs/14-technology-decisions.md](docs/14-technology-decisions.md) for evaluation and official references.

## Documentation

Start at [docs/README.md](docs/README.md). Key deep-dives:

- [docs/database-design.md](docs/database-design.md) — collections, BSON types, indexes, transactions
- [docs/api-design.md](docs/api-design.md) — REST contract, RBAC, idempotency, payment consistency
- [docs/roadmap.md](docs/roadmap.md) — phases, dependencies, acceptance criteria
- [docs/15-deferred-backlog.md](docs/15-deferred-backlog.md) — **out of MVP scope**

## Setup (planned — not yet available)

Prerequisites for the future implementation:

- Node.js with ESM support and pnpm
- Docker (local single-node MongoDB replica set for transactions)
- MongoDB Atlas M10+ for deployment (shared M0 does not support transactions)
- Vercel CLI, a verified Resend domain, and SSLCommerz sandbox credentials

The following commands will be added in Phase 0 and verified before use:

```text
pnpm install
pnpm dev          # local API + web
pnpm test         # unit + integration tests
pnpm typecheck
pnpm lint
```

Do not run or document these as working until the workspace tooling exists.

## Scope lock

Cancellation, refunds, waitlist, travel classes, quotas, seat selection, and all unresolved `D-*`/`DFR-*` items are **out of MVP scope** and must not be implemented without a new approval. See [docs/15-deferred-backlog.md](docs/15-deferred-backlog.md).

## Development rules

Read [AGENTS.md](AGENTS.md) before making changes. In short: explain purpose → design → expected behavior before implementing anything, ask before destructive or architecture-changing operations, and never add a deferred feature "just in case".

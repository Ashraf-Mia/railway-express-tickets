# 14 — Technology Decisions

Evaluation criteria: **simplicity**, **type safety**, **deployment fit (Vercel)**, **ecosystem**, **cost**, and **portfolio value**. Exact package versions must be pinned when implementation starts; verify current versions from official docs rather than guessing.

## 14.1 Stack evaluation

| Layer | Chosen | Alternatives considered | Why chosen |
|---|---|---|---|
| Frontend | **Next.js + TypeScript + Tailwind CSS** | Vite + React SPA; Nuxt; SvelteKit | SSR for search pages, App Router, one Vercel deployment, strong TS support. Tailwind keeps styling local and consistent. |
| Backend | **Node.js + Express + TypeScript** | NestJS; Fastify; Hono; Next.js API routes only | Express is simple and well-understood; separate API keeps domain logic framework-free. NestJS adds decorators/DI complexity not needed at this scope. |
| Database | **MongoDB Atlas (replica set)** | PostgreSQL + Prisma; MySQL | Document model fits schedules/snapshots; transactions cover inventory invariants; no joins needed for main reads. PostgreSQL would be equally valid but adds ORM/relational mapping work. |
| Auth | **Better Auth** | Auth.js/NextAuth; Clerk; Firebase Auth | Framework-friendly, self-hosted, session cookies, no vendor lock-in. Clerk is easier but paid and less transparent for a portfolio. |
| Payments | **SSLCommerz** (mock adapter for dev/tests) | bKash/Nagad direct; Stripe; Razorpay | Owner decision; Bangladesh-focused, hosted checkout, IPN + validation API. Keep provider behind interface. |
| Email | **Resend** | SMTP/Nodemailer; Brevo/Mailgun | Simple API, verified domain, good DX; transaction emails only. |
| Hosting | **Vercel** (web + API function + schedules) | Render/Railway/Fly.io split hosting | Single platform, same-origin cookies, no server management. |
| Monorepo | **pnpm workspaces** | npm/yarn workspaces, Turborepo | Fast, strict dependency resolution; shared types without publishing packages. |
| Validation | **Zod** | Joi, Yup, class-validator | Shared schemas between web and API; generates OpenAPI. |
| Testing | **Vitest + Supertest + Playwright** | Jest, Cypress | Vitest is fast and ESM-native; Playwright covers critical E2E flow. |
| Logging | **pino** | Winston | Structured JSON, low overhead, easy redaction. |

## 14.2 Planned dependencies (names only; no installation in planning phase)

- **Runtime:** `next`, `react`, `react-dom`, `express`, `mongodb`, `better-auth`, `zod`, `resend`, `pino`.
- **Dev/test:** `typescript`, `tailwindcss`, `vitest`, `supertest`, `playwright`, `mongodb-memory-server`, `tsx`, `eslint`, `prettier`, `zod-to-openapi`.
- **Platform:** `vercel` CLI / `vercel.json` for schedules and environment variables.
- Avoid extra state libraries (Redis, queues) in MVP; MongoDB outbox + leases are sufficient.

## 14.3 Integration facts verified from official documentation

### Better Auth + Express
Official guide: https://www.better-auth.com/docs/integrations/express

- ESM only (`"type": "module"`); CommonJS is not supported.
- Mount the handler **before** `express.json()` because body parsers consume the request stream: `app.all("/api/auth/*", toNodeHandler(auth))` for Express v4; `/api/auth/*splat` for Express v5.
- Read sessions in routes with `auth.api.getSession({ headers: fromNodeHeaders(req.headers) })`.
- Health check: `GET /api/auth/ok`.
- Consequence: our middleware order in `apps/api` is auth handler → body parser → validation → RBAC → handlers.

### MongoDB transactions
Official guide: https://www.mongodb.com/docs/manual/core/transactions/

- Multi-document ACID transactions are supported; single-document writes are already atomic.
- Transactions require a **replica set** (local dev must run one; Atlas provides it).
- Pass the `session` to **every** operation inside the transaction.
- Prefer the callback API (`withTransaction`) — the driver retries transient errors and uncertain commit results.
- Consequence: hold/confirm/expiry use transactions; local `docker-compose.yml` starts a single-node replica set.

### SSLCommerz
Official references: https://developer.sslcommerz.com/doc/v4 and https://sslcommerz.com/integration-document

Three APIs are required: **Create Session**, **IPN listener**, **Order Validation**.
- Session request uses `store_id`, `store_passwd`, `tran_id`, `total_amount`, `currency=BDT`, and success/fail/cancel/IPN URLs; response contains `GatewayPageURL`.
- Amount must be between **10.00 and 500000.00 BDT**.
- IPN arrives as HTTP POST with fields including `status`, `tran_id`, `val_id`, `amount`, `currency`, `store_amount`, `risk_level`, `verify_sign`/`verify_key`.
- Validation API (GET):
  - Sandbox: `sandbox.sslcommerz.com/validator/api/validationserverAPI.php`
  - Live: `securepay.sslcommerz.com/validator/api/validationserverAPI.php`
  - Params: `val_id`, `store_id`, `store_passwd`, `v=1`, `format=json`.
  - Status: `VALID` (success), `VALIDATED` (success, validated more than once), `INVALID_TRANSACTION`.
- IPN signature (`verify_sign`) protects integrity; the **Order Validation API is what confirms** the payment. Both checks are required.
- TLS 1.2+ required; IPN listener must be publicly reachable on port 443 (Vercel satisfies this).
- `risk_level = 1` means a risky transaction; official integrations hold it for manual verification. MVP rule: do not confirm; create an exception (D-21 deferred advanced review flow).

### Vercel scheduling
Official guide: https://vercel.com/docs/cron-jobs

- Cron Jobs are documented as a legacy feature being migrated to **Schedules**; prefer Schedules where available, otherwise Cron Jobs via `vercel.json`.
- Scheduler sends an HTTP **GET** to the configured path with `x-vercel-cron-schedule` header and `vercel-cron/1.0` user agent.
- Cron timezone is UTC; our display timezone remains `Asia/Dhaka`.
- Consequence: internal endpoints use GET/POST with `CRON_SECRET` and verify the scheduler header; they never rely on browser traffic.

### Resend
Official guide: https://resend.com/docs/introduction

- Requires a verified sending domain and an API key.
- Transactional email is the appropriate product for ticket delivery.
- Consequence: domain verification is a deployment prerequisite; API key stays server-side.

## 14.4 Explicit non-choices

- **No Redis/BullMQ in MVP**: outbox documents with leases handle expiry and email retries; add queues only if volume demands it.
- **No travel class/quota model**: one fare and one capacity per service.
- **No cancellation/refund subsystem**: deferred by owner decision.
- **No client-side amount calculation**: server snapshot only.
- **No direct card handling**: SSLCommerz hosted checkout only.

## 14.5 Decision triggers for revisiting

| Trigger | Revisit |
|---|---|
| SSLCommerz live credentials supplied | Switch `SSLCOMMERZ_ENV` to live; run P4-10 smoke test |
| Owner approves cancellation policy | Open DFR-070/071 and add refund adapter |
| Traffic exceeds Vercel function/schedule limits | Consider dedicated worker host and Redis queue |
| Multi-currency requirement | Add currency layer; currently BDT only |

# 10 — Decision Register

**DECIDED** = confirmed by owner or verified from official docs. **DEFERRED** = ambiguous / advanced item excluded from MVP per owner instruction. **MVP DEFAULT** = conservative behavior used until a future version is approved.

See [15-deferred-backlog.md](15-deferred-backlog.md) for the full out-of-scope list.

## Decided

| ID | Decision | Result |
|---|---|---|
| D-01 | Payment approach | Mock adapter for dev/tests + SSLCommerz for sandbox/live |
| D-02 | Roles | `PASSENGER` (Customer), `OPERATOR` (Staff), `ADMIN` — code casing superseded by D-22 |
| D-03 | Hold duration | 10 minutes, configurable via env |
| D-04 | Classes/quotas | None in MVP: one fare, one capacity per service |
| D-05 | Market/locale | Bangladesh, `Asia/Dhaka`, BDT (paisa) |
| D-06 | Auth topology | Same-origin API on Vercel; first-party cookies |
| D-07 | Cancellation/refund | **Not in MVP** — no cancel, refund, or waitlist |
| D-10 | Backend hosting | Vercel serverless function + Vercel Schedules |
| D-11 | Inventory model | Segment buckets + per-seat reservations with unique index |
| D-12 | Fare model | Flat fare per service |
| D-13 | Notifications | Email in MVP |
| D-14 | Demo data | Synthetic seed data |
| D-15 | Payment gateway | **SSLCommerz** (Bangladesh); sandbox first, live credentials later |
| D-16 | Email provider | Resend |
| D-19 | Email verification | **Not required** before booking; ticket email still sent |
| D-20 | SSLCommerz API details | Verified from official docs: 3-API flow, validation endpoints/statuses, 10–500000 BDT range. Live credentials still a deployment gate. |
| D-22 | Role code casing (owner override) | Lowercase `customer` / `operator` / `admin` in the database, API and client. `customer` is the default on sign-up; clients never submit a role. Uppercase codes in older plan text are legacy. |

## Deferred / MVP defaults (not open questions during implementation)

| ID | Item | MVP default | Future version |
|---|---|---|---|
| D-09 | PII collection & retention | Name/age/gender only; audit ≥12 months, webhooks 90 days | v1.1+ after privacy policy approval |
| D-17 | Paid after hold expiry | No confirmation; exception record + staff email | v1.1 with refund workflow |
| D-18 | Passenger cap per booking | 10 (no per-user lifetime limit) | v1.1 if owner changes it |
| D-21 | `risk_level = 1` payments | No confirmation; exception for manual review | v1.2 verification workflow |

## Notes

- Official references used: [Better Auth Express](https://www.better-auth.com/docs/integrations/express), [MongoDB transactions](https://www.mongodb.com/docs/manual/core/transactions/), [SSLCommerz v4](https://developer.sslcommerz.com/doc/v4), [Vercel Schedules (Cron Jobs legacy)](https://vercel.com/docs/cron-jobs), [Resend](https://resend.com/docs/introduction).
- The original analysis included cancellation, refunds, classes, and quotas. Those sections were rewritten rather than left in place; they are preserved as `DFR-*` entries and in [15-deferred-backlog.md](15-deferred-backlog.md).
- Any new ambiguity found during implementation is logged here as `DEFERRED` and excluded from MVP until approved.

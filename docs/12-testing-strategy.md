# 12 — Testing Strategy (MVP)

## 12.1 Pyramid

| Layer | Tooling | Scope |
|---|---|---|
| Unit | Vitest | Pure domain: journey, availability, fare, seat allocation, state guards, booking limits |
| Integration | Vitest + `mongodb-memory-server` replica set + Supertest | Transactions, repositories, API routes |
| Contract | Generated OpenAPI + schema tests | DTOs match documented API |
| E2E | Playwright | Search → hold → mock payment → ticket; expiry path |
| Manual/A11y | axe + keyboard walkthrough | Critical UI flows |

> Verify `mongodb-memory-server` can start a replica set; transactions require it. Otherwise use Docker Mongo in CI.

## 12.2 Critical test matrix

| ID | Scenario | Expected | Rule |
|---|---|---|---|
| T-001 | `fromIndex >= toIndex` | Validation error, no writes | BR-01 |
| T-002 | `segmentsForJourney(2,5) = [2,3,4]` | Correct segments | BR-02 |
| T-003 | Middle segment full | Booking rejected | BR-03 |
| T-004 | Two concurrent holds for last seat | Exactly one succeeds | FR-031/032 |
| T-005 | Seat reused on non-overlapping segments | Both bookings succeed | BR-07 |
| T-006 | Overlapping segments cannot reuse a seat | Second gets another seat or fails | BR-07 |
| T-007 | Fare edited after hold | Payable amount unchanged | BR-05 |
| T-008 | Train template edited after publish | Published service unchanged | BR-09 |
| T-009 | Capacity set to 101 or below confirmed | Rejected | BR-14 |
| T-010 | Invalid/failed gateway validation | 400 (or ignored IPN), no state change | FR-041 |
| T-011 | Duplicate provider event | Confirmed once, one email queued | E-03 |
| T-012 | Valid IPN after expiry | Not confirmed; exception recorded | E-02 |
| T-028 | Browser `success` redirect without valid IPN | No state change; booking stays `AWAITING_PAYMENT` | E-21 |
| T-029 | IPN amount/`tran_id` mismatch with stored intent | Rejected; security log; no confirmation | FR-041 |
| T-030 | Replayed `tran_id:val_id` pair | Deduped; no second confirmation or email | E-03 |
| T-031 | Total below 10 BDT or above 500000 BDT | Hold rejected before gateway call | FR-040 |
| T-032 | IPN with `risk_level = 1` | No confirmation; exception record | D-21 |
| T-013 | Duplicate idempotency key | Original booking; one inventory decrement | E-04 |
| T-014 | Expiry scheduled job run twice | Inventory released once | BR-09 |
| T-015 | Lazy expiry on read/payment | Stale hold expired without a scheduler run | E-13 |
| T-016 | Client sends altered amount | Server amount used; attempt logged | E-11 |
| T-017 | User A reads user B's booking | 404, no data | §9.3 |
| T-018 | Passenger tries staff endpoint | 403 | §03 |
| T-019 | Operator tries role management | 403 | §03 |
| T-020 | 11 passengers submitted | Validation error | BR-11 |
| T-021 | 50 bookings by same user | All allowed (rate limit only) | FR-035 |
| T-022 | Cross-midnight journey | UTC correct, "+1 day" display | E-08 |
| T-023 | Email provider failure | Outbox retries; ticket still viewable | E-12 |
| T-024 | Resend email for another user's booking | 404 | §9.6 |
| T-025 | Inventory counters vs tickets after randomized run | No drift | BR-12 |
| T-026 | NoSQL operator in query | Rejected | §9.4 |
| T-027 | Amount shown in BDT/paisa end to end | No float rounding errors | NFR-004 |

## 12.3 Practices

- Factories (`makeService`, `makeBooking`, `makeBucket`) with overrides.
- Domain tests use plain objects; no DB.
- Inject `clock` and `idGenerator` — never assert on `Date.now()`.
- Concurrency tests use real Mongo with a replica set and `Promise.all`.
- Negative tests mandatory for every guarded transition and payment-notification path (including forged browser redirects).
- Flaky tests treated as bugs; no permanent `retry(3)`.
- Coverage: ≥ 80% domain lines; 100% critical branches above; API ≥ 70%.

## 12.4 CI sequence

1. `pnpm install --frozen-lockfile`
2. `pnpm lint && pnpm typecheck`
3. `pnpm test:unit`
4. `pnpm test:integration` (replica set / Docker service)
5. `pnpm test:contract`
6. `pnpm build` (web + API)
7. `pnpm audit --audit-level=high`
8. Preview deployment → Playwright E2E with mock payment
9. Coverage gate

## 12.5 Environment rules

Synthetic data only; fixed dummy secrets; automated tests use the mock payment adapter and never call SSLCommerz or Resend; a manual SSLCommerz **sandbox** smoke test is a separate release task (P4-10); ephemeral DB recreated per run; migrations/seeds run explicitly.

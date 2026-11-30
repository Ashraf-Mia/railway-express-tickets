# 01 — Project Requirements

## 1.1 Vision

A simple, trustworthy railway ticket booking website for a Bangladesh-focused demo/portfolio: passengers search trains between stations, reserve a seat, pay through SSLCommerz hosted checkout (with a mock adapter for local development and tests), and receive an e-ticket by email. Operators manage trains, schedules, fares, and bookings; admins manage staff and system settings.

The project must demonstrate **professional engineering discipline** — clear domain rules, concurrency control, secure payments, documented decisions, and tested critical logic — while staying small enough to finish and explain.

## 1.2 Goals

| ID | Goal | Success criterion |
|---|---|---|
| G-01 | Accurate availability | No confirmed booking exceeds 100 seats or sells the same seat twice on overlapping segments. |
| G-02 | Safe payments | Only verified gateway events confirm a booking; amounts are server-derived; no double charge. |
| G-03 | Complete simple lifecycle | Hold → payment → ticket → email works reliably, including expiry and failure paths. |
| G-04 | Usable UI | Search to ticket in ≤ 4 steps, mobile-first, accessible critical flow. |
| G-05 | Demonstrable quality | Domain logic pure and tested; API documented; deployment repeatable. |
| G-06 | Simple operations | One platform (Vercel) for web + API + cron; one managed database; no self-managed servers. |

## 1.3 Scope for MVP

**Included**
- Station and train catalog (operator-managed).
- Train template → dated service instances; max 100 seats per service; one flat fare per service.
- Search by origin, destination, date; stop-by-stop schedule; live availability.
- Passenger accounts via Better Auth; saved passenger profiles.
- Multi-passenger booking (max 10 per booking, no lifetime limit per person).
- 10-minute payment hold with server-side expiry (D-03).
- Mock payment adapter for local development/automated tests; SSLCommerz adapter for sandbox/live hosted checkout with server-side IPN validation.
- Confirmed e-ticket with reference and seat number; ticket email via Resend (D-16).
- `PASSENGER`, `OPERATOR`, `ADMIN` roles with audited staff actions.
- Basic metrics, structured logs, health checks, audit log.

**Explicitly excluded from MVP** (documented as Phase 2 so the design remains extensible)
- Cancellation, refunds, waitlist, quotas, travel classes, dynamic pricing.
- Live train tracking, QR/gate scanning, PDF tickets, SMS, multilingual UI, mobile apps.
- Seat choice by passenger (seats are auto-allotted), coupon/discount engine.

## 1.4 Stakeholders

| Stakeholder | Interest |
|---|---|
| Passenger | Search, book, pay, receive ticket by email |
| Operator | Keep trains, schedules, fares, and capacity correct; inspect bookings |
| Admin | Manage staff roles, settings, audit trail; full operator capability |
| System cron | Expire holds, dispatch ticket emails, reconcile stuck payments |

## 1.5 High-level use cases

1. **UC-01 Search:** Guest searches origin → destination on a date; sees services, times, fare, available seats.
2. **UC-02 Register/Login:** Passenger signs up and logs in. Email verification is optional and never blocks booking (D-19).
3. **UC-03 Book:** Passenger selects a service, enters up to 10 passengers; system holds seats and locks price.
4. **UC-04 Pay:** Passenger pays on SSLCommerz hosted checkout; a server-validated IPN confirms the booking. Browser return URLs only update the UI and never confirm payment.
5. **UC-05 Ticket:** System creates one ticket per passenger, emails the ticket, shows it in the account.
6. **UC-06 Expire:** Scheduler releases seats if payment is not completed in time.
7. **UC-07 Operate:** Operator creates stations/trains/services, sets fare and capacity (≤100), views bookings.
8. **UC-08 Administer:** Admin changes roles, reviews audit log and booking list.

## 1.6 Constraints

- Bangladesh market: BDT/paisa, `Asia/Dhaka` display timezone, UTC storage.
- MongoDB must be a replica set (transactions used for hold/confirm/expiry). Atlas M10+ or equivalent is required; shared M0 is insufficient.
- No travel classes; a service has one capacity value and one fare value.
- Maximum 100 seats per train; capacity changes above 100 are rejected.
- Vercel-first deployment: Next.js and Express both run as Vercel functions under one domain; scheduled jobs via Vercel Schedules (Cron Jobs are legacy).
- Payment gateway is **SSLCommerz** (D-15): sandbox for development/demo, live only after credentials are supplied. Provider-specific code stays inside the adapter; domain logic is provider-agnostic. Card data is never collected or stored by our app.
- No PII or payment secrets in logs, URLs, or client bundles.

## 1.7 Risks

| Risk | Impact | Mitigation |
|---|---|---|
| Oversell / overlapping-route conflicts | High — passenger cannot travel | Segment buckets + seat reservations + transaction + tests |
| Webhook after expiry | High — paid with no ticket | Guard status; compensate via email/support path (no refund in MVP, see D-17) |
| Duplicate webhook / double click | High — double booking/charge | Unique event IDs and idempotency keys |
| Cron not firing on Vercel | Medium — expired holds linger | Also lazy-expire on read/payment attempt; alert on stale holds |
| Email provider failure | Medium — no ticket delivery | Outbox with retries; ticket always viewable in account |
| Scope creep into refunds/classes | Medium — timeline risk | Strict exclusions; defer to Phase 2 |
| SSLCommerz IPN forged or replayed | High — unpaid ticket confirmed | Validate every IPN against the gateway validation API; match `tran_id`/amount/currency; dedupe by event id; keep store credentials server-only |
| SSLCommerz sandbox/live misconfiguration | Medium — wrong environment charged | Environment selected by typed config; sandbox default; live deploy gated on credential check (D-20) |

## 1.8 Decisions applied

D-01 (mock + SSLCommerz), D-02 (passenger/operator/admin), D-05 (Bangladesh), D-06 (same-origin Vercel), D-07 (no cancellation/refund in MVP), D-10 (Vercel), D-11 (buckets + seats), D-15 (SSLCommerz). Remaining decisions in [10-open-decisions.md](10-open-decisions.md).

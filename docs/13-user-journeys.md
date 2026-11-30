# 13 — User Journeys (MVP)

Step-by-step flows for the five main actors. **Cancellation/refund and seat-picking journeys are future-version only** and are listed at the end.

Notation: **User** = human action, **System** = automated action, **Staff** = operator/admin action. Each journey ends in a visible state; no silent background-only success.

## 13.1 Registration and login (Customer)

```mermaid
journey
    title Customer creates an account
    section Enter
      Open home page: 5: Customer
      Choose Register: 5: Customer
      Enter name, email, password: 4: Customer
    section Verify
      Submit form: 4: Customer
      Create user via Better Auth: 5: System
      Show success / sign in: 5: Customer
```

1. **User** opens `/register`.
2. **User** enters name, email, password.
3. **System** validates via shared Zod schema and Better Auth; shows generic errors (no account enumeration).
4. **System** creates the account and signs the user in. Email verification is **optional** (D-19) — it does not block booking.
5. **User** lands on the previous page or `/account/bookings`.

> Login and password reset follow the same pattern through Better Auth endpoints at `/api/auth/*`.

## 13.2 Train search and service selection (Guest or Customer)

```mermaid
journey
    title Find a train
    section Search
      Enter origin, destination, date: 5: Passenger
      Submit search: 5: Passenger
      See matching services: 4: System
    section Choose
      Compare time, fare, seats: 4: Passenger
      Open service detail: 5: Passenger
      Check stop timeline: 5: Passenger
```

1. **User** opens `/` and picks origin, destination, and travel date (`Asia/Dhaka` display).
2. **System** validates: stations exist, are active, origin ≠ destination, origin appears before destination, date is within the booking horizon.
3. **System** returns services sorted by departure with fare (BDT) and available seats (minimum across travelled segments).
4. **User** opens `/services/[id]`, reviews the stop timeline including `+1 day` markers.
5. **User** clicks **Book**. If guest, **System** redirects to `/login?next=…` and preserves the selection.

## 13.3 Journey and passenger selection (Customer)

> MVP has **no travel class and no passenger seat picker**. The user selects the route endpoints and passengers; the system auto-allots the lowest free seat numbers.

1. **User** confirms `from` and `to` stops on the service detail page.
2. **System** re-checks availability for all segments between those stops (FR-011/FR-031).
3. **User** adds 1–10 passengers, optionally choosing saved profiles from `/account/passengers`.
4. **User** submits → **System** creates a 10-minute hold in one transaction, locks the flat fare, and returns the booking reference.
5. **System** navigates to `/checkout/[ref]` with a visible countdown.

## 13.4 Booking and payment (Customer)

```mermaid
journey
    title Hold, pay, receive ticket
    section Hold
      Review passengers and fare: 5: Customer
      Submit hold: 5: Customer
      See 10-minute countdown: 4: System
    section Pay
      Redirect to SSLCommerz: 5: Customer
      Complete payment: 4: Customer
      IPN validated server-side: 5: System
    section Confirm
      See confirmation page: 5: Customer
      Receive ticket email: 4: System
```

1. **User** reviews passengers, fare, and countdown on `/checkout/[ref]`; price is fixed.
2. **User** clicks **Pay now**. **System** calls the `PaymentProvider` adapter, which creates an SSLCommerz session with a unique `tran_id` and server-computed amount.
3. **System** redirects to SSLCommerz hosted checkout (mock page in local dev).
4. **User** completes payment on the gateway.
5. **System** receives the IPN, verifies the signature, calls the Order Validation API, checks status `VALID`/`VALIDATED`, and matches `tran_id`, amount, and currency.
6. **System** confirms the booking in one transaction, activates tickets, and queues a ticket email.
7. **Browser** returns via success/fail/cancel URL — UI only; it never confirms anything.
8. **UI** polls booking status with a bounded timeout, then shows `/booking/[ref]/confirmed`.
9. **System** sends the ticket email via Resend; if delivery fails, the ticket remains visible in the account.

## 13.5 Viewing the ticket (Customer)

1. **User** opens `/account/bookings` → selects the confirmed booking.
2. **System** shows journey, passengers, auto-allotted seats, fare, and status.
3. **User** opens `/ticket/[number]` for a printable e-ticket (reference, route, seat, times in `Asia/Dhaka`).
4. **User** may request a resend of the ticket email (owner-scoped, rate-limited).

## 13.6 Staff management (Operator / Admin)

```mermaid
journey
    title Publish a train service
    section Setup
      Create stations: 5: Operator
      Create train template with stops: 4: Operator
    section Publish
      Generate dated services: 5: Operator
      Set fare and capacity (<=100): 4: Operator
      Publish service: 5: Operator
    section Monitor
      View inventory and bookings: 4: Operator
```

1. **Staff** signs in and opens `/staff`.
2. **Operator** creates/edits stations (unique codes) and train templates (ordered stops).
3. **Operator** generates dated services; stops are materialized so later template edits do not change published services.
4. **Operator** sets a flat fare in BDT and capacity of 1–100, then publishes. Every mutation includes a reason and writes an audit entry.
5. **Operator** monitors bookings and segment inventory; cannot manage roles or settings.
6. **Admin** has all operator capabilities plus role management, settings, audit log, and email-log review.
7. **System** enforces RBAC server-side; staff views are audited.

## 13.7 Failure and recovery journeys (MVP)

| Journey | User sees | System does |
|---|---|---|
| Hold expires | "Your hold expired. Start a new booking." | Vercel Schedules or lazy expiry transitions booking to `EXPIRED`, releases seats once |
| Payment failed | "Payment was not completed. Try again." | `PAYMENT_FAILED`, releases inventory, new hold allowed |
| Paid after expiry | "Payment received — our team will review." | IPN validation succeeds but booking is expired → exception record + staff email; **no automatic refund in MVP** (D-17 deferred) |
| Email delivery failed | "Ticket is in your account; email retrying." | Outbox retries with backoff; dead-letter after N attempts |
| Seats sold out during hold | "Seats are no longer available." | Guard rejects hold; no partial booking |
| Session expires mid-checkout | Re-authenticate modal; reference preserved | Cookie/session checked on each API call |

## 13.8 Future-version journeys (explicitly not in MVP)

- **Cancellation & refund:** eligibility check → fee preview → confirm → refund status. Depends on DFR-070/DFR-071.
- **Waitlist:** join waitlist → auto-promotion → payment. Depends on DFR-072.
- **Seat selection:** passenger chooses a preferred seat instead of auto-allotment. Depends on future approval.
- **Risk payment review:** `risk_level = 1` payments held for manual verification (D-21 deferred).
- **Service cancellation workflow:** admin cancels a service → mass cancellation/refund. Depends on DFR-074.

See [15-deferred-backlog.md](15-deferred-backlog.md).

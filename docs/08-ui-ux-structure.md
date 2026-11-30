# 08 — UI/UX Structure (MVP)

## 8.1 Design principles

Mobile-first, task-focused, honest states, progressive disclosure, accessible. No class selection (single fare), no cancellation UI in MVP.

## 8.2 Sitemap

```mermaid
flowchart TB
    Home[/"Home + Search (/)"/] --> Results[/"Results (/search)"/]
    Results --> Detail[/"Service detail (/services/[id])"/]
    Detail --> Checkout[/"Checkout (/checkout/[ref])"/]
    Home --> Login[/"Login (/login)"/]
    Home --> Register[/"Register (/register)"/]
    Login --> Bookings[/"My bookings (/account/bookings)"/]
    Register --> Verify[/"Verify email (optional, /verify-email)"/]
    Results --> Checkout
    Checkout --> Pay[/"Mock payment (/pay/[ref])"/]
    Pay --> Confirmed[/"Confirmation (/booking/[ref]/confirmed)"/]
    Bookings --> BookingDetail[/"Booking detail (/booking/[ref])"/]
    BookingDetail --> Ticket[/"Ticket (/ticket/[number])"/]
    Bookings --> Profiles[/"Saved passengers (/account/passengers)"/]
    Admin[/"Staff (/staff)"/] --> StaffTrains[/"Trains & services"/]
    Admin --> StaffBookings[/"Bookings"/]
    Admin --> StaffAudit[/"Audit & settings (admin)"/]
```

## 8.3 Page specifications

| Route | Audience | Content / actions | States |
|---|---|---|---|
| `/` | Guest | Search form (from, to, date), popular routes | Idle, validating |
| `/search` | Guest | Result cards: times, duration, fare (BDT), available seats | Loading, empty, error, pagination |
| `/services/[id]` | Guest | Stop timeline with day offsets, fare, seat count, "Book" (prompts login) | Loading, unavailable |
| `/login`, `/register`, `/forgot-password`, `/verify-email` (optional) | Guest | Better Auth forms; verification not required to book (D-19) | Validation, generic errors, success redirect |
| `/checkout/[ref]` | Passenger | Journey summary, passenger forms/profiles, hold countdown, fare summary | Editing, expiring, expired |
| `/pay/[ref]` | Passenger | Hands off to SSLCommerz hosted checkout (mock locally); on return shows amount/ref and bounded status polling | Pending, success, failed, expired |
| `/booking/[ref]/confirmed` | Passenger | Confirmation, reference, ticket links, email-sent status | Confirmed, email pending |
| `/account/bookings` | Passenger | Booking list with status chips | Empty, list, error |
| `/booking/[ref]` | Passenger | Journey, passengers, auto-allotted seats, payment summary | Confirmed, expired, failed |
| `/ticket/[number]` | Passenger | Printable e-ticket (reference, route, seat, times) | Confirmed |
| `/account/passengers` | Passenger | Saved profile CRUD | Empty, validation |
| `/staff/*` | Operator/Admin | Catalog, service generation, pricing, booking search, audit/settings | Permission denied, confirm dialogs |

No cancellation, refund, waitlist, or class-selection pages exist in MVP.

## 8.4 Booking flow

1. Search → service detail → "Book" (guest is redirected to login with return URL).
2. `POST /bookings` creates hold → `/checkout/[ref]`.
3. Passenger fills details; countdown shown; price fixed in BDT.
4. Create payment intent → `/pay/[ref]` redirects to SSLCommerz hosted checkout (local dev uses a mock checkout page).
5. Gateway IPN is validated server-side and confirms; browser return URLs (`success`/`fail`/`cancel`) only show UI status. The app polls booking status with a bounded timeout, then shows confirmation.
6. Confirmation email queued; ticket always visible in "My bookings".
7. Expired/failed payment → clear explanation + "Book again" (new hold).

## 8.5 Shared components

`SearchForm`, `StationTypeahead`, `DatePicker` (Asia/Dhaka display), `ServiceCard`, `StopTimeline`, `FareSummary`, `PassengerForm`, `HoldCountdown`, `StatusChip`, `TicketPaper`, `ConfirmDialog`, `EmptyState`, `ErrorState`, `Pagination`, `AdminTable`.

Components receive typed DTOs from `packages/shared`; no business rules in components.

## 8.6 Design system

Tailwind mobile-first; tokens for brand/surface/success/warning/danger/muted; base 16 px; visible focus; semantic status (icon + text, not color alone); respect `prefers-reduced-motion`.

## 8.7 Edge states

| Situation | UI |
|---|---|
| Search loading | Skeleton cards; prevent duplicate submit |
| No results | Explain likely reasons; suggest nearby dates/stations |
| Seats sold out | Show "unavailable"; suggest another service |
| Hold expiring (< 2 min) | Warning style; disable submit at 0 |
| Session expires mid-checkout | Re-auth modal; preserve booking reference and form |
| Payment success but status pending | Bounded polling, then "processing — check My bookings" |
| Email delivery failed | "Ticket available in your account; email retrying" |
| Staff forbidden | Neutral access-denied page |

## 8.8 Accessibility

Labels + `aria-describedby` errors; keyboard-operable dialogs; semantic tables; countdown not announced every tick; print stylesheet for ticket; contrast ≥ 4.5:1.

## 8.9 Performance

SSR search landing; debounced typeahead; no PII in analytics; LCP < 2.5 s, INP < 200 ms, CLS < 0.1 on search/checkout.

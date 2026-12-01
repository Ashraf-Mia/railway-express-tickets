# Frontend Design System — Railway Ticket Booking System

> **Status:** Design specification for the approved MVP. Authoritative UI source alongside [08-ui-ux-structure.md](08-ui-ux-structure.md). No application code is written by this document.
> **Scope lock:** [15-deferred-backlog.md](15-deferred-backlog.md). If a request here conflicts with approved requirements, the conflict is documented in §2 and the approved requirement wins.

## 1. Relationship to approved documents

| Concern | Source of truth |
|---|---|
| Pages, routes, components, a11y | [08-ui-ux-structure.md](08-ui-ux-structure.md) |
| Roles and permissions | [03-user-roles-permissions.md](03-user-roles-permissions.md) |
| API contract and data | [api-design.md](api-design.md) |
| Booking rules, states, holds | [04-business-logic.md](04-business-logic.md) |
| Double-booking / seat model | [database-design.md](database-design.md) |
| Scope boundary | [15-deferred-backlog.md](15-deferred-backlog.md) |

This document adds the **visual identity, component library, and page-level design** on top of those rules. It never adds backend behavior.

## 2. Conflicts with approved requirements (resolved, not assumed)

| Requested | Approved requirement | Resolution |
|---|---|---|
| Interactive **seat selection** with available/selected/booked states | Seats are **auto-allotted** (BR-07); seat preference is deferred (DFR-075); seat numbers are not exposed in search (api-design §6.2) | **Not an MVP page.** MVP shows a read-only **Seat Summary** (auto-allotted seats) in Booking Summary, Confirmation, and Ticket. Interactive map is specified only as a labelled future-version appendix (§12). |
| In-app **card/payment form** | SSLCommerz **hosted checkout** only; no card data collected (BR-08, §09) | `/pay/[ref]` is a handoff + return-status page. No card fields, no CVV, no card brand UI. |
| **Filters and sorting** on results | API search supports only `from`, `to`, `date`, `limit`, `cursor`; results sorted by departure (FR-010) | Sort is fixed. MVP filters are **client-side over the returned page** (e.g., departure window). New server-side filter/sort params are a proposed API change, not assumed. |
| **Admin dashboard charts/statistics** | No analytics endpoint is approved; only bookings, inventory, audit log, email log, health | Staff dashboard uses approved data only. Charts show aggregates derivable from listed bookings/inventory; anything needing a new endpoint is marked "requires API approval". |
| **Customer Dashboard** at a new `/account` route | Approved routes are `/account/bookings` and `/account/passengers` | Dashboard = `/account/bookings` with summary cards + tabs. A separate `/account` overview is a proposed route, not assumed. |
| **Admin Dashboard** at `/admin` | Approved staff area is `/staff/*` | Dashboard = `/staff`, role-aware (OPERATOR vs ADMIN). No `/admin` route. |
| "Seat Selection" page in the page list | See seat row above | Replaced in MVP by the checkout **passenger + seat summary** step. |
| **Popular routes** on homepage | No endpoint approved | Editorial/static content only; no fabricated API. |

> Any further conflict must be added to this table before implementation. Do not silently change backend behavior.

### 2.1 Alignment with the existing scaffold

`apps/web` already contains a Next.js 16 + React 19 + Tailwind v4 + shadcn/ui (`base-nova` style, `@base-ui/react`) starter. This design system **adapts to it** instead of replacing it:

| Scaffold reality | How this document applies |
|---|---|
| shadcn semantic CSS variables in `app/globals.css` | Brand colors are applied by **overriding** those variables (§3.2) — no parallel token layer |
| `components/ui/` primitives (`button.tsx` exists) | Extend through the shadcn CLI and `cva` variants; keep `cn()` from `lib/utils.ts` |
| `@/` alias with `components/`, `hooks/`, `lib/` | Same shape as §11 — no new top-level folders |
| `next-themes` `ThemeProvider` installed | Dark mode is **not** an approved requirement; ship one theme until the owner decides (§13) |
| Fonts currently `Geist` / `Geist_Mono` via `next/font` | The display/UI pairing in §3.3 is a **proposed change**; `--font-heading` already exists in `globals.css` |
| Next.js 16 breaking changes | Follow `apps/web/AGENTS.md` and read `node_modules/next/dist/docs/` before writing route code |

## 3. Visual identity

### 3.1 Direction

Premium SaaS × modern travel platform × minimal editorial. Calm off-white canvas, deep navy structure, royal-blue interaction, vibrant orange used sparingly for action and emphasis. Confident typography, generous whitespace, restrained motion. Avoid generic templates, heavy gradients, and glassmorphism.

### 3.2 Color tokens

Palette values are declared once in `app/globals.css`; components consume **only** the semantic variables in the mapping below.

| Palette token | Hex | Use |
|---|---|---|
| `--navy-900` | `#0A1F44` | Headings, dark surfaces, footer |
| `--royal-600` | `#1E4ED8` | Primary interactive (links, focus, selected) |
| `--royal-700` | `#1B44BC` | Primary hover/pressed |
| `--orange-500` | `#F97316` | Accent CTA, highlights, active step |
| `--orange-600` | `#EA580C` | Accent hover/pressed |
| `--canvas` | `#FAFAF8` | Page background (off-white) |
| `--surface` | `#FFFFFF` | Cards, panels |
| `--surface-muted` | `#F1F3F6` | Subtle sections, skeletons |
| `--border` | `#E2E8F0` | Dividers, input borders |
| `--ink` | `#0F172A` | Primary text |
| `--ink-muted` | `#475569` | Secondary text |
| `--ink-subtle` | `#94A3B8` | Hints, disabled |
| `--success` | `#15803D` | Confirmed, paid |
| `--warning` | `#B45309` | Hold expiring, pending |
| `--danger` | `#B91C1C` | Failed, error |
| `--info` | `#1D4ED8` | Neutral information |

Usage rules: orange is an **accent**, never a large background. Royal blue carries primary actions and focus. Status always uses icon **and** text, never color alone. Body text and UI text meet ≥ 4.5:1 contrast.

**Implementation mapping (Tailwind v4 + shadcn).** Never hard-code hex in components. Set the brand once in `app/globals.css` by overriding the semantic variables in `:root` (hex or `oklch()` are both valid CSS):

| Semantic variable | Brand token | Meaning |
|---|---|---|
| `--primary` | `--royal-600` | Primary action, active nav, focus |
| `--primary-foreground` | `#FFFFFF` | Text on primary |
| `--accent` | `--orange-500` tint | Hover/accent surfaces; accent **buttons** use an explicit `accent` variant |
| `--accent-foreground` | `--navy-900` | Text on accent |
| `--background` | `--canvas` | Page canvas |
| `--foreground` | `--ink` | Primary text |
| `--muted` / `--muted-foreground` | `--surface-muted` / `--ink-muted` | Subtle surfaces, secondary text |
| `--card` / `--popover` | `--surface` | Raised panels |
| `--border` / `--input` | `--border` | Dividers and form borders |
| `--ring` | `--royal-600` | Focus ring |
| `--destructive` | `--danger` | Destructive/error |
| `--sidebar`, `--sidebar-primary` | `--navy-900`, `--orange-500` | Staff dashboard shell |

`success`, `warning`, and `info` are not part of the shadcn token set; expose them as theme colors (`--color-success`, …) in the same file instead of inventing per-component utility classes. Keep `--radius` at its scaffold value (10 px effective for cards).

### 3.3 Typography

| Role | Family | Notes |
|---|---|---|
| Display / editorial headings | **Fraunces** (variable serif) | Hero, section titles, ticket masthead; weights 500–600 |
| UI / body | **Inter** (variable sans) | Body, labels, tables, forms; weights 400–600 |
| Numerals | Inter with `tabular-nums` | Times, fares, seat numbers, references |

Scale (rem): 0.75, 0.875, 1, 1.125, 1.25, 1.5, 1.875, 2.25, 3, 3.75. Line heights 1.1 (display) / 1.5 (body). Hero uses fluid `clamp(2.25rem, 5vw, 3.75rem)`. Maximum body measure ~68 characters. Load via `next/font` (no runtime request from the client).

**Current state:** the scaffold loads `Geist` / `Geist_Mono` and maps `--font-heading` to `--font-sans`. Adopting Inter (UI) + Fraunces (display) is a two-line `next/font` change plus `--font-heading` wiring — proposed, not yet approved (§13).

### 3.4 Spacing, radii, elevation, motion

| Token | Value |
|---|---|
| Spacing scale | 4, 8, 12, 16, 24, 32, 48, 64, 96 px |
| Container | max-width 1200 px (marketing 1280 px), gutter 16 px mobile / 24 px desktop |
| Grid | 4 columns mobile, 8 tablet, 12 desktop |
| Radius | `sm 6px`, `md 10px`, `lg 16px`, `xl 24px`, `pill 999px` |
| Elevation | `sm 0 1px 2px rgba(15,23,42,.06)`, `md 0 8px 24px rgba(15,23,42,.08)` — no heavy shadows |
| Motion | 150–220 ms, ease-out; hover lift ≤ 2 px; respect `prefers-reduced-motion` |

Avoid: full-page gradients, glassmorphism, neon glows, decorative blobs, animation that blocks reading.

## 4. Layout and responsive rules

- Mobile-first at 360 px; single column; primary action reachable in the thumb zone.
- Desktop uses a 12-column grid with an 8-column content well and a 4-column summary/side rail on search, checkout, and ticket pages.
- Sticky summary panels on desktop checkout; bottom sheet or inline collapsible on mobile.
- Result cards align times/fare/availability on a consistent baseline so trains are easy to compare.
- Header: logo, primary nav, account menu; collapses to a sheet under `md`. Footer: product, docs, legal.
- Print styles for the ticket page only.

## 5. Information architecture

```mermaid
flowchart TB
    H["Home / (search)"] --> R["/search results"]
    R --> D["/services/[id] detail"]
    D --> CO["/checkout/[ref] (passengers + summary)"]
    CO --> PAY["/pay/[ref] hosted handoff"]
    PAY --> CF["/booking/[ref]/confirmed"]
    H --> LOGIN["/login · /register · /forgot-password · /verify-email"]
    LOGIN --> ACC["/account/bookings"]
    ACC --> BD["/booking/[ref]"]
    BD --> TK["/ticket/[number]"]
    ACC --> PR["/account/passengers"]
    STAFF["/staff (role-aware)"] --> CAT["Stations · trains · services"]
    STAFF --> SB["Bookings"]
    STAFF --> ADM["Audit · settings · email logs (ADMIN)"]
```

## 6. Component library

Components receive **typed DTOs** from the shared package and contain no business rules ([08 §8.5](08-ui-ux-structure.md)). File = PascalCase, one primary component per file.

### 6.1 Primitives (`components/ui/`)

| Component | Responsibility |
|---|---|
| `Button` | Keep the scaffold variants (`default` = royal primary, `outline`, `secondary`, `ghost`, `destructive`, `link`) and add one `accent` (orange) CTA variant; use existing sizes; loading + disabled states |
| `Input`, `Select`, `DateField` | Label, hint, error, `aria-describedby`; consistent height |
| `Card`, `Panel` | Surface + border + radius; optional header/footer |
| `Badge`, `StatusChip` | Semantic status with icon + text |
| `Skeleton` | Shape-matched loading placeholders |
| `Spinner`, `ProgressSteps` | Loading and multi-step progress |
| `Toast`, `InlineAlert` | Success / error / info feedback; dismissible, announced |
| `Modal`, `ConfirmDialog` | Keyboard-operable, focus-trapped, labelled |
| `Tabs`, `Pagination`, `Table` | Accessible navigation and data display |

### 6.2 Layout (`components/layout/`)

`SiteHeader`, `SiteFooter`, `Container`, `Section`, `PageHeader`, `AppShell` (customer), `DashboardShell` (staff), `SidebarNav`, `MobileNav`.

### 6.3 Domain components (`components/domain/`)

| Component | Used on | Responsibility |
|---|---|---|
| `SearchForm` | Home, results | Origin, destination, date, swap; client validation; preserves return URL |
| `StationTypeahead` | Search | Debounced station lookup (approved endpoint), keyboard navigable |
| `ServiceCard` | Results | Departure/arrival, duration, fare, availability, "+1 day"; compare-friendly layout |
| `FilterBar` | Results | Client-side filters only; disabled/absent server sort |
| `StopTimeline` | Detail | Ordered stops, arrival/departure, day offsets, journey highlight |
| `FareBreakdown` | Checkout, confirmation | Fare × passengers, total in BDT, no hidden fees |
| `PassengerForm` | Checkout | 1–10 passengers (max per booking), name/age/gender validation, saved-profile pick |
| `HoldCountdown` | Checkout | 10-minute countdown; warning < 2 min; disables submit at 0 |
| `SeatSummary` | Checkout, confirmation, ticket | **Read-only** auto-allotted seat numbers per passenger |
| `PaymentHandoff` | Payment | Explains redirect to SSLCommerz; no card fields |
| `PaymentStatus` | Payment return | Pending/success/failed/expired with bounded polling |
| `BookingCard` | Account, staff | Reference, route, date, status, total |
| `TicketPaper` | Ticket | Printable e-ticket with print stylesheet |
| `ProfileCard` | Saved passengers | Edit/delete with confirmation |
| `EmptyState`, `ErrorState`, `AccessDenied` | All | Honest, actionable states |

### 6.4 Dashboard components (`components/dashboard/`)

`StatCard`, `DataTable` (sortable client-side over loaded data), `FilterToolbar`, `RoleBadge`, `AuditTable`, `InventoryTable`, `EmailLogTable`. Charts (`BarChart`, `Sparkline`) are allowed **only** from approved data; no fabricated analytics endpoint.

## 7. Page-by-page specifications (MVP)

Requested page → where it lives in the approved MVP:

| Requested | MVP location |
|---|---|
| Homepage | §7.1 `/` |
| Train search results | §7.2 `/search` |
| Train details | §7.3 `/services/[id]` |
| Seat selection | **Not MVP** — read-only `SeatSummary` in §7.4/§7.6/§7.8; map sketch in §12 |
| Passenger information | §7.4, step 2 |
| Booking summary | §7.4, review step + persistent summary panel |
| Payment | §7.5 `/pay/[ref]` |
| Booking confirmation | §7.6 |
| Login / registration | §7.9 |
| Customer dashboard | §7.10 `/account/bookings` |
| Admin dashboard | §7.11 `/staff` (role-aware) |

All pages: skip link, semantic landmarks, visible focus, loading skeleton, empty/error states, and reduced-motion support.

### 7.1 Homepage — `/`

- **Goal:** instantly communicate the product and start a search.
- **Hero:** editorial headline (Fraunces), short subline, floating `SearchForm` card on off-white canvas, trust strip (secure payment, e-ticket).
- **Below:** popular routes as **editorial static cards** (no API), "How it works" 3 steps, selected services preview if data is available.
- **States:** idle, validating; no fake live data.
- **Mobile:** search card stacks vertically; sticky "Search" CTA.

### 7.2 Search results — `/search`

- **Layout:** desktop = sticky left filter rail + result list + optional summary; mobile = filter sheet.
- **Card content:** departure → arrival (tabulated), duration, fare in BDT, availability ("12 seats left" / "Sold out"), day-offset marker, "View" / "Book".
- **Compare affordance:** aligned columns; hover lift; selected card ring in royal blue.
- **Filters:** departure window and availability from the loaded page (client-side). Sorted by departure (FR-010). **No invented sort params.**
- **States:** skeleton cards, empty (suggest nearby dates/stations), error with retry, pagination (`cursor`).

### 7.3 Service detail — `/services/[id]`

- **Layout:** journey summary, `StopTimeline` with "+1 day" markers, fare, available seats, sticky booking panel.
- **Action:** "Book" → if guest, redirect to `/login?next=…` preserving selection.
- **States:** loading, unavailable/archived (404-style), sold out.
- **No seat map** (auto-allotment).

### 7.4 Checkout: passenger information + booking summary — `/checkout/[ref]`

- **Steps:** `ProgressSteps` — Review → Passengers → Payment.
- **Passenger information:** `PassengerForm` for 1–10 passengers; inline validation; optional saved profiles; accessible errors.
- **Booking summary:** journey, times, `FareBreakdown`, `SeatSummary` (read-only, auto-allotted), `HoldCountdown`.
- **States:** editing, expiring (< 2 min warning), expired (clear message + "Book again"), session-expired re-auth modal that preserves the reference and form.
- **Mobile:** summary collapses to a sticky bottom bar with total + "Continue".

### 7.5 Payment — `/pay/[ref]`

- **Content:** amount, reference, `PaymentHandoff` explaining redirect to SSLCommerz; mock checkout locally.
- **No card fields.** No in-app CVV/brand UI.
- **Return states:** `PaymentStatus` — pending (bounded polling), success, failed, expired; never confirm from the redirect alone.
- **States:** loading/handoff, pending, success, failed with "Try again", expired with "Book again".

### 7.6 Booking confirmation — `/booking/[ref]/confirmed`

- Confirmation hero (success token, not confetti-heavy), reference, journey, passengers, auto-allotted seats, total, ticket links, email status ("sent" / "retrying — ticket available in your account").
- **States:** confirmed, email pending.

### 7.7 Booking detail — `/booking/[ref]`

- Journey, passengers, **auto-allotted seats**, payment summary, status chip.
- **States:** confirmed, expired, payment failed (with next action). No cancellation action (D-07).

### 7.8 Ticket — `/ticket/[number]`

- Printable e-ticket: reference, route, seat, times in `Asia/Dhaka`, passenger, fare, QR placeholder only if approved later.
- Print stylesheet; on-screen card matches print output.

### 7.9 Login / registration — `/login`, `/register`, `/forgot-password`, `/verify-email`

- Editorial split layout (brand panel + form) on desktop; single column mobile.
- Better Auth forms; generic errors (no account enumeration); email verification optional and never blocks booking (D-19).
- `next` return URL preserved after login.

### 7.10 Customer dashboard — `/account/bookings` (+ `/account/passengers`)

- **Summary cards:** upcoming trips, total bookings, next departure (derived from the user's loaded bookings).
- **Tabs:** Bookings, Saved passengers.
- **Booking list:** `BookingCard` with status chips; empty state with search CTA.
- **No `/account` route assumed**; document as a proposed addition if desired.

### 7.11 Staff / Admin dashboard — `/staff/*`

- **Shell:** `DashboardShell` with collapsible `SidebarNav`; role-aware items.
- **OPERATOR:** stations, trains, services, pricing, inventory, bookings. **ADMIN:** adds users/roles, settings, audit logs, email logs (per §03).
- **Home:** `StatCard` row + recent bookings table; charts only from approved data.
- **Tables:** `DataTable`, `FilterToolbar`, reason field on mutations, confirm dialogs.
- **States:** permission denied (neutral), loading, empty, error.
- Mobile: sidebar becomes a drawer; tables scroll horizontally or condense.

### 7.12 System pages

`404`, `500`, access denied, maintenance — consistent illustration-free editorial layout with a clear recovery action.

## 8. Portfolio-critical experiences

### A. Train search

Search card as the hero focal point; station typeahead with keyboard support; swap button; date field showing `Asia/Dhaka`. Results as scannable rows/cards with a strong time-to-time hierarchy, tabular numerals, availability as a quiet badge, fare in the right column, and one primary action. Filters never claim capabilities the API lacks.

### B. Seat experience (MVP-safe)

Because seats are auto-allotted (BR-07), the MVP experience is a **SeatSummary**: a clear per-passenger list of assigned seats and coach, presented as a polished boarding-pass style panel. No clickable map, no seat states, no seat-level availability API. This keeps the portfolio story honest: reliability and clarity over a feature the backend does not support.

### C. Checkout and payment

Three-step progress with a persistent fare summary; validation on blur and submit; countdown that becomes a warning under 2 minutes; payment handoff with explicit "you will be redirected" copy; return screen with bounded polling and honest pending state; failure/expiry paths that always offer a next action.

### D. Dashboards

Calm navy sidebar, off-white content, royal-blue active state, orange only for urgent actions. Dense but readable tables, tabular numerals, status chips, and a consistent empty/error treatment. Charts are minimal and only where approved data exists.

## 9. Interaction, motion, and feedback

- Hover: 1–2 px lift or border emphasis, 150 ms.
- Focus: 2 px royal ring with offset; never removed.
- Press: subtle scale (0.98) on buttons.
- Skeletons: shape-matched, shimmer disabled under reduced motion.
- Countdown: pulse only in the final 2 minutes; never announced every second.
- Toasts: top-right desktop, bottom mobile; `aria-live="polite"`; auto-dismiss with manual close.
- Success feedback: inline confirmation + status chip; avoid blocking confetti.

## 10. Accessibility and quality bars

- WCAG 2.1 AA on search → checkout → ticket.
- Labels tied to inputs; errors via `aria-describedby`; `aria-invalid` on failure.
- Keyboard: all interactive elements reachable; dialogs trap focus and restore it.
- Semantic tables with headers; status uses icon + text.
- Contrast ≥ 4.5:1 for text, ≥ 3:1 for UI boundaries.
- `prefers-reduced-motion` disables non-essential animation.
- Performance targets: LCP < 2.5 s, INP < 200 ms, CLS < 0.1 on search/checkout (08 §8.9).

## 11. Frontend organization and coding standards

```text
apps/web/
├── app/                 # App Router routes, layouts, loading/error/not-found; globals.css tokens
├── components/
│   ├── ui/              # shadcn/brand primitives (Button exists; add via CLI)
│   ├── layout/          # Shells, header, footer, nav
│   ├── domain/          # Booking/travel components
│   ├── dashboard/       # Staff/customer dashboard widgets
│   └── theme-provider.tsx
├── hooks/               # Client hooks: countdown, bounded polling, media query
├── lib/
│   ├── utils.ts         # cn() helper (existing)
│   ├── api/             # Typed fetch client and DTO usage
│   ├── format/          # Money (paisa → BDT), date/time (Asia/Dhaka)
│   └── auth/            # Session helpers
└── public/              # Static assets
```

Rules:
- Add primitives with the shadcn CLI against the existing `components.json` (`base-nova`, `@base-ui/react`, lucide icons). Do not hand-roll a parallel primitive.
- Strict TypeScript; no `any` in props or DTOs. Types come from the shared package — never duplicated.
- Server Components by default; `"use client"` only for interactivity (typeahead, countdown, filters, modals).
- Tailwind utilities + the tokens above; no raw hex in components.
- PascalCase components, `useX` hooks, kebab-case route folders, `*.test.ts(x)` beside units.
- Formatting: `Intl.NumberFormat` for BDT from paisa; `Intl.DateTimeFormat` with `Asia/Dhaka`; show "+1 day" from `dayOffset`.
- No business rules in components; no client-side price calculation; no direct gateway calls.
- API access only through the approved contract; polling is bounded; never trust a redirect as payment proof.
- Empty, loading, error, and success states are required for every data view.
- No new dependency without approval; no offer of unapproved features.

## 12. Future-version appendix — interactive seat selection (NOT MVP)

Captured only so the portfolio direction is documented. Requires **DFR-075** approval, a seat-map API, and a seat-level reservation contract that does not exist in MVP.

- Layout: coach/seat grid, legend (available, selected, booked, unavailable), live fare summary.
- States: available (surface + border), selected (royal fill), booked (muted, lock icon), unavailable (hatched/muted).
- Accessibility: grid as a labelled table with arrow-key navigation; selection announced.
- Guardrails: server remains the source of truth for hold/confirmation; no client-side inventory.

Do not build this until the deferred feature is approved.

## 13. Open questions for the owner

1. Approve or reject a `/account` overview route (vs. using `/account/bookings`).
2. Approve or reject server-side search filters/sort (currently out of contract).
3. Approve a limited metrics endpoint if dashboard charts are required.
4. Confirm the font pairing: keep scaffold `Geist`, or switch to Inter + Fraunces for display.
5. Confirm whether dark mode ships in MVP (`next-themes` is installed but no requirement exists).
6. Confirm whether "Seat Selection" should be promoted from DFR-075 into scope (would change backend requirements).

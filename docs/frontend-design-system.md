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
| Figma booking bar: **Passengers** + **Class** + "up to 4 passengers" | Max 10 passengers per booking (D-18); travel classes/quotas are deferred (DFR-073) | Omit both fields; keep the D-18 helper "up to 10 passengers per booking". |
| Figma "**Find my booking**" tab | No booking-lookup route or endpoint is approved | Omit the tab; keep "Book a seat" as the only tab. |
| Figma **newsletter signup** in the footer | No approved newsletter requirement, endpoint, or consent copy | Replace with a direct "Search trains" action. |
| Figma nav links **Popular routes / How it works / Help** | No approved routes exist for them | Nav and footer link only to real routes (`/search`, `/account/bookings`, `/about`, `/login`, `/register`). |
| Figma **Bangla station names** (Noto Sans Bengali) | Owner instruction: no new fonts and no Bengali copy | Station fields use placeholders and Latin names only. |

> Any further conflict must be added to this table before implementation. Do not silently change backend behavior.

### 2.1 Alignment with the existing scaffold

`apps/web` already contains a Next.js 16 + React 19 + Tailwind v4 + shadcn/ui (`base-nova` style, `@base-ui/react`) starter. This design system **adapts to it** instead of replacing it:

| Scaffold reality | How this document applies |
|---|---|
| shadcn semantic CSS variables in `app/globals.css` | Brand colors **override** those variables and are also exposed as `--brand-*` theme aliases (§3.2) — still one token layer |
| `components/ui/` primitives (`button.tsx` exists) | Extend through the shadcn CLI and `cva` variants; keep `cn()` from `lib/utils.ts` |
| `@/` alias with `components/`, `hooks/`, `lib/` | Same shape as §11 — no new top-level folders |
| `next-themes` `ThemeProvider` installed | Dark mode is **not** an approved requirement; ship one theme until the owner decides (§13) |
| Fonts are **Inter** (UI) and **Manrope** (display) via `next/font` | Mapped to `--font-sans` / `--font-heading` in `app/globals.css` (§3.3); `Geist` is not used even though the Figma file specifies it |
| Next.js 16 breaking changes | Follow `apps/web/AGENTS.md` and read `node_modules/next/dist/docs/` before writing route code |

### 2.2 Visual source of truth (owner decision)

The owner supplied `design/Railbondhu Website.fig` and directed that **every visual decision comes from that file** — palette, layout, spacing, typography hierarchy, components, imagery, and effects — with two explicit exceptions:

- **Brand name stays RailwayExpress.** The file says "RailBondhu"; that name is not adopted.
- **Fonts stay Manrope + Inter.** The file uses Geist and Noto Sans Bengali; neither is added and no Bengali copy is introduced.

Out-of-scope Figma elements are **dropped rather than faked** (see the conflict rows in §2): the class and passenger-count fields, the "Find my booking" tab, the seat map, the newsletter form, and the refund/FAQ/privacy/terms pages that have no approved route.

## 3. Visual identity

### 3.1 Direction

Trustworthy, calm, editorial travel. The Figma system pairs a deep railway green with warm gold and cream accents on white and soft-grey surfaces. Structure is generous and rectilinear: thin `#E5E7EB` rules, 10–14 px card radii, pill controls, and photography used full-bleed behind centred copy. The previous navy/blue/orange direction is retired.

The homepage hero now follows the file exactly: on desktop a full-bleed carriage-window photograph under a 30% black scrim, a centred 680 px copy column, and a white 1200 × 160 booking bar; on mobile a white field with a green status pill, a 40/44 headline, and a perforated ticket-stub search card. The photograph (`public/hero-railway.jpg`, 2000 × 1333) is decorative and framed by the scrim, not the message.

### 3.2 Color tokens

Palette values are declared once in `app/globals.css`; components consume **only** the theme colours below.

| Palette token | Hex | Use |
|---|---|---|
| `--brand` | `#0B5A39` | Primary brand surface, buttons, logo tile, active nav |
| `--brand-hover` | `#0A4A30` | Primary button hover/pressed |
| `--brand-deep` | `#083A26` | Dark statements, sidebar, footer-adjacent depth |
| `--brand-600` | `#0F6B43` | Rings, rail dots, focus and highlights |
| `--brand-300` | `#73B593` | Connector lines, subtle accents on photo |
| `--brand-tint` | `#EEF6F1` | Selected nav, tag backgrounds |
| `--brand-tint-strong` | `#D4EADD` | Hero status pill, emphasis tint |
| `--brand-gold` | `#D9A441` | Selected date border, accent marks |
| `--brand-gold-soft` | `#E5C27A` | Perforation tear line |
| `--brand-gold-deep` / `--brand-gold-ink` | `#9E6C18` / `#7F550E` | Gold text on light surfaces |
| `--brand-cream` | `#FBF5E8` | Selected date chip, warm fills |
| `--ink` | `#111111` | Primary text and headings |
| `--ink-muted` | `#374151` | Strong secondary text |
| `--line` | `#E5E7EB` | Dividers, card and nav borders |
| `--line-strong` | `#D1D5DB` | Input borders, outlined buttons, notches |
| `--surface-subtle` | `#F7F8FA` | Legal bar, quiet sections |
| `--surface-muted` | `#F2F3F5` | Chips, inactive surfaces |
| `--success` | `#157F4A` | Confirmed, paid |
| `--warning` | `#A15C07` | Hold expiring, needs attention |
| `--error` / `--destructive` | `#B42318` | Failed, invalid |
| `--info` | `#1F5F8B` | Neutral informational state |

Usage rules: green carries structure and primary actions; gold is an **accent only** (never a large background or long-form text colour); cream is a quiet warm fill. Status always pairs icon **and** text. Body text must meet ≥ 4.5:1 on its surface — `#6B7280` on white is the floor.

**Implementation mapping (Tailwind v4 + shadcn).** Never hard-code a brand hex in a component. `:root` sets both the brand scale and the shadcn semantic variables:

| Semantic variable | Brand token | Meaning |
|---|---|---|
| `--primary` | `--brand` | Primary action, focus, active |
| `--primary-foreground` | `#FFFFFF` | Text on primary |
| `--accent` | `--brand-gold` | Accent surfaces and marks |
| `--accent-foreground` | `--ink` | Text on gold |
| `--accent-hover` | `#C4932F` | Gold hover/pressed |
| `--background` / `--card` / `--popover` | `#FFFFFF` | Page canvas and raised panels |
| `--foreground` / `--card-foreground` | `--ink` | Primary text |
| `--muted` / `--muted-foreground` | `#F7F8FA` / `#6B7280` | Subtle surfaces, secondary text |
| `--border` / `--input` | `--line` / `--line-strong` | Dividers and form borders |
| `--ring` | `--brand-600` | Focus ring |
| `--destructive` | `--error` | Destructive/error |
| `--sidebar`, `--sidebar-primary` | `--brand-deep`, `--brand-gold` | Staff dashboard shell |

`success`, `warning`, `error`, and `info` are exposed as theme colours (`--color-success`, etc.). `--radius` is **0.75 rem (12 px)** (§3.4).

### 3.3 Typography

| Role | Family | Notes |
|---|---|---|
| Display / headings | **Manrope** (variable sans) | Hero, section titles, ticket masthead, mobile station names; weights 500–700, tracking `-0.02em` |
| UI / body | **Inter** (variable sans) | Body, labels, tables, forms; weights 400–600 |
| Numerals | Inter with `tabular-nums` | Times, fares, seat numbers, references |

The Figma face is Geist; **Manrope stands in for display and Inter for UI** by owner instruction. Adopt the file's **scale**, not its font files:

| Figma style | Size / line | Use |
|---|---|---|
| Display XL | 60 / 64 | Desktop hero headline |
| Display M | 40 / 44 | Mobile hero headline |
| Display S | 28 / 32 | Mobile station names, section leads |
| H3 / H4 | 20 / 28 · 17 / 24 | Card and footer headings |
| Body L / M / S | 18 / 28 · 16 / 24 · 14 / 20 | Lead, body, small text |
| Label | 15 / 20 · 13 / 16 | Nav links, field labels, chips |
| Eyebrow | 12 / 16, +6% tracking | Uppercase section labels |

Load via `next/font` (no client request). Maximum body measure ~68 characters.

**Current state:** implemented. `app/layout.tsx` loads `Inter` and `Manrope` as CSS variables; `globals.css` maps `--font-sans: var(--font-inter)` / `--font-heading: var(--font-manrope)`. No other font is loaded.

### 3.4 Spacing, radii, elevation, motion

| Token | Value |
|---|---|
| Spacing scale | 4, 8, 12, 16, 20, 24, 32, 40, 48, 64, 96 px |
| Container | `max-w-[75rem]` (1200 px), gutter 16 px mobile / 24 px tablet / 40 px desktop / 0 at ≥ 1280 |
| Radii | `--radius` 12 px → `sm 6`, `md 8`, `lg 10`, `xl 14`, `2xl 18`; controls use 8–10, cards 12–14, pills 999 |
| Elevation | Nav shadow `0 10px 30px -24px rgba(17,17,17,.45)` on scroll; booking bar `0 30px 60px -40px rgba(17,17,17,.35)`; no stacked or neon shadows |
| Motion | UI 150–200 ms ease-out; hero entrance 650 ms fade-up with 50–60 ms stagger; image scale-in 1.6 s; hover lift ≤ 2 px |

Radii stay within 6–18 px. The perforated ticket uses a 1.5 px gold dashed tear line and 20 px notch circles straddling the card edges; those notches are part of the ticket metaphor, not a general card pattern.

Entrance primitives live in `components/motion/Reveal.tsx` (`motion/react`) and return the final state immediately under `prefers-reduced-motion`. Hero order: pill/trust → headline → subcopy → search card.

Avoid: full-page gradients, glassmorphism, neon glows, decorative blobs, animation that blocks reading.

## 4. Layout and responsive rules

- Mobile-first at 320 px; single column; primary action reachable in the thumb zone.
- The content column is 1200 px with the gutters in §3.4; hero copy is capped at 680 px.
- Breakpoints: mobile 320–767, tablet 768–1023, desktop 1024+ (Tailwind `sm 640 / md 768 / lg 1024 / xl 1280`).
- Hero switches composition at `lg`: below it the white mobile field with the perforated ticket; above it the photo backdrop with the white booking bar.
- Desktop uses a 12-column grid with an 8-column content well and a 4-column summary/side rail on search, checkout, and ticket pages.
- Sticky summary panels on desktop checkout; bottom sheet or inline collapsible on mobile.
- Result cards align times/fare/availability on a consistent baseline so trains are easy to compare.
- Header: 69 px mobile / 79 px desktop, sticky, white with a blur after scroll; logo left, three real nav links, Log in + Sign up right, and a keyboard-safe sheet under `lg`. Footer: brand + search CTA, four link columns, payment row, tinted legal bar.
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
| `Button` | Keep the scaffold variants (`default` = brand green, `outline`, `secondary`, `ghost`, `destructive`, `link`) and the `accent` (gold) variant; use existing sizes; loading + disabled states |
| `Input`, `Select`, `DateField` | Label, hint, error, `aria-describedby`; consistent height |
| `Card`, `Panel` | Surface + border + radius; optional header/footer |
| `Badge`, `StatusChip` | Semantic status with icon + text |
| `Skeleton` | Shape-matched loading placeholders |
| `Spinner`, `ProgressSteps` | Loading and multi-step progress |
| `Toast`, `InlineAlert` | Success / error / info feedback; dismissible, announced |
| `Modal`, `ConfirmDialog` | Keyboard-operable, focus-trapped, labelled |
| `Tabs`, `Pagination`, `Table` | Accessible navigation and data display |

### 6.2 Layout (`components/layout/`)

`SiteHeader`, `SiteFooter`, `Container`, `BrandLogo`, `Section`, `PageHeader`, `AppShell` (customer), `DashboardShell` (staff), `SidebarNav`, `MobileNav`.

### 6.3 Domain components (`components/domain/`)

| Component | Used on | Responsibility |
|---|---|---|
| `SearchForm` | Home, results | Origin, destination, date, swap; two responsive presentations (desktop booking bar / mobile perforated ticket) over one state and validation; submits to `/search` |
| `PaymentMarks` | Hero, footer | bKash/Nagad/Rocket PNGs plus neutral Visa/Mastercard/Amex/net-banking marks in 34 × 24 white tiles; presentation only |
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

### 6.5 Auth components (`components/auth/`)

| Component | Responsibility |
|---|---|
| `AuthProvider` | One Better Auth session source for the header, forms and route guards; no requests when `NEXT_PUBLIC_API_URL` is empty |
| `AuthShell` | Editorial split layout for `/login` and `/register` |
| `AuthField`, `PasswordField`, `PasswordChecklist` | Labelled fields with `aria-describedby` errors, eye toggle and live password rules |
| `SignInForm`, `SignUpForm` | Local validation, Better Auth actions, duplicate/invalid-credential feedback, role-aware redirect |
| `RequireAuth`, `AccessDenied` | Navigation guards and neutral permission-denied state; server authorization is still mandatory |
| `UserAvatar` | Profile image with initials fallback |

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
- **Header:** 79 px desktop / 69 px mobile, sticky; white with a soft blur + shadow after the first scroll. Logo left; "Search trains", "My bookings", "About" centred; "Log in" + outlined "Sign up" right. Below `lg` the links and auth collapse into a keyboard-safe sheet (Escape closes, focus returns to the trigger, `inert` while closed).
- **Hero, desktop (`lg`+):** full-bleed photograph under a 30% black layer plus a radial scrim; a centred 680 px column containing the two-check trust row, "Pay with" + five payment marks, the 60/64 headline "Book your Bangladesh train seat in minutes.", and the 18/28 subline. A 1200 × 160 white booking bar (radius 14) sits below: green-underline "Book a seat" tab, "One-way · up to 10 passengers per booking", then From / swap / To / divider / Journey date / green "Search trains" button.
- **Hero, mobile/tablet (`<lg`):** white field with a green pill ("Instant PNR · Secure SSLCommerz payment"), the same headline at 40/44, the 16/24 subline, then the perforated ticket-stub search card: "One-way" tag, From/To rows on a green rail with a 44 px swap pill on the tear line, a gold dashed perforation with 20 px notches, a Journey-date strip (four day chips + calendar), the green "Search trains" button, and the hold/SSLCommerz notes. "Pay with" marks and the two checks follow underneath.
- **Single state:** both presentations share one `useState` + validation pass; there are no duplicate `id`s or duplicate `h1`s, and only the visible invalid control receives focus on submit.
- **Footer:** brand + short description and a "Search trains" CTA, then four columns (Travel / Popular routes / Account / Company), then the seven payment marks with "Processed by SSLCommerz · No overbooking, ever", then a `#F7F8FA` legal bar.
- **Below (not built yet):** promise band, popular routes, station board, payment explainer, FAQ, closing CTA. The Figma newsletter form is dropped (§2.2).
- **States:** idle, validating; no fake live data and no prefill.
- **Implemented so far:** header + hero + footer only. All links point at approved-but-unbuilt routes with `prefetch={false}`.

### 7.2 Search results — `/search`

- **Layout:** desktop = sticky left filter rail + result list + optional summary; mobile = filter sheet.
- **Card content:** departure → arrival (tabulated), duration, fare in BDT, availability ("12 seats left" / "Sold out"), day-offset marker, "View" / "Book".
- **Compare affordance:** aligned columns; hover lift; selected card ring in brand blue.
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

- Editorial split layout (deep-green brand panel + white form card) on desktop; single column on mobile. `AuthShell` owns the layout, `AuthProvider` owns session state.
- **Register:** full name, email, password and confirm password. Every new account is created as `customer`; the client never sends a role. Password needs ≥ 8 characters with uppercase, lowercase and a number; a live checklist and eye toggles make the rules visible.
- **Login:** email and password with an eye toggle. Successful sign-in goes to `/account/bookings` for customers and `/staff` for operator/admin accounts; a same-origin `next` path wins when present.
- Better Auth forms; generic credential errors (no account enumeration); a duplicate email is named explicitly with a link to login. Email verification is optional and never blocks booking (D-19).
- If `NEXT_PUBLIC_API_URL` is empty, the forms still validate locally but show an honest "not connected" notice and make no `/api/auth` requests.
- Protected placeholders (`/account/bookings`, `/staff`) are client-guarded for navigation only; the API must enforce authorization independently.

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

Calm deep-green sidebar, off-white content, brand-green active state, gold only for accent and emphasis. Dense but readable tables, tabular numerals, status chips, and a consistent empty/error treatment. Charts are minimal and only where approved data exists.

## 9. Interaction, motion, and feedback

- Hover: 1–2 px lift or border emphasis, 150 ms.
- Focus: 2 px brand-green ring with offset; never removed.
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
│   ├── ui/              # shadcn/brand primitives (Button, Input; add via CLI)
│   ├── layout/          # Shells, header, footer, nav
│   ├── domain/          # Booking/travel components (HeroSection, HeroImage, SearchForm)
│   ├── motion/          # Reveal / Float / AnimatedUnderline wrappers around motion/react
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
- Tailwind utilities + the tokens above; never write a brand colour as raw hex in a component (one-off `rgba(17,17,17,…)` shadow values are acceptable).
- Animation goes through `components/motion/Reveal.tsx`; never import `motion/react` directly into a page, and always honour `prefers-reduced-motion`.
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
4. ~~Confirm the font pairing.~~ **Resolved (owner):** Manrope for display, Inter for UI — implemented in §3.3; `Geist`/`Fraunces` are not used.
5. Confirm whether dark mode ships in MVP (`next-themes` is installed but no requirement exists; the shipped shell is light-only).
6. Confirm whether "Seat Selection" should be promoted from DFR-075 into scope (would change backend requirements).

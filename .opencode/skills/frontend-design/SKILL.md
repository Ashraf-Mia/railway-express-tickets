---
name: Frontend Design
description: Design and build UI for the Railway Ticket Booking System — premium green/gold travel SaaS on Next.js App Router, Tailwind v4 and shadcn/ui. Use for any page, component, layout, styling, or UI review task in apps/web, and whenever a feature needs a screen, state, or interaction designed.
---

# Frontend Design Skill

Full specification: `docs/frontend-design-system.md`. This file is the short, enforceable version.

## Read before designing

1. `docs/frontend-design-system.md` — tokens, components, page specs.
2. `docs/08-ui-ux-structure.md` — routes, components, accessibility.
3. `docs/api-design.md` + `docs/04-business-logic.md` — approved data and booking rules.
4. `docs/15-deferred-backlog.md` — what must **not** be built.
5. `apps/web/AGENTS.md` — Next.js 16 differs from training data; read `node_modules/next/dist/docs/` before writing route code.

## Visual source of truth

`design/Railbondhu Website.fig` governs every **visual** decision: palette, layout, spacing, type hierarchy, components, imagery, effects. Two owner exceptions override the file:

- The app name is **RailwayExpress**, not "RailBondhu".
- Fonts stay **Manrope** (display) + **Inter** (UI). Do not add Geist, Noto Sans Bengali, or any other font.

Out-of-scope Figma elements are **dropped, not faked**: seat maps, class/passenger-count fields, "Find my booking", newsletter form, and links to refund/FAQ/privacy/terms pages.

## Hard rules — do not violate

- **Seats are auto-allotted (BR-07).** Show a read-only `SeatSummary`. No seat map, no seat states, no seat API.
- **Payment is SSLCommerz hosted checkout.** No card number, CVV, expiry, or brand UI anywhere.
- No cancellation, refund, waitlist, class/quota, SMS, PDF, or QR UI — all deferred.
- Max **10 passengers per booking** (D-18); never hard-code the Figma "4".
- Never invent endpoints, query params, sort options, stations, or metrics. Mark gaps as "requires API approval" instead.
- Never compute prices in the client; render server values. Money = integer paisa + `currency: "BDT"`.
- API access only through the approved contract; a redirect is never payment proof.
- Server Components by default; add `"use client"` only for interactivity (typeahead, countdown, filters, dialogs, polling).
- No new dependency, route, or top-level folder without approval.
- **Auth roles are lowercase** `customer` / `operator` / `admin` (D-22); display **Customer / Staff / Admin**. New sign-ups are always `customer`; never accept a role from form input.
- Use the single `AuthProvider` session for the navbar and guards. Show Login + Register when signed out; avatar/initials, role-aware Dashboard and Logout when signed in. Dashboard: customer → `/account/bookings`, staff → `/staff`.
- Protected pages are navigation guards only. Never claim the UI enforces authorization; the API must return 401/403. If auth is unconfigured, show an honest notice and send no auth requests.

## Visual identity

Calm, trustworthy, editorial travel. Deep railway green structure, warm gold **accent only**, cream highlights, white and `#F7F8FA` surfaces, 1 px `#E5E7EB` rules. Thin, rectilinear layouts with generous whitespace. Photography is full-bleed behind centred copy on the desktop hero. **Manrope** display headings, clean **Inter** UI text, restrained motion.

Avoid: generic dashboard templates, full-page gradients, glassmorphism, neon glows, decorative blobs, confetti.

## Tokens

Style through the theme variables set once in `app/globals.css` — never raw brand hex in components (one-off ink-tinted shadow `rgba(17,17,17,…)` is fine).

| Variable | Value |
|---|---|
| `--brand` / `--primary` | Green `#0B5A39` (hover `#0A4A30`, deep `#083A26`) |
| `--brand-600` / `--ring` | `#0F6B43` |
| `--brand-300` | `#73B593` |
| `--brand-tint` / `--brand-tint-strong` | `#EEF6F1` / `#D4EADD` |
| `--brand-gold` / `--brand-gold-soft` | `#D9A441` / `#E5C27A` |
| `--brand-gold-deep` / `--brand-gold-ink` | `#9E6C18` / `#7F550E` |
| `--brand-cream` | `#FBF5E8` |
| `--accent` / `--accent-foreground` | Gold `#D9A441` / Ink `#111111` |
| `--ink` / `--ink-muted` | `#111111` / `#374151` |
| `--line` / `--line-strong` | `#E5E7EB` / `#D1D5DB` |
| `--surface-subtle` / `--surface-muted` | `#F7F8FA` / `#F2F3F5` |
| `--border` / `--input` | `#E5E7EB` / `#D1D5DB` |
| `--destructive` / `--error` | `#B42318` |
| `--success` / `--warning` / `--info` | `#157F4A` / `#A15C07` / `#1F5F8B` |

Status always uses icon **and** text, never colour alone. Fonts: **Manrope** (`--font-heading`) + **Inter** (`--font-sans`). Content column `max-w-[75rem]` with 16/24/40/0 px gutters. Radius `--radius` 12 px → `sm 6`, `md 8`, `lg 10`, `xl 14`, `2xl 18`; controls 8–10, cards 12–14, pills 999. Motion 150–200 ms ease-out, hover lift ≤ 2 px, respect `prefers-reduced-motion`.

Animation primitives: `components/motion/Reveal.tsx` (`Reveal`, `Float`) wrap `motion/react`. Import those, not `motion/react` directly in pages, and always return the final state under reduced motion.

## Component conventions

- Location: `components/ui` (primitives via shadcn CLI), `components/layout` (`SiteHeader`, `SiteFooter`, `Container`, `BrandLogo`), `components/domain` (travel/booking: `HeroSection`, `HeroImage`, `SearchForm`, `PaymentMarks`), `components/dashboard`.
- PascalCase files, one primary export each; `useX` hooks in `hooks/`; routes kebab-case in `app/`.
- Use `cn()` from `lib/utils.ts`; variants with `cva`; icons from `lucide-react`.
- Components receive typed DTOs and own **no** business rules. Keep them presentational and composable.
- Reuse `Button`, `Card`, `Input`, `Badge`, `Skeleton`, `Tabs`, `Table`, `Dialog` — extend the existing primitive instead of creating a second one.
- Auth UI lives in `components/auth/` (`AuthShell`, `AuthField`, `PasswordField`, `PasswordChecklist`, `SignInForm`, `SignUpForm`, `RequireAuth`, `AccessDenied`, `UserAvatar`); keep one `AuthProvider` and no second session store.
- Header/footer link only to real routes; `prefetch={false}` while destinations are unbuilt.

## Required states for every data view

loading (shape-matched skeleton) · empty (with a useful next action) · error (message + retry) · success. Plus for checkout: expiring (< 2 min warning), expired, session-expired, payment pending/failed.

## Page quality bar

- **Home:** desktop photo hero + centred 60/64 headline + white booking bar; mobile white field + green pill + 40/44 headline + perforated ticket card. One shared search state across both presentations, one `h1`, no duplicate `id`s.
- **Search:** search card is the hero; results scannable and comparable on one baseline (departure → arrival, duration, fare, availability, `+1 day`), tabular numerals, one primary action.
- **Checkout:** three steps (Review → Passengers → Payment), visible fare breakdown, passenger validation inline, persistent summary (sticky desktop, bottom bar mobile).
- **Confirmation/Ticket:** success without confetti, reference + seats + total, honest email status, printable ticket.
- **Dashboards:** calm deep-green sidebar, off-white content, tables with status chips and reason fields on mutations; role-aware items only.

## Accessibility and responsiveness (non-negotiable)

- Mobile-first from 320 px; no horizontal scroll except intentionally scrollable tables.
- Breakpoints: mobile 320–767, tablet 768–1023, desktop 1024+.
- WCAG 2.1 AA; text contrast ≥ 4.5:1, UI boundaries ≥ 3:1.
- Labels bound to inputs, errors via `aria-describedby` + `aria-invalid`, visible focus ring, keyboard-operable dialogs with focus restore.
- Skip link and semantic landmarks on every layout; announcements via `aria-live` where state changes.
- Full-width buttons on mobile; tap targets ≥ 44 px where practical.
- Decorative photography uses empty `alt`; meaningful images get real alt text.

## Definition of done for a UI task

- [ ] Matches the Figma-derived page spec and uses only approved data/actions.
- [ ] All four states implemented (plus checkout/payment edge states).
- [ ] Keyboard + screen-reader pass; contrast checked.
- [ ] Responsive at 320, 390, 768, 1024 and 1440 px with no horizontal scroll.
- [ ] `npm run typecheck` and `npm run lint` pass in `apps/web`.
- [ ] Design doc updated first if behavior or scope changed.

---
name: Frontend Design
description: Design and build UI for the Railway Ticket Booking System — premium navy/orange travel SaaS on Next.js App Router, Tailwind v4 and shadcn/ui. Use for any page, component, layout, styling, or UI review task in apps/web, and whenever a feature needs a screen, state, or interaction designed.
---

# Frontend Design Skill

Full specification: `docs/frontend-design-system.md`. This file is the short, enforceable version.

## Read before designing

1. `docs/frontend-design-system.md` — tokens, components, page specs.
2. `docs/08-ui-ux-structure.md` — routes, components, accessibility.
3. `docs/api-design.md` + `docs/04-business-logic.md` — approved data and booking rules.
4. `docs/15-deferred-backlog.md` — what must **not** be built.
5. `apps/web/AGENTS.md` — Next.js 16 differs from training data; read `node_modules/next/dist/docs/` before writing route code.

## Hard rules — do not violate

- **Seats are auto-allotted (BR-07).** Show a read-only `SeatSummary`. No seat map, no seat states, no seat API.
- **Payment is SSLCommerz hosted checkout.** No card number, CVV, expiry, or brand UI anywhere.
- No cancellation, refund, waitlist, class/quota, SMS, PDF, or QR UI — all deferred.
- Never invent endpoints, query params, sort options, or metrics. Mark gaps as "requires API approval" instead.
- Never compute prices in the client; render server values. Money = integer paisa + `currency: "BDT"`.
- API access only through the approved contract; a redirect is never payment proof.
- Server Components by default; add `"use client"` only for interactivity (typeahead, countdown, filters, dialogs, polling).
- No new dependency, route, or top-level folder without approval.

## Visual identity

Premium SaaS × modern travel platform × minimal editorial. Off-white canvas, deep navy structure, royal-blue interaction, vibrant orange **accent only** (never a large background). Confident serif display headings, clean sans UI text, generous whitespace, restrained motion.

Avoid: generic dashboard templates, full-page gradients, glassmorphism, neon glows, decorative blobs, confetti.

## Tokens

Style through shadcn semantic variables set once in `app/globals.css` — never raw hex in components.

| Variable | Value |
|---|---|
| `--primary` / `--ring` | Royal blue `#1E4ED8` |
| `--primary-foreground` | `#FFFFFF` |
| `--accent` / accent buttons | Orange `#F97316` |
| `--accent-foreground` | Navy `#0A1F44` |
| `--background` | Canvas `#FAFAF8` |
| `--foreground` | Ink `#0F172A` |
| `--muted` / `--muted-foreground` | `#F1F3F6` / `#475569` |
| `--border` / `--input` | `#E2E8F0` |
| `--destructive` | `#B91C1C` |

Status: success `#15803D`, warning `#B45309`, info `#1D4ED8` — always icon **and** text, never color alone. Radius from the scaffold `--radius` (10 px cards). Elevation: `0 1px 2px` / `0 8px 24px`, no heavy shadows. Motion 150–220 ms ease-out, hover lift ≤ 2 px, respect `prefers-reduced-motion`.

## Component conventions

- Location: `components/ui` (primitives via shadcn CLI), `components/layout` (shells/nav), `components/domain` (travel/booking), `components/dashboard` (stat cards, tables).
- PascalCase files, one primary export each; `useX` hooks in `hooks/`; routes kebab-case in `app/`.
- Use `cn()` from `lib/utils.ts`; variants with `cva`; icons from `lucide-react`.
- Components receive typed DTOs and own **no** business rules. Keep them presentational and composable.
- Reuse `Button`, `Card`, `Input`, `Badge`, `Skeleton`, `Tabs`, `Table`, `Dialog` — extend the existing primitive instead of creating a second one.

## Required states for every data view

loading (shape-matched skeleton) · empty (with a useful next action) · error (message + retry) · success. Plus for checkout: expiring (< 2 min warning), expired, session-expired, payment pending/failed.

## Page quality bar

- **Search:** search card is the hero; results scannable and comparable on one baseline (departure → arrival, duration, fare, availability, `+1 day`), tabular numerals, one primary action.
- **Checkout:** three steps (Review → Passengers → Payment), visible fare breakdown, passenger validation inline, persistent summary (sticky desktop, bottom bar mobile).
- **Confirmation/Ticket:** success without confetti, reference + seats + total, honest email status, printable ticket.
- **Dashboards:** calm navy sidebar, off-white content, tables with status chips and reason fields on mutations; role-aware items only.

## Accessibility and responsiveness (non-negotiable)

- Mobile-first from 360 px; no horizontal scroll except intentionally scrollable tables.
- WCAG 2.1 AA; text contrast ≥ 4.5:1, UI boundaries ≥ 3:1.
- Labels bound to inputs, errors via `aria-describedby` + `aria-invalid`, visible focus ring, keyboard-operable dialogs with focus restore.
- Skip link and semantic landmarks on every layout; announcements via `aria-live` where state changes.

## Definition of done for a UI task

- [ ] Matches the page spec and uses only approved data/actions.
- [ ] All four states implemented (plus checkout/payment edge states).
- [ ] Keyboard + screen-reader pass; contrast checked.
- [ ] Responsive at 360 px, 768 px, 1280 px.
- [ ] `npm run typecheck` and `npm run lint` pass in `apps/web`.
- [ ] Design doc updated first if behavior or scope changed.

# 15 — Deferred Backlog (Out of MVP Scope)

**Owner instruction applied:** *"All the ambiguities: keep them out of scope for MVP and these edge cases will be handed in the future version."*

This document is the boundary between MVP and future work. Do not implement anything here without a new approved decision entry in [10-open-decisions.md](10-open-decisions.md).

## 15.1 What MVP still must handle

Deferral does **not** mean ignoring correctness. These remain mandatory in MVP:

- No oversell across overlapping segments (BR-02/03).
- No duplicate seat assignment (unique index, BR-07).
- Idempotent holds and payment notifications (FR-030/041).
- Validated SSLCommerz IPN before confirmation (BR-08).
- Exact-once inventory release for expiry (BR-09).
- Owner-scoped access to bookings/tickets (§03, §9).
- Ticket visibility even if email fails (BR-13).

## 15.2 Deferred product features

| ID | Item | Why deferred | Future version |
|---|---|---|---|
| DFR-070 | Cancel ticket + cancellation fee | Owner scope decision D-07 | v1.1 |
| DFR-071 | Refund request/processing/status | Owner scope decision D-07 | v1.1 |
| DFR-072 | Waitlist + auto-promotion | Adds inventory complexity | v1.2 |
| DFR-073 | Travel classes, quotas, dynamic fares | Simplified to one fare/capacity | v2.0 |
| DFR-074 | Admin service-cancellation mass refund | Depends on DFR-070/071 | v1.2 |
| DFR-075 | Passenger seat preference / seat map | MVP auto-allots seats | v1.2 |
| DFR-076 | PDF ticket, QR check-in, SMS, i18n | Not needed for demo | v2.0 |
| DFR-077 | Live train tracking / delays | External data integration | v2.0 |

## 15.3 Deferred ambiguities (decision IDs)

| ID | Ambiguity | MVP behavior (conservative) | Revisit when |
|---|---|---|---|
| D-09 | What PII to collect and how long to keep it | Name, age, gender only; audit ≥12 months, webhook events 90 days | Privacy policy is written / owner confirms ID collection |
| D-17 | What to do when a valid payment arrives after hold expiry | No confirmation; exception record + staff email, user told "team will review" | Cancellation/refund subsystem exists (DFR-071) |
| D-18 | Passenger cap per booking | Fixed default 10, no per-user lifetime limit | UI feedback or owner change |
| D-20 | SSLCommerz live credentials / environment | Sandbox default; live deploy gated on credential verification | Live store credentials supplied |
| D-21 | Handling `risk_level = 1` SSLCommerz payments | Do not confirm; exception record for manual review | Owner defines verification workflow |

> These are not "unknowns to guess about" during implementation. MVP uses the conservative behavior above and stops.

## 15.4 Deferred edge cases

| Edge case | MVP handling | Advanced handling deferred |
|---|---|---|
| E-02 paid after expiry | Exception + staff email | Automatic refund or re-confirmation |
| E-05 crash between status change and inventory release | Guarded, idempotent worker finishes; manual exception if unresolved | Full saga dashboard and auto-repair |
| E-12 email provider failure | Outbox retries, dead-letter after N attempts | Multi-provider failover |
| E-13 scheduler misses a run | Lazy expiry on booking read/payment intent | External monitoring + alerting escalation |
| E-16 invalid/failed gateway validation | Reject, no state change, security log | Fraud scoring / automated blocking |
| E-21 browser redirect without IPN | UI shows "processing"; no confirmation | Smart polling with gateway query API |
| Cancellation fee slabs | Not applicable | Time-based slabs once DFR-070 approved |
| Refund idempotency / provider retries | Not applicable | Once DFR-071 approved |
| Quota/overlapping-class inventory | Not applicable | Once DFR-073 approved |
| Chart preparation / station-level booking cutoffs | Not applicable | Operational policy decision needed |
| Ticket amendments / name correction | Not applicable | Future support workflow |

## 15.5 Future version sequencing

1. **v1.1 — Money-back workflows:** approve cancellation/refund policy → implement DFR-070/071 → resolve D-17 → refund adapter.
2. **v1.2 — Flexibility:** waitlist, service-cancellation workflow, seat preference.
3. **v2.0 — Scale & richness:** classes/quotas, notifications (SMS/PDF/QR), i18n, operational tooling.

## 15.6 Rules for the team

1. Do not add a deferred collection, endpoint, or UI page "just in case".
2. Keep current schemas simple so deferred features can be added additively (e.g., ticket status transitions can gain `CANCELLED` later; a `refunds` collection can be added without rewriting bookings).
3. Any new ambiguity discovered during implementation is logged as a new `D-*` entry and **excluded from MVP** until approved.

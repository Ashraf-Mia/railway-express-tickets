# 09 — Security (MVP)

## 9.1 Objectives

Protect passenger data and payment integrity; prevent unauthorized booking/mutation; make staff actions attributable; never trust client-side decisions.

## 9.2 Threat model

| Threat | Control |
|---|---|
| Session spoofing | Better Auth, HttpOnly/Secure/SameSite cookies, same-origin Vercel deployment |
| Fake SSLCommerz IPN | Validate every IPN against the gateway validation API with server-only credentials; match `tran_id`/amount/currency; dedupe; ignore browser redirects |
| Amount tampering | Server computes paisa amount; client values ignored; suspicious attempts logged |
| NoSQL injection | Zod validation; reject `$`/`.` keys; repository field allowlists |
| Privilege escalation | Roles assigned server-side only; DB re-read for sensitive actions; operator cannot manage roles |
| Data leakage between users | All user queries scoped by session `userId`; out-of-scope → 404 |
| Replay | Unique provider event IDs (`tran_id:val_id`), idempotency keys, unique references |
| DoS | Rate limits, body-size limits, timeouts |
| Scheduled endpoint abuse | `CRON_SECRET` bearer token + scheduler header check on internal endpoints, never exposed to browser |
| Email abuse | Resend endpoint limited to booking owner and rate-limited; no arbitrary recipient input |
| Unaudited staff actions | Append-only audit log with reason on mutations |

Cancellation/refund fraud is out of scope for MVP because those capabilities do not exist.

## 9.3 Authentication and authorization

- Better Auth handles registration, verification, login, session, reset. No custom password code.
- Same-origin API (Vercel) means first-party cookies; verify recommended cookie settings for the installed Better Auth version.
- Generic auth errors to avoid account enumeration; auth rate limits.
- Roles: `PASSENGER`, `OPERATOR`, `ADMIN` (see [03-user-roles-permissions.md](03-user-roles-permissions.md)).
- First admin via bootstrap script; no public role assignment.
- Central `can(role, action)` policy reused by middleware and UI navigation.

## 9.4 Input/output safety

- Zod schemas at every boundary; reject unknown fields where practical.
- Reject keys beginning with `$` or containing `.` in user objects.
- Limit body size (64 KB), passenger count (≤10), string lengths.
- React escapes by default; no `dangerouslySetInnerHTML` for passenger input.
- Generic server errors; correlation IDs in logs.

## 9.5 Payment security (SSLCommerz)

- SSLCommerz hosted checkout is used for real payments; the app never collects or stores card data. A mock adapter is used only in local dev and automated tests.
- Intent amounts come only from the server snapshot; `tran_id` is generated server-side and unique per attempt.
- **The IPN is the only authoritative confirmation.** Browser `success`/`fail`/`cancel` redirects are untrusted UI signals and must never change booking state.
- For every IPN: verify `verify_sign`, call the Order Validation API using `val_id`, `store_id`, and `store_passwd`; require status `VALID`/`VALIDATED`; compare `tran_id`, amount, and currency to the stored payment; require `risk_level = 0`; dedupe by provider event id; store only a sanitized payload. Endpoints and fields verified from official docs in [14-technology-decisions.md](14-technology-decisions.md).
- Amount mismatches, failed validation, or unknown `tran_id` → security log + manual exception, never a confirmed ticket.
- Store credentials (`SSLCOMMERZ_STORE_ID`, `SSLCOMMERZ_STORE_PASSWD`) in env/secret manager only; never log outgoing validation URLs (they contain the store password). Sandbox by default; live deployment requires explicit credential verification. TLS 1.2+ is required by the gateway.
- No refund endpoint exists in MVP.

## 9.6 Email security

- Resend API key in environment only (D-16); never in client bundle or logs.
- Recipient taken from verified user account, never from unchecked request input for automated mail.
- Resend endpoint scoped to booking owner and rate-limited.
- Logs record provider message ID and status, not email body contents.

## 9.7 Infrastructure

- TLS everywhere; Atlas network allowlist and least-privilege DB users; PITR enabled.
- Vercel environment variables per environment; no secrets in git.
- Security headers: CSP, `X-Content-Type-Options`, `Referrer-Policy`, `frame-ancestors`, HSTS.
- Cron endpoints authenticated; internal handlers not callable with a user session.
- Retention: audit ≥ 12 months (D-09), webhook events 30–90 days, idempotency 24 h.

## 9.8 Monitoring

Alert on failed IPN validation, amount mismatch, inventory invariant failure, stale holds, email dead-letter, repeated RBAC denials. Structured logs with request IDs and redaction.

## 9.9 OWASP mapping

| Category | Control |
|---|---|
| A01 Access control | RBAC, ownership scoping, audit |
| A02 Crypto | TLS, Better Auth, managed secrets, no card storage |
| A03 Injection | Zod validation, operator-key rejection |
| A04 Insecure design | State guards, transactions, idempotency, threat model |
| A05 Misconfiguration | Env validation, security headers, hardened defaults |
| A06 Vulnerable components | CI dependency audit, pinned versions |
| A07 Auth failures | Better Auth, rate limits, generic errors |
| A08 Integrity | Gateway-validated IPNs, unique indexes, append-only audit |
| A09 Logging | §9.8 |
| A10 SSRF | No user-controlled outbound URLs; provider endpoints allowlisted |

## 9.10 Pre-launch checklist

- [ ] No secrets/PII in repo, logs, or client bundle
- [ ] IPN validation negative tests pass (invalid `val_id`, amount mismatch, replay, browser redirect)
- [ ] RBAC matrix tested for passenger/operator/admin
- [ ] Ownership tests prove no cross-user access
- [ ] Idempotency tests for hold, IPN, email dispatch
- [ ] SSLCommerz sandbox credentials configured; live keys absent from source and preview env
- [ ] Rate limits, body limits, security headers verified
- [ ] Dependency audit clean of unaccepted high/critical findings
- [ ] Cron secret rotation documented; backup restore drill done

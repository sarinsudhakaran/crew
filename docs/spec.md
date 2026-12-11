# Crew technical spec

How Crew v1 is built. The product rules are in `prd.md`; the build backlog is in `features.md`; the UI rules are in `design-system.md`. When this spec and the PRD disagree, the PRD wins and this file is fixed.

## Scope of v1

One-day brand photo shoots in Mumbai, five roles (studio, photographer, makeup and hair, gear, assistants), agencies and freelance producers as buyers. Four kinds of user: producer (agency), supplier, brand, Crew ops. Every outside service (OTP, KYC, e-sign, escrow bank, NBFC, payouts, storage, messaging) sits behind an adapter with a working stub, so the whole product runs end to end before any vendor is signed.

## Architecture

```
apps/web     React + Vite + Tailwind, Crew UI components (src/ui)    one app, four role areas
apps/api     Node 24 + TypeScript + Fastify + Zod                     REST + JSON, cookie sessions
             apps/api also runs as the worker (npm run worker)       timers, retries, webhook processing
packages/shared  Zod schemas, types, money and tax maths, state machines (used by web and api)
Postgres 16  Drizzle ORM and migrations; pg-boss for jobs (no Redis)
Object store S3-compatible (MinIO in dev) for portfolio images and contract PDFs
```

| Decision | Choice | Reason |
|---|---|---|
| Repo | npm workspaces in this repo | One pull request carries schema, API and screens together |
| API style | REST, Zod-validated, OpenAPI generated from the schemas | The web client and the NBFC/escrow webhooks share one contract |
| Database | Postgres, money in integer paise | Exact sums; row locks for releases |
| Jobs | pg-boss on the same Postgres | Durable timers (3-day auto-approve, 48-hour funding alert) without new infrastructure |
| Auth | Phone OTP, httpOnly session cookie, 30-day sliding session | PRD: every person logs in with phone and OTP |
| Brand access | Signed, expiring link per shoot; no account unless pay later | PRD: pay now never asks the brand for an account |
| Ops access | OIDC single sign-on plus TOTP; dev stub logs in a fixed ops user | PRD: company sign-on with two-factor login |
| Live status | Poll every 15 s on waiting screens | "Funded within 5 minutes" needs no sockets |
| Dev | `docker compose up` for Postgres and MinIO; `npm run dev` runs web, api, worker | One command to a working app |

## Roles and permissions

| Actor | Account | Roles | Can |
|---|---|---|---|
| Agency | Organisation | owner, producer, finance | Owner and producer: briefs, contracts, shoot day, approvals, ratings. Finance: funding, payouts, invoices only |
| Supplier | Person, or business organisation | owner, member | Owner: profile, rates, bank, signing. Any member: check in |
| Brand | Per-shoot link; organisation only for credit | approver, finance | Approver: review and approve images, extra looks. Finance: fund, apply for credit |
| Crew ops | Internal | ops, release_approver, admin | Approve profiles, approve releases, rule disputes, replace no-shows |

Every API route declares the roles it allows. Row access is scoped by organisation membership or by the shoot link token. Every ops action writes an `audit_event`.

## Data model

All tables have `id` (UUID), `created_at`, `updated_at`. Money columns are `bigint` paise.

| Area | Tables |
|---|---|
| Identity | `users` (phone, name, email), `otp_challenges`, `sessions`, `orgs` (type: agency, supplier_business, brand), `memberships` (user, org, role), `invites` |
| Verification | `verifications` (subject, kind: pan, bank, gstin, kyb; status; provider ref; failure reason) |
| Supply | `supplier_profiles` (role, city, day or hourly rate, role-specific details as JSONB, status: draft, in_review, live, paused), `portfolio_items`, `studio_sites` (address, lat/long, floor size), `gear_items`, `availability_blocks` |
| Brief | `briefs` (brand name, idea, date, city, budget, call time, looks, images, usage, raw transcript), `brief_roles` (role, need or "I already have this", pick, alternates) |
| Shoot | `shoots` (agency, brief, studio site, state, brand link), `shoot_members` (supplier, role, fee, GST flag, persons for assistants) |
| Contract | `contracts` (version, PDF key), `contract_lines` (one per supplier: scope, fee, GST, payment stage, cancellation terms), `signatures` (signer, verified phone, time, IP, user agent) |
| Money | `escrow_accounts` (virtual account number, IFSC, provider ref), `inbound_payments`, `shares` (one per payee per shoot: amount, stage, state), `releases` (share, trigger, evidence, approver, decision), `payouts` (release, speed, fee, TDS, GST TCS, net, UTR, state, failure reason), `ledger_entries` (double entry per escrow account) |
| Credit | `brand_credit_accounts` (NBFC, limit, limit left), `credit_offers` (tenure, rate, APR, interest, total, key fact statement PDF), `credit_drawdowns` |
| Shoot day | `checkins` (member, time, lat/long, distance), `change_orders` (extra look: per-supplier extra pay, brand top-up, state) |
| Delivery | `deliveries` (link, round), `approval_rounds` (round 1 or 2, decision, note, auto-approve deadline), `disputes` |
| Reputation | `ratings` (stars, note), `payment_scores` (derived nightly) |
| Ops | `audit_events`, `ops_queue_items`, `notifications` (channel, template, state) |

## State machines

These live in `packages/shared` and are the only way state changes. Each transition checks its guard and writes an audit event.

**Shoot**

```
draft → matched → contract_sent → signed → funding_requested → funded → live → wrapped → delivered → approved → completed
any state before live → cancelled
```

| Transition | Guard |
|---|---|
| matched → contract_sent | Every needed role has a pick; total within budget or producer accepted the gap |
| contract_sent → signed | Every contract line signed |
| signed → funding_requested | Producer sends the brand link |
| funding_requested → funded | Escrow credit is at least the contract total (or NBFC disbursal lands); any excess is refunded to the brand |
| funded → live | Today is the shoot date |
| live → wrapped | Producer taps "Wrap the shoot" |
| wrapped → delivered | Photographer sends the delivery link |
| delivered → approved | Brand approves, or 3 days pass with no reply |
| approved → completed | Every share is paid out or refunded |

**Share** (one per payee)

```
pending → secured → queued → approved → paying → paid
                 ↘ refunded      ↘ held (dispute or ops hold) → queued
```

`secured` when the shoot is funded. `queued` when its trigger fires (wrap after check-in, brand approval, 3-day timer, cancellation). `approved` by the ops release approver. `paying` while the escrow bank processes it. A failed payout returns to `approved` after the supplier fixes the bank details, and the money never leaves escrow.

**Payout:** `requested → processing → paid | failed`. A bank-side failure is retried the same day. A failure caused by the supplier's account details is not retried: the share returns to `approved`, the supplier fixes the details, and a new payout is requested.

Ops can approve a release only up to its contract line.

## Money rules

All maths sits in `packages/shared/money.ts` with unit tests that reproduce the PRD tables to the rupee.

| Rule | Value |
|---|---|
| GST on a supplier fee | 18%, when the supplier has a verified GSTIN (the demo data gives studio, photographer and gear a GSTIN, which matches the PRD example) |
| Crew platform fee | 5% of supplier fees, plus 18% GST, invoiced to the brand |
| Brand total | Fees + GST on fees + platform fee + its GST + agency fee line (if any) |
| E-commerce TDS | 0.1% of the fee without GST, kept back from each payout, filed monthly. 5% when no PAN is on file. None for a resident individual with PAN on file while their fees through Crew stay at ₹5 lakh or below in the financial year; the payout that crosses ₹5 lakh takes full TDS |
| GST TCS (CGST s.52, not the income-tax TCS on foreign remittances) | 0.5% of the fee without GST, kept back from payouts to GST-registered suppliers, filed monthly in GSTR-8. Crew must hold GST registration as an e-commerce operator |
| Same-day payout fee | 2% of the net payout (after TDS and GST TCS); standard payout is free |
| Cancellation inside 72 hours | Each supplier gets 50% of their fee; the rest is refunded to the brand |
| Cancellation 72+ hours before | Full refund, including the platform fee |
| Pay-later interest | amount × rate × days ÷ 365, rate set by the NBFC; shown with APR and total before the brand accepts |
| Late cancellation | Inside 72 hours each supplier gets 50% of their fee, plus 18% GST on that half when they have a GSTIN; Crew keeps its fee and GST; the rest is refunded |
| Rounding | Each line rounds to the nearest rupee; totals are sums of rounded lines |

Check: the PRD crew (fees ₹1,14,000) gives ₹16,200 GST, ₹5,700 platform fee, ₹1,026 GST on it, and a brand total of ₹1,36,926. At 18%, 30 days adds ₹2,026.

## Matching

For each needed role, take verified, live suppliers in the shoot city who are free on the date. Score each one as `rating × 20 + min(jobs, 60) ÷ 2 − fee ÷ 1,000` (fee in rupees), and pick the best. The budget is compared with the brand total (fees, GST and platform fee), not the fees alone. If the crew is over budget, swap the pick with the smallest score loss per rupee saved, and repeat until it fits or no cheaper supplier is left. If it still does not fit, show the cheapest crew and the gap. The function is pure and lives in `packages/shared`.

The brief can be spoken or typed. Speech becomes text in the browser (Web Speech API). The server pulls out brand, idea, date, city, budget, call time and roles with rules first. An LLM extractor, behind the same interface, is a P1 upgrade. Every field stays editable.

## Integrations

Each adapter has an interface, a stub used in dev and tests, and a real implementation added when the vendor is chosen.

| Adapter | Does | Stub behaviour |
|---|---|---|
| `otp` | Send and check a 6-digit code by SMS | Logs the code; `000000` works in dev |
| `kyc` | PAN check, bank penny-drop, GSTIN check | Pass by default; magic values force each failure reason |
| `esign` | Click-to-sign with verified phone, time, IP; render contract PDF | Renders PDF locally |
| `escrow` | Create a virtual account per shoot, receive credit webhooks, send release instructions, receive payout status | In-memory bank with a dev screen to simulate a credit or a failed payout |
| `nbfc` | Credit application, decision, offer with key fact statement, disbursal webhook | Approves with an 18% offer after a delay; magic GSTIN forces a decline |
| `storage` | Upload portfolio images and PDFs | MinIO |
| `messaging` | WhatsApp and SMS templates | Writes to `notifications` and the server log |

Inbound webhooks are signed, stored raw first, then processed once by idempotency key.

## Jobs

| Job | When | Does |
|---|---|---|
| `funding-alert` | 48 hours before shoot day | Alerts producer and ops if the shoot is not funded |
| `checkin-late` | Call time + 30 min | Alerts producer and ops for each member not checked in |
| `auto-approve` | Delivery + 3 days, reset by a change request | Approves the images and queues the photographer and agency shares |
| `payout-retry` | Same working day after a bank failure | Retries the payout |
| `rating-close` | Approval + 14 days | Closes the rating window |
| `payment-score` | Nightly | Recomputes on-time share over 12 months; "New" until 3 shoots |
| `webhook-process` | On each inbound webhook | Applies escrow and NBFC events |

## Security and compliance

- Crew never holds money. Releases are instructions to the trustee bank; nothing in the API can pay outside a contract line.
- An ops exception (pay outside the rules) needs a second ops user and a written reason. Both are logged.
- The NBFC is named on every offer. The key fact statement is shown and stored before the brand accepts. Loan money goes only to the escrow account.
- PAN, bank account and GSTIN are stored encrypted; screens show the last 4 digits only.
- OTP: 5 tries, 10-minute expiry, rate limit per phone and IP.
- Brand links: random 128-bit token, scoped to one shoot, expire 30 days after completion, revocable.
- No message bodies, PAN or bank numbers in logs.

## Environments and quality

| Check | Tool |
|---|---|
| Types | `tsc` strict, all workspaces |
| Unit | Vitest: money, tax, matching, state machines, adapters |
| API | Vitest + a real Postgres in Docker: every route, role and guard |
| End to end | Playwright: one full shoot from brief to payout across all four actors, on stubs |
| UI rules | `npm run audit:ui` on all new screens |

Environments: local (Docker), staging (stubs on, seeded Mumbai data), production (real adapters, behind a pilot allow-list).

## Open questions

Each has a default so the build can start. The default is what gets built unless the answer changes it.

| # | Question | Default |
|---|---|---|
| 1 | The PRD's "Delivery and approval" acceptance criteria repeat the payout ones. What are the delivery criteria? | Delivery is a link plus a count; the brand can approve, or request changes with a note (2 rounds included); a change request resets the 3-day timer; a third round needs the producer to agree an extra fee |
| 2 | "Part advance" funding: how much, and which shares does it cover? | The brand pays 30–50% before the shoot, chosen by the producer. The advance must cover every wrap-stage share. The rest is due before the photographer's release, and that share stays held until it lands |
| 3 | Is the agency fee inside the brand total and paid from escrow? | Yes, as an optional contract line with GST if the agency has a GSTIN; zero in the demo data |
| 4 | GST: by role or by registration? | By verified GSTIN on the supplier profile |
| 5 | Who issues supplier invoices to the brand? | Crew generates each supplier's invoice to the brand at release, on the supplier's behalf (P1) |
| 6 | Pilot shoots before the escrow is live ("brand pays each supplier directly") | A per-shoot "direct pay" mode where suppliers upload proof and ops confirms (P1) |
| 7 | Vendors for OTP, KYC, e-sign, escrow trustee and NBFC | Stubs now; adapters are written to the shape most Indian providers share |
| 8 | Check-in radius | 300 m from the studio pin, from 60 minutes before call time |

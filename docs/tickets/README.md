# Crew tickets

The rest of v1, one ticket per Claude session. Pick an open ticket whose dependencies are done, put your name next to it in a pull request, and build it test-first.

| Done | Ticket | Title | Stories | Size | Depends on |
|---|---|---|---|---|---|
| [ ] | [T01](T01-supplier-sign-up-in-five-steps.md) | Supplier sign-up in five steps | SUP-1, SUP-2 | L | — |
| [ ] | [T02](T02-portfolio-upload-and-going-live.md) | Portfolio upload and going live | SUP-3, SUP-4, OPS-1 | M | T01 |
| [ ] | [T03](T03-supplier-profile-page-and-swapping-a-pick.md) | Supplier profile page and swapping a pick | BRF-5, BRF-6 | M | T02 (portfolio images; can start with placeholders) |
| [ ] | [T04](T04-invite-links-team-members-bring-your-crew-suppli.md) | Invite links: team members, bring your crew, supplier staff | AUTH-3, AGY-2, SUP-6 | M | — |
| [ ] | [T05](T05-agency-billing-details-before-the-first-contract.md) | Agency billing details before the first contract | AGY-3 | S | — |
| [ ] | [T06](T06-contract-pdf-and-versions.md) | Contract PDF and versions | CON-1, CON-5, CON-6 | M | T03 |
| [ ] | [T07](T07-check-in-by-location-and-the-late-alert.md) | Check-in by location and the late alert | DAY-2, DAY-3 | M | T01 (studio pin) |
| [ ] | [T08](T08-extra-look-on-shoot-day.md) | Extra look on shoot day | DAY-4 | M | T06 |
| [ ] | [T09](T09-pay-later-full-application-and-key-fact-statemen.md) | Pay later: full application and key fact statement | FUN-5, FUN-6 | S | — |
| [ ] | [T10](T10-payout-screen-details-and-waiting-states.md) | Payout screen details and waiting states | PAY-3, DEL-5 | S | — |
| [ ] | [T11](T11-ratings-with-notes-and-the-payment-score.md) | Ratings with notes, and the payment score | RAT-1, RAT-2 | S | — |
| [ ] | [T12](T12-ops-replace-a-no-show-two-person-exceptions-ops.md) | Ops: replace a no-show, two-person exceptions, ops login | OPS-5, OPS-3, AUTH-5 | M | T06 |
| [ ] | [T13](T13-disputes-split-decisions-and-the-agency-fee-line.md) | Disputes: split decisions and the agency fee line | EDG-3 | S | — |
| [ ] | [T14](T14-whatsapp-and-sms-templates-for-each-step.md) | WhatsApp and SMS templates for each step | NTF-1 | S | — |
| [ ] | [T15](T15-platform-durable-jobs-webhook-intake-otp-rate-li.md) | Platform: durable jobs, webhook intake, OTP rate limit | FND-6, AUTH-1 | M | — |
| [ ] | [T16](T16-platform-generated-client-end-to-end-tests-local.md) | Platform: generated client, end-to-end tests, local stack | FND-7, FND-8, FND-2 | M | — |
| [ ] | [T17](T17-speak-the-brief.md) | Speak the brief | BRF-1 | M | — |

Suggested order for a pilot: T01 → T02 → T03 → T05 → T06 → T07, then the rest. T04, T09, T10, T11, T13, T14 and T15 can run in parallel with anything.

## Read first
- `docs/spec.md`: rules, state machines, money and tax. `docs/prd.md`: the numbers and role tables. `docs/design-system.md`: UI rules.
- Money is integer paise everywhere. Every money or tax calculation lives in `packages/shared` with unit tests against PRD numbers.
- Shoot, share and payout states move only through `transition()` in `packages/shared/src/stateMachines.ts`.
- Every outside service sits behind an adapter in `apps/api/src/adapters/` with a working stub. No vendor SDK calls outside adapters.

## Layout
- `packages/shared`: pure TypeScript maths and state machines.
- `apps/api/src`: Fastify. `schema.ts` (Drizzle tables), `contracts.ts` (contract and signing), `money.ts` (funding to payout, disputes, jobs), `shoots.ts` (briefs, matching, shoot view), `seed.ts` (demo data), `routes/*` (HTTP, zod-validated, all under `/api`).
- `src/live`: the web app. `producer.tsx`, `supplier.tsx`, `brand.tsx` (no-login brand link `/b/:token`), `ops.tsx`, `inbox.tsx`, `auth.tsx`, `common.tsx`, `api.ts` (client types). UI kit in `src/ui` (use `Screen` with its `footer` action bar; the main action never sits in the body).

## Run
```
npm install
OTP_FIXED_CODE=123456 SEED_DEMO=1 COOKIE_SECRET=dev-secret-dev-secret-dev-secret-00 npm run dev -w @crew/api   # API on :4000, PGlite in apps/api/.data
npm run dev                                                                                                  # web on :5173, proxies /api
```
Open `http://localhost:5173/app`. Demo logins (code 123456): Riya (producer), Sameer (photographer), Ira (makeup, no PAN yet), Neha (Crew ops), or New user.

## Tests
- API tests: `apps/api/test/*.test.ts`. Use `testApp({ clock })` and `app.login(phone)` from `test/helpers.ts`; tests hit HTTP through `app.inject`. `test/money.test.ts` shows the full journey helper `signedShoot()`.
- Screen tests: `src/live/__tests__/*.test.tsx` with `fetch` stubbed by a small fake API.
- Schema change: edit `apps/api/src/schema.ts`, then `cd apps/api && npm run db:generate -- --name <what>`. Never edit a migration that is already merged.

## Rules
- Branch from `design-system`, one ticket per pull request, CI must pass.
- Do not change PRD money numbers or existing tests' expected numbers without the product owner's yes.
- Before real users: remove `OTP_FIXED_CODE` (it also turns off the demo bank controls).

# T09 · Pay later: full application and key fact statement

**Stories:** FUN-5, FUN-6 (see `docs/features.md`) · **Size:** S · **Depends on:** —

The pay-later form asks company name, GSTIN, company PAN, finance contact and consent. The offer shows NBFC, amount, tenure, interest, APR, fees, due date and total.

## Acceptance
- Extend `POST /brand/:token/credit` body; store the application.
- APR: compute from interest, fees and days; show the due date (today + tenure).
- Offer is accepted only after the consent box is ticked (already in the UI) and is funded only when the NBFC money lands (already true).

## Where
- `apps/api/src/money.ts` `applyForCredit`, `apps/api/src/adapters/nbfc.ts`, `src/live/brand.tsx`. Add `apr` to `packages/shared/src/credit.ts` with unit tests against a worked example.

## Tests to write first
- Shared: APR for ₹1,00,000, 60 days, 18% simple, no fee = 18.0%.
- API: missing PAN or consent → 400.

## Done when
- The tests above pass, written before the code (red, then green).
- `npm test`, `npx tsc --noEmit -p .`, `npm run audit:ui` and `npm run build` pass.
- The demo seed (`apps/api/src/seed.ts`) shows the feature, if it has a screen.
- The ticket is ticked in `docs/tickets/README.md`, in the same pull request.

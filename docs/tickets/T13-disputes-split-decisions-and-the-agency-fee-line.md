# T13 · Disputes: split decisions and the agency fee line

**Stories:** EDG-3 (see `docs/features.md`) · **Size:** S · **Depends on:** —

When the brand disputes the work, the photographer and agency shares are held; ops can rule for either side or split.

## Acceptance
- Add an optional agency fee contract line (spec open question 3: inside the brand total, GST if the agency has a GSTIN; zero in demo data).
- `resolveDispute` in `apps/api/src/money.ts` gains `outcome: 'split'` with a percentage; the refunded part goes to the brand, the rest is queued.
- Brand dispute is allowed only within 3 days of delivery.

## Where
- `apps/api/src/money.ts`, `apps/api/src/routes/money.ts`, `src/live/ops.tsx`.

## Tests to write first
- API: a 50% split refunds half the photographer share and queues half.
- API: dispute 4 days after delivery → 409.

## Done when
- The tests above pass, written before the code (red, then green).
- `npm test`, `npx tsc --noEmit -p .`, `npm run audit:ui` and `npm run build` pass.
- The demo seed (`apps/api/src/seed.ts`) shows the feature, if it has a screen.
- The ticket is ticked in `docs/tickets/README.md`, in the same pull request.

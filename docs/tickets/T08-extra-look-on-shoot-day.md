# T08 · Extra look on shoot day

**Stories:** DAY-4 (see `docs/features.md`) · **Size:** M · **Depends on:** T06

On shoot day the producer adds an extra look. Each affected supplier's extra pay and the brand's top-up are shown before approving; contracts update and the brand tops up escrow.

## Acceptance
- Producer chooses suppliers and extra pay per supplier; the screen shows the brand top-up (fees + GST + 5% platform fee + GST, via `priceShoot`).
- Brand approves on the brand link; a new contract version (T06) goes to affected suppliers; escrow expects the top-up; shares grow only after the top-up lands.

## Where
- `apps/api/src/money.ts` (new functions), `apps/api/src/routes/money.ts`, `src/live/producer.tsx`, `src/live/brand.tsx`.

## Tests to write first
- API: shares do not grow until the top-up is received.
- API: the top-up equals the `priceShoot` total of the extra lines.

## Done when
- The tests above pass, written before the code (red, then green).
- `npm test`, `npx tsc --noEmit -p .`, `npm run audit:ui` and `npm run build` pass.
- The demo seed (`apps/api/src/seed.ts`) shows the feature, if it has a screen.
- The ticket is ticked in `docs/tickets/README.md`, in the same pull request.

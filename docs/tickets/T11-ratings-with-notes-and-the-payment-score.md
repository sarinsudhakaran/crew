# T11 · Ratings with notes, and the payment score

**Stories:** RAT-1, RAT-2 (see `docs/features.md`) · **Size:** S · **Depends on:** —

Producers rate each supplier with stars and a note, once each, up to 14 days after approval. Agencies get a payment score: on-time share over 12 months, "New" until 3 shoots, shown on booking requests.

## Acceptance
- Ratings endpoint exists (`POST /shoots/:id/ratings`): add the note in the UI and the 14-day window check.
- Payment score: a shoot counts as on time when it was funded before the 48-hour alert. Replace `paymentScore()` in `apps/api/src/routes/money.ts`.

## Where
- `apps/api/src/routes/money.ts`, `src/live/producer.tsx` (`RateCrew`).

## Tests to write first
- API: rating 15 days after approval → 409.
- API: score is "New" with 2 completed shoots and "100% on time · 3 shoots" with 3.

## Done when
- The tests above pass, written before the code (red, then green).
- `npm test`, `npx tsc --noEmit -p .`, `npm run audit:ui` and `npm run build` pass.
- The demo seed (`apps/api/src/seed.ts`) shows the feature, if it has a screen.
- The ticket is ticked in `docs/tickets/README.md`, in the same pull request.

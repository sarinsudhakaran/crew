# T10 · Payout screen details and waiting states

**Stories:** PAY-3, DEL-5 (see `docs/features.md`) · **Size:** S · **Depends on:** —

Before payout the supplier sees the amount after TDS and GST TCS, bank last 4 digits, and the two speeds. Everyone sees clear waiting states: "Waiting for delivery", the change round, and "Held" during a dispute, with the auto-approve countdown.

## Acceptance
- Add a `GET /api/bookings/:id/payout-preview` using `payout()` from `@crew/shared`.
- Same-day is offered only before 4 pm IST; after 4 pm it shows the next-day time.
- Use the `Countdown` UI component for the 3-day auto-approve on producer, brand and supplier screens.

## Where
- `apps/api/src/routes/money.ts`, `src/live/supplier.tsx`, `src/live/producer.tsx`, `src/live/brand.tsx`.

## Tests to write first
- API: preview for a ₹48,000 GSTIN individual matches the PRD numbers (see `apps/api/test/money.test.ts`).
- UI: a delivered shoot shows the countdown; a disputed one shows "Held".

## Done when
- The tests above pass, written before the code (red, then green).
- `npm test`, `npx tsc --noEmit -p .`, `npm run audit:ui` and `npm run build` pass.
- The demo seed (`apps/api/src/seed.ts`) shows the feature, if it has a screen.
- The ticket is ticked in `docs/tickets/README.md`, in the same pull request.

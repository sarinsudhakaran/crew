# T05 · Agency billing details before the first contract

**Stories:** AGY-3 (see `docs/features.md`) · **Size:** S · **Depends on:** —

"Send contract" stays off until the agency has a verified GSTIN (or PAN) and billing address. Checked once.

## Acceptance
- Form: GSTIN or PAN, legal name, billing address. GSTIN format check; verification through the existing KYC adapter shape (add `checkGstin` to the stub; magic failing value documented).
- The crew screen explains why "Send contract" is off and links to the form.

## Where
- `orgs` columns for billing; `POST /agencies/:id/billing`.
- `apps/api/src/contracts.ts` `sendContract`: refuse with 409 when billing is missing.
- `src/live/producer.tsx` footer note for `matched`.

## Tests to write first
- API: send contract without billing → 409 with the reason; after billing → 200.
- Existing tests that send contracts must seed billing (update `apps/api/test/*` helpers).

## Done when
- The tests above pass, written before the code (red, then green).
- `npm test`, `npx tsc --noEmit -p .`, `npm run audit:ui` and `npm run build` pass.
- The demo seed (`apps/api/src/seed.ts`) shows the feature, if it has a screen.
- The ticket is ticked in `docs/tickets/README.md`, in the same pull request.

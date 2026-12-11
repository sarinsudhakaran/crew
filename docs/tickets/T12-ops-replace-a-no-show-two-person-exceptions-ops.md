# T12 · Ops: replace a no-show, two-person exceptions, ops login

**Stories:** OPS-5, OPS-3, AUTH-5 (see `docs/features.md`) · **Size:** M · **Depends on:** T06

Ops can move a supplier's share to a replacement, who signs their line. Exceptions (release above the contract line, refund outside the rules) need a second ops user and a written reason; both are logged. Ops log in through an SSO stub, and every ops session is logged.

## Acceptance
- Replace: `POST /ops/shoots/:id/replace {lineId, supplierId}` → new contract version (T06), share moves when the new supplier signs.
- Exceptions: request + approve by a different staff user; both in `shoot_events`.
- Ops login: `staff` users log in via an SSO adapter stub (fixed ops user in dev); record each ops session.

## Where
- `apps/api/src/money.ts`, `apps/api/src/routes/money.ts` (ops section), `src/live/ops.tsx`.

## Tests to write first
- API: the same user cannot approve their own exception (403).
- API: after replacement and signing, the share belongs to the new supplier.

## Done when
- The tests above pass, written before the code (red, then green).
- `npm test`, `npx tsc --noEmit -p .`, `npm run audit:ui` and `npm run build` pass.
- The demo seed (`apps/api/src/seed.ts`) shows the feature, if it has a screen.
- The ticket is ticked in `docs/tickets/README.md`, in the same pull request.

# T14 · WhatsApp and SMS templates for each step

**Stories:** NTF-1 (see `docs/features.md`) · **Size:** S · **Depends on:** —

Each flow step sends a template message: booking request, signed, funded, check-in reminder, delivered, approved, paid.

## Acceptance
- Messages already go through the outbox (`notifications` table, `sendOutbox` in `apps/api/src/money.ts`). Add a `template` key and variables to each `notifyOrg` call, and render them in the `Messenger` adapter.
- Add the missing triggers: booking request (contract sent), signed, check-in reminder (1 hour before call time, job).

## Where
- `apps/api/src/adapters/messenger.ts`, `apps/api/src/money.ts`, `apps/api/src/contracts.ts`.

## Tests to write first
- Jobs test with a recording messenger: one message per step, correct template names, sent once.

## Done when
- The tests above pass, written before the code (red, then green).
- `npm test`, `npx tsc --noEmit -p .`, `npm run audit:ui` and `npm run build` pass.
- The demo seed (`apps/api/src/seed.ts`) shows the feature, if it has a screen.
- The ticket is ticked in `docs/tickets/README.md`, in the same pull request.

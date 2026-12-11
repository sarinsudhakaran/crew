# T06 · Contract PDF and versions

**Stories:** CON-1, CON-5, CON-6 (see `docs/features.md`) · **Size:** M · **Depends on:** T03

Each contract is stored as a PDF. A change after sending (swap, extra look) creates a new version, and only affected suppliers re-sign their line.

## Acceptance
- PDF per version: parties, one line per supplier (fee, GST, payment stage), cancellation and dispute terms. Stored through the storage adapter (T02) or a temp stub.
- `contract_versions` table; lines link to the version that last changed them.
- Replacing a supplier after sending (today `POST /shoots/:id/replace`) and swapping (T03) create a version.
- Signing progress lists who has not signed and says "N signatures left" next to the disabled "Request funding".

## Where
- PDF via `pdfkit` (pure JS).
- `apps/api/src/contracts.ts`; `GET /api/shoots/:id/contract.pdf`, `GET /api/bookings/:id/contract.pdf`.
- `src/live/producer.tsx`, `src/live/supplier.tsx` (download link).

## Tests to write first
- API: a change creates version 2; unaffected signed lines stay signed; the changed line returns to pending.
- API: the PDF endpoint returns `application/pdf` and only to parties of the shoot.

## Done when
- The tests above pass, written before the code (red, then green).
- `npm test`, `npx tsc --noEmit -p .`, `npm run audit:ui` and `npm run build` pass.
- The demo seed (`apps/api/src/seed.ts`) shows the feature, if it has a screen.
- The ticket is ticked in `docs/tickets/README.md`, in the same pull request.

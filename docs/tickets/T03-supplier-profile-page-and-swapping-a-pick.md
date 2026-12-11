# T03 · Supplier profile page and swapping a pick

**Stories:** BRF-5, BRF-6 (see `docs/features.md`) · **Size:** M · **Depends on:** T02 (portfolio images; can start with placeholders)

A producer opens any picked supplier's profile, and can swap a pick for an alternate. The total updates.

## Acceptance
- Profile: portfolio grid, day rate, kit, rating with count, jobs done, payment-relevant facts (GSTIN yes/no).
- Swap: for one role, list free, verified, live alternates in the city on the date, each with fee, rating, jobs and the change in brand total.
- Swapping is allowed only while the shoot is `matched` (before the contract). After the contract, see T06.

## Where
- `GET /api/suppliers/:id` (public profile fields only), `GET /api/shoots/:id/alternates?role=`, `POST /api/shoots/:id/swap {role, supplierId}`.
- Reuse `supplierScore` and `priceShoot` from `@crew/shared`; reuse `loadSuppliers` in `apps/api/src/shoots.ts`.
- `src/live/producer.tsx`: make each crew card a link to the profile; add a Swap action.

## Tests to write first
- API: alternates exclude busy, unverified and already-picked suppliers.
- API: swap after `contract_sent` → 409.
- API: the shoot view's total changes by exactly the fee and GST difference.

## Done when
- The tests above pass, written before the code (red, then green).
- `npm test`, `npx tsc --noEmit -p .`, `npm run audit:ui` and `npm run build` pass.
- The demo seed (`apps/api/src/seed.ts`) shows the feature, if it has a screen.
- The ticket is ticked in `docs/tickets/README.md`, in the same pull request.

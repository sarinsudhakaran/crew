# T01 · Supplier sign-up in five steps

**Stories:** SUP-1, SUP-2 (see `docs/features.md`) · **Size:** L · **Depends on:** —

A supplier signs up in under 2 minutes, with no documents: sign up → role → your work → portfolio → review. Step 3 asks only the fields for that role.

## Acceptance
- Five screens with StepProgress (`progress={{ step, total: 5 }}`); Back keeps entered values.
- Step 3 fields follow the role table in `docs/prd.md` (photographer, makeup and hair, studio, gear, assistants). Studios capture an address and a map pin (lat/lng); a later ticket (T07) needs the pin.
- Day rate and GSTIN yes/no on every role. Kit list for photographer and gear.
- Ends on the review screen with status "Under review"; nothing is live yet.

## Where
- `apps/api/src/schema.ts`: add role-detail columns or a `supplier_details` jsonb validated by a zod schema per role; add `lat`, `lng`, `address` for studios.
- `apps/api/src/routes/suppliers.ts`: replace `POST /suppliers` body with a discriminated union on `role`; add `PATCH /supplier` to save each step.
- `src/live/supplier.tsx`: replace `SupplierJoin` with the five-step flow.

## Tests to write first
- API: each role accepts its own fields and rejects another role's fields (400).
- API: a half-finished sign-up can be resumed (`GET /supplier` returns the saved steps).
- UI: a photographer completes all five steps and lands on "Under review".

## Done when
- The tests above pass, written before the code (red, then green).
- `npm test`, `npx tsc --noEmit -p .`, `npm run audit:ui` and `npm run build` pass.
- The demo seed (`apps/api/src/seed.ts`) shows the feature, if it has a screen.
- The ticket is ticked in `docs/tickets/README.md`, in the same pull request.

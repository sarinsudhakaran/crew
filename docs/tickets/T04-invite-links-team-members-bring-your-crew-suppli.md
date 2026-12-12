# T04 · Invite links: team members, bring your crew, supplier staff

**Stories:** AUTH-3, AGY-2, SUP-6 (see `docs/features.md`) · **Size:** M · **Depends on:** —

Owners invite people by a link they share on WhatsApp. The link opens sign-up with the organisation and role already set.

## Acceptance
- Agency owner invites producers or finance; supplier owner invites staff (any member can check in).
- "Bring your crew": a producer invites a supplier who is not on Crew yet; they sign up with the agency tagged (store `invited_by_agency_id`).
- Links expire after 7 days and work once; the share button uses `https://wa.me/?text=` with the link.
- Members see the organisation's shoots or bookings.

## Where
- `invites` table (token hash, org, role, expiresAt, usedAt); `POST /orgs/:id/invites`, `GET /invites/:token`, `POST /invites/:token/accept`.
- `src/live/auth.tsx`: `/app/join/:token` route that logs in, then accepts.
- `apps/api/src/contracts.ts` `supplierOrgsOf` already covers members, so staff can check in once they are members.

## Tests to write first
- API: an expired or used link → 410.
- API: a supplier staff member can check in on the business's booking.
- API: an agency finance member cannot create a brief (403).

## Done when
- The tests above pass, written before the code (red, then green).
- `npm test`, `npx tsc --noEmit -p .`, `npm run audit:ui` and `npm run build` pass.
- The demo seed (`apps/api/src/seed.ts`) shows the feature, if it has a screen.
- The ticket is ticked in `docs/tickets/README.md`, in the same pull request.

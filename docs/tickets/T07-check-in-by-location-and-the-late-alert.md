# T07 · Check-in by location and the late alert

**Stories:** DAY-2, DAY-3 (see `docs/features.md`) · **Size:** M · **Depends on:** T01 (studio pin)

Suppliers can check in only within 300 m of the studio pin, from 60 minutes before call time. 30 minutes after call time, the producer and ops get an alert listing who has not checked in.

## Acceptance
- Shoots get a call time (default 09:00 IST) and the studio's pin (from the picked studio, or entered by the producer).
- Check-in sends browser geolocation; the server checks distance (haversine) and time window. Clear error text for each refusal.
- Demo mode (`devTools`) skips the distance check so the demo works from anywhere.
- Late alert job in `runDueJobs` (`apps/api/src/money.ts`), sent once per shoot.

## Where
- `apps/api/src/money.ts` `checkIn`; `shoots.call_time`, `shoots.lat/lng`.
- `src/live/supplier.tsx` check-in button uses `navigator.geolocation`.

## Tests to write first
- API: 400 m away → 409; 200 m away inside the window → 200; 61 minutes early → 409.
- Jobs: alert fires once at call time + 30 min, lists only those not checked in.

## Done when
- The tests above pass, written before the code (red, then green).
- `npm test`, `npx tsc --noEmit -p .`, `npm run audit:ui` and `npm run build` pass.
- The demo seed (`apps/api/src/seed.ts`) shows the feature, if it has a screen.
- The ticket is ticked in `docs/tickets/README.md`, in the same pull request.

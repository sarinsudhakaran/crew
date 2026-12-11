# Crew — clickable prototype

A frontend-only prototype of **Crew**, built around the ideal ("to-be") journey:

- **Riya (buyer, producer at Frame & Co.)** enters a brand's brief once by voice or text (looks, images, usage rights, budget), accepts a matched crew (studio, photographer, MUA, gear, 2 assistants) with payment scores, sends **one contract** with payment stages, cancellation terms and GST/TDS worked out, and never fronts cash. On shoot day the crew checks in, she approves the brand's extra look and escrow goes up. Everyone is paid automatically, and she rebooks the same crew in one tap.
- **Lumen Skin (brand)** funds the advance into escrow and approves the images, or approval happens automatically after 3 days.
- **Sameer (supplier, photographer)** sees the agency's payment score, signs a clear contract, sees "your share is secured", checks in, gets overtime approved, and chooses payout in 2 days or same day for 2%.

GST/TDS rates are illustrative sample values.

- No backend, no auth, no real payments. Sample data lives in `src/data/mock.ts`; state is in a React context saved to `localStorage` (Reset demo clears it).
- **Voice brief (step 1):** uses the browser's Web Speech API (Chrome, Edge, Safari). The transcript is parsed in the browser (`src/lib/voice.ts`) for idea, date, city, budget, script status and roles, then the best-ranked free people are picked and swapped for cheaper ones until the team fits the budget. Browsers without speech support get a typed fallback and a sample brief.
- Dark UI inspired by a team-management concept: radial tick charts, stat tiles, outlined pill tags.
- `/screens` shows every screen side by side with seeded state.
- `/components` shows the Crew UI component library (`src/ui`). See `docs/design-system.md`.

## Run

```bash
npm install
npm run dev
```

Check with `npm run typecheck`, `npm test` and `npm run audit:ui`. Build with `npm run build` (output in `dist`). `vercel.json` rewrites all routes to `index.html`.

## API

```bash
npm run dev -w @crew/api          # http://localhost:4000, in-process Postgres in apps/api/.data
SEED_DEMO=1 OTP_FIXED_CODE=123456 npm run dev -w @crew/api   # with the Mumbai demo suppliers and a fixed login code
npm run db:generate -w @crew/api  # after changing apps/api/src/schema.ts
```

| Variable | Use |
|---|---|
| `DATABASE_URL` | `postgres://…` in production; a folder path or `memory://` uses in-process Postgres |
| `COOKIE_SECRET` | 32+ characters; required when `NODE_ENV=production` |
| `SEED_DEMO=1` | Adds the 45 Mumbai demo suppliers to an empty database |
| `OTP_FIXED_CODE` | Demo only: every login code is this value. Remove once a real SMS vendor is connected |

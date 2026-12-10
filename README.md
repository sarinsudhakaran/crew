# Crew — clickable prototype

A frontend-only prototype of **Crew**: a creator describes a shoot (by voice or text), gets a suggested "dream team" (production manager, camera operator, drone videographer, video editor, copywriter), pays the whole crew once into escrow, and releases each share on approval. A second app shows the same journey for crew member Kabir Desai.

- No backend, no auth, no real payments. Sample data lives in `src/data/mock.ts`; state is in a React context saved to `localStorage` (Reset demo clears it).
- **Voice brief (step 1):** uses the browser's Web Speech API (Chrome, Edge, Safari). The transcript is parsed in the browser (`src/lib/voice.ts`) for idea, date, city, budget, script status and roles, then the best-ranked free people are picked and swapped for cheaper ones until the team fits the budget. Browsers without speech support get a typed fallback and a sample brief.
- Dark UI inspired by a team-management concept: radial tick charts, stat tiles, outlined pill tags.
- `/screens` shows every screen side by side with seeded state.

## Run

```bash
npm install
npm run dev
```

Build with `npm run build` (output in `dist`). `vercel.json` rewrites all routes to `index.html`.

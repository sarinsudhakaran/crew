# T17 · Speak the brief

**Stories:** BRF-1 (see `docs/features.md`) · **Size:** M · **Depends on:** —

The producer can speak the brief; it fills brand, idea, date, city, budget and roles, and every field stays editable. Lowest priority: do last.

## Acceptance
- Browser speech-to-text (Web Speech API) where available, typed input otherwise.
- `POST /api/briefs/parse {text}` extracts fields through a `briefParser` adapter: stub = simple rules; real = an LLM call (use the latest Claude model).

## Where
- `src/live/producer.tsx` (`NewBrief`), new route and adapter in `apps/api/src`.

## Tests to write first
- API: "Lookbook for Lumen Skin on 17 December in Mumbai, budget 1.5 lakh, need studio, photographer and makeup" fills every field correctly with the stub.

## Done when
- The tests above pass, written before the code (red, then green).
- `npm test`, `npx tsc --noEmit -p .`, `npm run audit:ui` and `npm run build` pass.
- The demo seed (`apps/api/src/seed.ts`) shows the feature, if it has a screen.
- The ticket is ticked in `docs/tickets/README.md`, in the same pull request.

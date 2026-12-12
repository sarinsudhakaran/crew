# T15 · Platform: durable jobs, webhook intake, OTP rate limit

**Stories:** FND-6, AUTH-1 (see `docs/features.md`) · **Size:** M · **Depends on:** —

Jobs survive restarts and run once across instances. Escrow and NBFC webhooks are stored raw and processed once. OTP requests are rate limited.

## Acceptance
- Replace the `setInterval` in `apps/api/src/server.ts` with pg-boss (same Postgres). Keep `runDueJobs` as the job body.
- `webhooks` table (provider, event id unique, raw body, processedAt). `POST /api/webhooks/escrow` and `/nbfc` call `receiveFunds` / `acceptCredit` paths once.
- OTP start: max 3 per phone per 10 minutes and 20 per IP per hour (`@fastify/rate-limit` or a table).

## Where
- `apps/api/src/server.ts`, `apps/api/src/jobs.ts`, new `apps/api/src/routes/webhooks.ts`, `apps/api/src/routes/auth.ts`.

## Tests to write first
- API: the same webhook posted twice changes the escrow once.
- API: the 4th OTP request in 10 minutes → 429.

## Done when
- The tests above pass, written before the code (red, then green).
- `npm test`, `npx tsc --noEmit -p .`, `npm run audit:ui` and `npm run build` pass.
- The demo seed (`apps/api/src/seed.ts`) shows the feature, if it has a screen.
- The ticket is ticked in `docs/tickets/README.md`, in the same pull request.

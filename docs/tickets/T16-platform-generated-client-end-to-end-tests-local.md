# T16 · Platform: generated client, end-to-end tests, local stack

**Stories:** FND-7, FND-8, FND-2 (see `docs/features.md`) · **Size:** M · **Depends on:** —

The web client's types come from the API's zod schemas, so a schema change breaks the web build. CI also runs browser end-to-end tests. `docker compose up` + `npm run db:reset` gives the seeded dataset.

## Acceptance
- Export request/response zod schemas from the API routes; generate types (zod-to-ts or an OpenAPI generator) into `src/live/api.gen.ts`; replace hand-written types in `src/live/api.ts`.
- Playwright: one test per role (producer brief → contract; supplier sign; brand fund; ops release) against the built app with `OTP_FIXED_CODE`. Add to `.github/workflows/ci.yml`.
- `docker-compose.yml` with Postgres (and MinIO if T02 used S3); `db:reset` script.

## Where
- `apps/api/src/routes/*`, `src/live/api.ts`, `.github/workflows/ci.yml`, new `e2e/`.

## Tests to write first
- CI green with the e2e job.
- Changing a response field name fails `tsc`.

## Done when
- The tests above pass, written before the code (red, then green).
- `npm test`, `npx tsc --noEmit -p .`, `npm run audit:ui` and `npm run build` pass.
- The demo seed (`apps/api/src/seed.ts`) shows the feature, if it has a screen.
- The ticket is ticked in `docs/tickets/README.md`, in the same pull request.

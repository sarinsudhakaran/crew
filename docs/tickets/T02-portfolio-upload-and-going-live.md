# T02 · Portfolio upload and going live

**Stories:** SUP-3, SUP-4, OPS-1 (see `docs/features.md`) · **Size:** M · **Depends on:** T01

Suppliers upload portfolio images; the profile goes live only with 5+ images and ops approval. Ops can reject with a reason the supplier sees.

## Acceptance
- Upload screen shows "N more images needed" until there are 5.
- Images are stored through a new `storage` adapter (interface + local-disk stub under `apps/api/.data/uploads`; S3/MinIO shape). Max 10 MB, JPEG/PNG/WebP only.
- Ops queue (`/app/ops`, "Profiles to review") shows thumbnails; Approve is disabled below 5 images.
- Reject needs a reason; the supplier sees it on their home screen and can fix and resubmit.

## Where
- New `apps/api/src/adapters/storage.ts`; `portfolio_images` table; `@fastify/multipart` for upload; serve images at `/api/files/:id`.
- `apps/api/src/routes/money.ts` ops section: `POST /ops/suppliers/:id/reject {reason}`; approve checks image count.
- `src/live/supplier.tsx`, `src/live/ops.tsx`.

## Tests to write first
- API: approve with 4 images → 409; with 5 → live.
- API: reject stores the reason; `GET /supplier` returns it; resubmit clears it.
- API: a 12 MB file or a PDF is refused.

## Done when
- The tests above pass, written before the code (red, then green).
- `npm test`, `npx tsc --noEmit -p .`, `npm run audit:ui` and `npm run build` pass.
- The demo seed (`apps/api/src/seed.ts`) shows the feature, if it has a screen.
- The ticket is ticked in `docs/tickets/README.md`, in the same pull request.

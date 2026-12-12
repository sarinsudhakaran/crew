# Crew v1 build: full flow on stubs

Each epic: API tests at the HTTP seam → screens → demo seed → commit → deploy to Railway.

## Done
- [x] Foundations: shared money/matching/state machines, Postgres, migrations, deploy
- [x] AUTH-1 login, logout, demo accounts
- [x] AGY-1 agency sign-up
- [x] BRF-2/3/4 brief → matched crew, Your shoots

## Epic A: suppliers and contracts
- [x] Supplier accounts: demo supplier logins linked to seeded suppliers; supplier sign-up (under review)
- [x] SUP-5 PAN and bank check (KYC stub, magic failures)
- [x] CON-1 send contract: one line per pick with fee, GST, payment stage
- [x] CON-2/3/4 booking requests: supplier sees own line, signs (KYC needed) or declines
- [x] CON-5 signing progress; all signed → shoot signed
- [x] Screens: supplier home (bookings), booking detail, KYC form; producer contract status

## Epic B: funding
- [x] FUN-1 request funding → brand link + escrow virtual account (stub)
- [x] FUN-2/3 brand page: lines, total, accept terms, pay by bank transfer
- [x] FUN-4 escrow credit (stub control) → funded, shares secured
- [x] FUN-5/6 pay later: credit application, NBFC decision and offer (stub), accept → funded
- [x] Screens: brand funding page; producer and supplier "secured" states

## Epic C: shoot day
- [x] DAY-1 start shoot day (date guard; demo clock override)
- [x] DAY-2 supplier check-in
- [x] DAY-5 wrap: queue shares for checked-in suppliers, refund no-shows

## Epic D: delivery and approval
- [x] DEL-1 photographer sends images (link + count), 3-day timer
- [x] DEL-2/3 brand approves or asks for changes (2 rounds)
- [x] DEL-4 auto-approve job
- [x] Screens: brand review page

## Epic E: release and payout
- [x] Ops login, release queue with evidence, approve or hold
- [x] PAY-3/4 payout speed, payout (escrow stub), UTR
- [x] PAY-5 failed payout and retry
- [x] PAY-6 money home; shoot completes when all shares settle

## Epic F: the rest of P0
- [x] RAT-1/2/3 ratings, payment score, rebook
- [x] EDG-1/2/3/4 cancellations (72h rule), disputes, unfunded alert
- [x] OPS-1 profile review, OPS-4 shoot timeline, OPS-6 audit log
- [x] TAX-1/2 TDS and GST TCS on payouts, platform fee invoice
- [x] NTF-2 in-app inbox

## Epic G: hardening
- [x] EDG-2 disputes: brand or supplier raises, payouts hold, ops decides
- [x] NTF-1 WhatsApp/SMS copy of every inbox message (outbox, log adapter until a vendor is chosen)
- [x] CI: type check, tests, UI audit, build

## Review
- Whole flow runs end to end on stubs: brief → match → contract → sign → fund (bank or pay later) → shoot day → wrap → images → approve → release → payout → complete → rate → rebook.
- Real vendors still to plug in behind the adapters: OTP SMS, KYC, e-sign, escrow bank, NBFC, payouts, WhatsApp.
- Before real users: remove OTP_FIXED_CODE (also turns off demo bank controls); move money data to an India-region host.

## Remaining v1 work
Moved to `docs/tickets/` (17 tickets, one per session). The earlier "all done" ticks above cover the end-to-end flow on stubs, not every acceptance line in `docs/features.md`.

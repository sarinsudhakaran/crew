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
- [ ] FUN-1 request funding → brand link + escrow virtual account (stub)
- [ ] FUN-2/3 brand page: lines, total, accept terms, pay by bank transfer
- [ ] FUN-4 escrow credit (stub control) → funded, shares secured
- [ ] FUN-5/6 pay later: credit application, NBFC decision and offer (stub), accept → funded
- [ ] Screens: brand funding page; producer and supplier "secured" states

## Epic C: shoot day
- [ ] DAY-1 start shoot day (date guard; demo clock override)
- [ ] DAY-2 supplier check-in
- [ ] DAY-5 wrap: queue shares for checked-in suppliers, refund no-shows

## Epic D: delivery and approval
- [ ] DEL-1 photographer sends images (link + count), 3-day timer
- [ ] DEL-2/3 brand approves or asks for changes (2 rounds)
- [ ] DEL-4 auto-approve job
- [ ] Screens: brand review page

## Epic E: release and payout
- [ ] Ops login, release queue with evidence, approve or hold
- [ ] PAY-3/4 payout speed, payout (escrow stub), UTR
- [ ] PAY-5 failed payout and retry
- [ ] PAY-6 money home; shoot completes when all shares settle

## Epic F: the rest of P0
- [ ] RAT-1/2/3 ratings, payment score, rebook
- [ ] EDG-1/2/3/4 cancellations (72h rule), disputes, unfunded alert
- [ ] OPS-1 profile review, OPS-4 shoot timeline, OPS-6 audit log
- [ ] TAX-1/2 TDS and GST TCS on payouts, platform fee invoice
- [ ] NTF-2 in-app inbox

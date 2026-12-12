# Crew PRD

Dec 11, 2026 · @Vignesh

Product requirements for the creative production case study, built from the Crew prototype. Crew lets an agency producer run a brand shoot without fronting cash. The producer enters the brief once, gets a matched crew and sends one contract. The brand's money sits in an escrow account that Crew does not control, and each supplier is paid when their stage is done. Every source is in the Sources tab. Screens for every flow are in Wireframes.

## Problem

India has 2–2.5 million active creators (BCG, 2025), and creators influence $350–400 billion of consumer spending a year, heading past $1 trillion by 2030. Brands need professional content more often, and every piece needs a shoot.

A brand (for example a skincare label launching a product) hires an agency or a freelance producer. The producer then assembles a crew of 5 or more independent suppliers: a studio, a photographer, makeup and hair, gear and lighting, and assistants. Each supplier is found, priced, booked and paid separately, mostly over WhatsApp, calls and bank transfers.

### What goes wrong, by stakeholder

| Who | Pain today | Cost to them |
| --- | --- | --- |
| Producer (agency) | Books 5+ suppliers over WhatsApp and calls, and pays them before the brand pays | Days of work per shoot; cash locked up for weeks |
| Supplier | Hard to find clients; no written contract; chases payment | Idle dates; late or lost pay |
| Brand | Several invoices, no view of who is booked, approvals by email | Admin work; no single record |

### Root cause: three gaps

1. **Coordination gap.** No one place shows who is free, what they cost and who is booked. Every shoot is assembled from scratch.
2. **Money gap.** Brands pay late, suppliers want to be paid on the day, and the producer fills the gap with its own cash.
3. **Trust gap.** There is no shared contract, payment record or reputation. Neither side can see whether the other pays or delivers on time.

### Problem statement

**Producers who run brand shoots in India must coordinate 5 or more independent suppliers and pay them before the brand pays the producer. Producers carry the cash risk and the admin, and suppliers chase their own payments. As a result, good crews are hard to assemble, slow to pay and rarely rebooked as a unit.**

### Why not another listing platform

The case study warns against building a listing platform by default. A listing fixes only coordination: the producer would still front cash and suppliers would still chase pay. Crew starts from the money gap and builds matching around it, because guaranteed, on-time pay is what brings people back.

## Solution overview

Crew closes the three gaps in one flow:

| Gap | What Crew does |
| --- | --- |
| Coordination | The producer enters the brief once, by voice or text. Crew matches a full crew that is free on the date and fits the budget, and sends one contract to everyone |
| Money | The brand pays now or pays later through an NBFC. The money is held and released to each supplier at their stage. The producer never fronts cash |
| Trust | One contract, check-ins, approvals and payment records that everyone sees. Ratings and payment scores carry to the next shoot, and a good crew is rebooked in one tap |

## Goals and success metrics

**North star:** shoots completed in a month where every supplier was paid on schedule.

| Metric | Definition | Pilot target |
| --- | --- | --- |
| On-time supplier pay | Payouts released on or before the contract date | 95% |
| Cash fronted | Shoots where the producer paid any supplier itself | Under 10% |
| Brief to signed crew | Median time from brief to last signature | Under 24 hours |
| Funded in time | Shoots funded 48 hours before shoot day | 90% |
| Rebook rate | Producers who rebook 3+ of the same suppliers in 90 days | 30% |
| Credit default | Credit not repaid 30 days after the due date | Under 2% |

## Scope

| In scope for v1 | Out of scope for v1 |
| --- | --- |
| One-day brand photo shoots in Mumbai | Video, multi-day, travel shoots; other cities |
| Five roles: studio, photographer, makeup and hair, gear, assistants | Models, stylists, set design, permits |
| Agencies and freelance producers as buyers | Brands and creators booking directly |
| Brief, matching, one contract, e-signature | Calendar sync; an open marketplace |
| Funding by prepay, part advance or NBFC pay-later | Agency credit; supplier early payout |
| Stage-based release, cancellations, disputes | Cards as the default payment method |
| Ratings, payment scores, one-tap rebooking; ops console | Promoted listings and ads |

## Target users

**Beachhead:** small agencies (2–20 people) and freelance producers in Mumbai who run brand photo shoots of ₹50,000 to ₹5 lakh. They shoot every month, feel both the money and the coordination gap, and bring their regular crew with them. Suppliers follow the buyers. Brands join through the producer's link.

## Accounts and login profiles

Every person logs in with their phone number and a one-time code. Organisations (agencies, studios, rental houses, brands) are accounts with members, so a team shares shoots and money records.

| Actor | Logs in with | Checked before money moves | Roles inside the account |
| --- | --- | --- | --- |
| Agency and its producers | Phone OTP; work email | GSTIN or PAN, before the first contract | Owner, producer, finance (sees money only) |
| Supplier (person or business) | Phone OTP | PAN and bank account, before the first signature; GSTIN for businesses | Owner and members; any member can check in |
| Brand | A secure link per shoot; an account only for credit | Company KYB by the NBFC, for credit only | Approver, finance |
| Crew ops | Company single sign-on with two-factor login | Hiring | Release approver; every decision is logged |
| NBFC partner | API only, no login | Partnership agreement | None |

## Onboarding

Onboarding asks only for what the next step needs. Money checks (PAN, bank, GSTIN) wait until the first contract, so a new user is useful in minutes. Onboarding is one centred column on every screen size.

### Supplier

Five steps: sign up, pick a role, your work, portfolio, review. Step 3 changes with the role and asks only what a producer needs to choose that supplier.

| Role | Step 3 asks | Ops checks before going live |
| --- | --- | --- |
| Photographer | Day rate, camera and lenses, lighting owned, styles | 5+ portfolio images |
| Makeup and hair | Day rate, looks (editorial, bridal), skin tones worked with, hair styling | 5+ portfolio images |
| Studio (business) | Address and map pin, floor size, hourly rate, makeup room, parking, power backup | Site photos and address |
| Gear rental (business) | Item list (upload), delivery radius, deposit rules | Item list and a sample invoice |
| Assistants | Solo or pair, skills (lighting, digi-tech), day rate per person | 2 references from producers |

A business (studio or rental house) also invites its staff; any member can check in for it.

**Acceptance criteria**

- [ ] Sign-up, role, city, rate and kit take under 2 minutes, with no documents.
- [ ] A profile goes live only with 5+ portfolio images and ops approval within 1 working day.
- [ ] PAN and bank checks are asked for at the first booking; a failed check says what to fix.

### Agency

| Profile | Steps |
| --- | --- |
| Owner (first member) | Phone and OTP, work email → agency name, city, typical shoot budget → bring your crew (WhatsApp invites) → first brief |
| Producer, invited | Opens the owner's link → phone and OTP → lands in the agency's shoots with the producer role |
| Finance, invited | Same as producer, but sees only money screens: funding, payouts, invoices |

**Acceptance criteria**

- [ ] A producer sees a matched crew after phone, OTP, email, agency name and city.
- [ ] The WhatsApp invite link opens supplier sign-up with the agency already tagged.
- [ ] GSTIN or PAN and billing address are checked once, before the first contract.

### Brand

| Profile | Steps |
| --- | --- |
| Approver (brand or marketing manager) | No sign-up. Opens the shoot link, confirms name and role once, then reviews and approves |
| Finance lead, pay now | No sign-up. Opens the funding link and pays the shoot's virtual account |
| Finance lead, pay later | Creates the brand account: company details and consent → NBFC decision in 1 working day → accepts the limit. Later shoots show the limit left |

**Acceptance criteria**

- [ ] Pay now never asks the brand for an account or documents.
- [ ] The credit application asks only for company name, GSTIN, company PAN, finance contact and consent.
- [ ] The brand sees the NBFC's name, limit, APR and terms before accepting.
- [ ] A declined brand can still pay now or pay part in advance.

### Seeding supply

- The first 3 pilot agencies each bring 10–15 regular suppliers through "bring your crew". That gives 30–45 vetted suppliers before any public sign-up.
- Crew ops adds 10 studios and 5 gear rental houses in Mumbai by hand, so every brief can be matched for those roles.

## Key flows

Phone and laptop wireframes for each flow are in Wireframes.

### 1. Brief and matching

1. Riya speaks or types the brief. The app pulls out brand, date, city, budget and the roles needed.
2. For each role it picks the best-ranked free supplier (rating × 20 + jobs capped at 60 ÷ 2 − fee ÷ 1,000) and swaps in cheaper ones if the crew is over budget.
3. Riya accepts, or changes picks by hand.

**Acceptance criteria**

- [ ] A spoken or typed brief fills brand, idea, date, city, budget and roles, and each can be edited.
- [ ] Only verified suppliers in the city and free on the date are matched.
- [ ] The matched total is within budget; if no crew fits, the app shows the cheapest crew and the gap.
- [ ] Roles marked "I already have this" get no match and add nothing to the total.

### 2. Contract and signing

1. Riya sends one contract that covers every supplier.
2. Each supplier gets a booking request: scope, pay, when they are paid, cancellation terms, and the agency's payment score.
3. Each supplier accepts and signs.
4. When the last supplier signs, "Request advance" unlocks for Riya.

**Acceptance criteria**

- [ ] Each supplier sees only their own scope, fee, tax, payment stage and terms, plus the agency's payment score.
- [ ] A supplier cannot sign until their PAN and bank checks pass.
- [ ] "Request advance" stays off until every supplier has signed, and shows how many are left.
- [ ] Every signature is stored with its time and the signer's verified phone number.

### 3. Funding

1. Riya sends the brand a payment link.
2. The brand sees the contract and the total, accepts the terms, and picks Pay now or Pay later (30, 60 or 90 days through an NBFC, with the interest shown before it accepts).
3. The escrow account receives the payment and holds one share per supplier, plus Crew's fee.
4. Every supplier's app changes to "Your share is secured".

**Acceptance criteria**

- [ ] The link opens without an account and shows every line and the total.
- [ ] Pay now shows an account number, IFSC and amount that belong to this shoot only.
- [ ] When the exact amount lands, the shoot shows "Funded" within 5 minutes and every supplier sees "Your share is secured".
- [ ] Pay later shows the key fact statement before the brand accepts; the shoot is funded only when the NBFC's money lands.

### 4. Shoot day

1. Riya starts shoot day. Each supplier checks in at the studio.
2. If the brand asks for an extra look, Riya approves it. The affected contracts update and the brand tops up escrow.
3. At wrap, the studio, gear, makeup and assistant shares are released.

**Acceptance criteria**

- [ ] Shoot day starts only on the shoot date and only when the shoot is funded.
- [ ] Check-in works near the studio from 60 minutes before call time; 30 minutes late alerts the producer and ops.
- [ ] Before approving an extra look, the producer sees each supplier's extra pay and the brand's top-up.
- [ ] "Wrap the shoot" sends shares to the ops approver only for suppliers who checked in.

### 5. Delivery and approval

1. The photographer uploads the images (a link) and sends them to the brand.
2. The brand approves all of them, or asks for changes with a note. Changes go back to the photographer.
3. If the brand does nothing for 3 days, the images are approved automatically.
4. On approval, the photographer's share is released.

**Acceptance criteria**

- [ ] The payout screen shows the amount after TDS and TCS, the bank's last 4 digits, and both speeds with the exact fee.
- [ ] A failed payout says why, lets the supplier fix the bank details, and keeps the money held.

### 6. Payout

1. A released share goes to the supplier's bank.
2. The supplier picks standard (in the bank within 2 days, free) or same day (2% fee).

**Acceptance criteria**

- [ ] The payout screen shows the amount after TDS and TCS, the bank account (last 4 digits), and both speeds with the exact fee.
- [ ] Standard payout reaches the bank within 2 working days of release. Same-day payout reaches it the same day when chosen before 4 pm.
- [ ] When a payout fails, the supplier is told the reason and can fix the bank details. The money stays held.
- [ ] Every payout shows a reference number the supplier can quote to their bank.

### 7. Rating and rebooking

1. Riya rates each supplier with stars and a note. Ratings build each supplier's profile.
2. On "Shoot complete", Riya can rebook the same crew. The app starts a new brief with the same picks, all checked as free on the new date.

**Acceptance criteria**

- [ ] The producer rates each supplier once, up to 14 days after approval.
- [ ] "Rebook this crew" checks every pick against the new date and offers a one-tap swap for anyone busy.
- [ ] "You fronted" counts every payment the producer made from its own account.

## Payments

The brand makes one payment into the shoot's escrow account. The escrow holds one share per supplier, and a Crew ops approver releases each share once its stage is met.

**Release approval.** Each trigger (check-in and wrap, brand approval, the 3-day timer, a cancellation) puts the release in the approver's queue with its evidence: contract line, check-in time, delivery and approval. The approver checks it and approves, the same working day. The approver can hold a release, but cannot pay outside the contract rules; an exception needs a second person and a written reason. Every decision is logged. One approver covers the pilot, about 60 releases for 10 shoots.

| Who | Gets | Sent for approval when | Held or refunded if |
| --- | --- | --- | --- |
| Studio | Fee + GST | At wrap, after check-in | No check-in: refunded to the brand |
| Gear rental | Fee + GST | At wrap, after check-in | No check-in: refunded to the brand |
| Makeup and hair | Fee | At wrap, after check-in | No check-in: refunded to the brand |
| Assistants | Fee, split per person | At wrap, after each person checks in | No check-in: that person's share is refunded |
| Photographer | Fee + GST | When the brand approves, or 3 days after delivery with no reply | Change request restarts the 3 days; a dispute holds it until ops rules |
| Any supplier, extra look | Extra fee agreed on set | With that supplier's own release, once the brand's top-up lands | No top-up: the extra is not owed by Crew |
| Agency | Its own fee line in the contract | With the photographer, on approval | A dispute holds it |
| Crew | 5% platform fee + GST | At wrap | Refunded if the brand cancels 72+ hours before |
| Government | 0.1% TDS; 0.5% TCS for GST-registered suppliers | Kept back from every release; filed monthly | — |
| NBFC (pay later only) | The brand's repayment with interest | The brand pays the NBFC directly on the due date | Late repayment is the NBFC's risk; suppliers are already paid |

If the brand cancels inside 72 hours, each supplier is paid 50% of their fee at cancellation and the rest is refunded. Every release goes to the supplier's bank by IMPS, and the supplier picks standard (free, within 2 working days) or same-day (2% fee).

The prototype's default crew for a ₹1,50,000 budget:

| Line | Amount (₹) |
| --- | --- |
| Supplier fees (studio 28,000, photographer 48,000, makeup 16,000, gear 14,000, assistants 8,000) | 1,14,000 |
| GST on fees (studio, photographer and gear only) | 16,200 |
| Crew platform fee (5% of fees) | 5,700 |
| GST on the platform fee | 1,026 |
| **Brand pays** | **1,36,926** |

## How the money is held

Crew never holds the money, so it needs no payment licence. Each shoot gets its own virtual account in a bank escrow run by a trustee. The brand, or the NBFC, pays in once by bank transfer. Crew's ops approver sends each release instruction, and the trustee checks it against the escrow agreement before it pays the supplier.

| Option | Verdict |
| --- | --- |
| Crew holds the money in its own account | Not allowed: holding others' money needs an RBI payment aggregator licence |
| Split through a payment aggregator | Works, but gateway fees are about ₹3,600 a shoot and eligibility rules are strict |
| Trustee bank escrow | **Chosen.** No licence, about ₹50 a shoot by bank transfer, and NBFC money lands in the same account |

In the first pilot shoots, before the escrow is live, the brand, or the NBFC on its behalf, pays each supplier directly and Crew tracks the proof.

## Pay later (NBFC credit)

Pay later is live from the first pilot shoot, because brands often pay on 45 to 90 day terms, so many will not fund escrow before the shoot. A partner NBFC pays into escrow instead, and the brand repays the NBFC later. Suppliers see no difference.

The NBFC sets each brand's rate; Crew only shows the offer. Example at 18% a year, simple interest, no fees, on the ₹1,36,926 shoot:

| Option | Pay on | Interest (₹) | Total the brand pays (₹) |
| --- | --- | --- | --- |
| Pay now, by bank transfer | Before the shoot | 0 | 1,36,926 |
| Pay later, 30 days | 30 days after funding | 2,026 | 1,38,952 |
| Pay later, 60 days | 60 days after funding | 4,052 | 1,40,978 |
| Pay later, 90 days | 90 days after funding | 6,077 | 1,43,003 |

Interest = amount × 18% × days ÷ 365. Suppliers are paid on the same schedule whichever option the brand picks.

**Rules the screen must follow (RBI digital lending):**

- Name the NBFC as the lender on the offer.
- Show a key fact statement before the brand accepts: amount, tenure, interest, annual percentage rate (APR), every fee, due date and total repayable.
- Any fee Crew earns is paid by the NBFC, or is counted in the APR the brand sees. Nothing is hidden.
- The brand repays the NBFC directly. The loan money never passes through Crew's account.

**Who earns what:** the NBFC earns the interest. Crew earns a sourcing fee from the NBFC (illustrative: 1% of the loan, about ₹1,369 on this shoot). If the brand repays late, the NBFC carries the risk, because the suppliers are already paid.

## Taxes

Crew is an e-commerce operator under both income tax and GST, so one simple deduction replaces per-role TDS.

| Tax | Rate | What Crew does |
| --- | --- | --- |
| E-commerce TDS (Income-tax Act 2025, s. 393(1), was 194-O) | 0.1% | Deducts it from each payout and files it |
| GST TCS (CGST Act, s. 52) | 0.5% | Collects it from GST-registered suppliers' payouts; files monthly |
| GST on the platform fee | 18% | Invoices the brand |

## Edge cases

The contract decides every case, and the held money makes each decision enforceable.

| Case | What happens to the money |
| --- | --- |
| Brand cancels 72+ hours before | Full refund |
| Brand cancels inside 72 hours | Each supplier gets 50% of their fee; the rest is refunded |
| Supplier drops out | Their share moves to the replacement Crew finds |
| Supplier does not check in | Their share is refunded, not paid |
| Brand asks for changes (2 rounds included) | The photographer's share stays held; the 3-day clock restarts |
| Brand disputes the work within 3 days | Held until ops rules; ops can split it |
| Brand pays short or late | The shoot stays unfunded; producer and ops alerted 48 hours before |
| A release fails | Stays held and is retried the same working day |

### What screens show

Each status shows a colour, an icon and a word, and says what to do next.

| Flow | Empty or waiting | Something goes wrong |
| --- | --- | --- |
| Onboarding | "Under review" | Under 5 images: how many more |
| 1. Brief | "Start a brief" | No one free: change the date |
| 2. Contract | Who has not signed | Decline: role open to rebook |
| 3. Funding | Amount and due date | "Unfunded"; pay later declined: pay now |
| 4. Shoot day | Check-in list | "Not checked in"; drop-out: "Replacing" |
| 5. Delivery | "Waiting for delivery" | Round 1 or 2 of 2; dispute: "Held" |
| 6. Payout | "Waiting for approval" | Held: the reason; failed: "Retrying" |
| 7. Rating | Open for 14 days | Supplier busy: "Swap 1 role" |
| Ops approver | "Nothing waiting" | Exception: second person and reason |

## Business model

Crew earns on the money it moves, not on listings. Producers and suppliers use Crew free. The brand pays a 5% platform fee in the shoot total. The NBFC pays Crew a sourcing fee on credit (1% of the loan, illustrative). Suppliers pay 2% only if they choose same-day payout.

| Line | Pay now (₹) | Pay later (₹) |
| --- | --- | --- |
| Platform fee | 5,700 | 5,700 |
| Credit sourcing fee | 0 | 1,369 |
| Collection by bank transfer | −50 | −50 |
| Payout fees (6 payouts, estimated) | −60 | −60 |
| **Contribution per shoot** | **About 5,590** | **About 6,960** |

Fixed costs: the escrow provider's monthly fee and the ops team. At 100 shoots a month, contribution is about ₹5.6–7 lakh a month.

## Risks

| Risk | Likelihood | Mitigation |
| --- | --- | --- |
| Brands refuse to fund before the shoot | High | Pay-later credit at launch; part advance |
| Producers and suppliers go direct after one shoot | Medium | Secured pay, payment scores and rebooking exist only on Crew; free for producers |
| The escrow is read as payment aggregation | Low to medium | Provider's legal opinion and Crew's lawyer before launch |
| Brand defaults on credit | Medium | The NBFC carries the risk; any Crew guarantee capped at 5% |
| A no-show ruins a shoot | Medium | Check-in alerts; ops replaces within 2 hours; no pay for no-shows |

## Future scope

- **Agency credit.** The NBFC lends to the agency against the brand's purchase order, when the brand will not fund escrow.
- **Supplier early payout.** The NBFC pays a released share the same day; this funds the 2% same-day option.
- **Usage-rights renewals.** The brief records usage (for example, 6 months on social); Crew reminds the brand before it expires.
- **Wider reach.** More roles (models, stylists, video), brands booking directly, more cities, shoot insurance and accounting export.

## Questions and answers

| Question | Answer |
| --- | --- |
| Does Crew hold the brand's money? | No. It sits in a trustee bank escrow; Crew only sends release instructions, so it needs no payment licence |
| Who approves each release? | A Crew ops approver, the same working day, against the contract rules |
| Where does the NBFC send the loan? | Into the shoot's escrow, not the brand's account. The suppliers are the end beneficiaries, which RBI's digital lending rules allow |
| Who repays the NBFC? | The brand, directly to the NBFC, on the due date it picked |
| Is pay later there from day one? | Yes, from the first pilot shoot |
| Will brands fund before the shoot? | Small brands prepay, mid-size brands pay a 30–50% advance, large brands use pay later |
| Who does the supplier invoice? | The brand, so the brand claims the GST input credit. The agency invoices only its own fee |
| How does the agency earn? | Its fee is a separate contract line, paid on approval |
| What is the payment score? | Share of payments made on time across Crew shoots in the last 12 months; "New" until 3 shoots |

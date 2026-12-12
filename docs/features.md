# Crew v1 feature backlog

The stories that make up Crew v1, grouped by epic. The product rules are in `prd.md`; how each piece is built is in `spec.md`.

**Priority.** P0: needed to run one pilot shoot end to end. P1: needed before the pilot grows past the first agencies. P2: after the pilot.

**Actors.** Producer (agency owner or producer), Finance (agency or brand finance), Supplier, Approver (brand), Ops (Crew ops), System (jobs and webhooks).

**Size.** S: under a day. M: 1–3 days. L: 3–5 days.

## Summary

| Epic | Stories | P0 | P1 | P2 |
|---|---|---|---|---|
| FND Foundation | 8 | 8 | 0 | 0 |
| AUTH Accounts and login | 6 | 5 | 1 | 0 |
| SUP Supplier onboarding | 7 | 6 | 1 | 0 |
| AGY Agency onboarding | 4 | 3 | 1 | 0 |
| BRF Brief and matching | 7 | 6 | 1 | 0 |
| CON Contract and signing | 6 | 6 | 0 | 0 |
| FUN Funding and pay later | 8 | 6 | 2 | 0 |
| DAY Shoot day | 5 | 5 | 0 | 0 |
| DEL Delivery and approval | 5 | 5 | 0 | 0 |
| PAY Release and payout | 7 | 6 | 1 | 0 |
| RAT Rating and rebooking | 4 | 3 | 1 | 0 |
| OPS Ops console | 7 | 6 | 1 | 0 |
| EDG Cancellations and disputes | 5 | 4 | 1 | 0 |
| TAX Taxes and invoices | 4 | 2 | 2 | 0 |
| NTF Notifications | 3 | 2 | 1 | 0 |
| **Total** | **86** | **73** | **13** | **0** |

Build order: FND → AUTH → SUP and AGY → BRF → CON → FUN → DAY → DEL → PAY → OPS → RAT → EDG → TAX and NTF. Each epic ends in a working screen on stubs.

## FND Foundation

| ID | Story | Size | P | Acceptance criteria |
|---|---|---|---|---|
| FND-1 | Monorepo with `apps/web`, `apps/api`, `packages/shared` | M | P0 | `npm run dev` starts web, api and worker; the current prototype still runs |
| FND-2 | Postgres and MinIO in Docker, Drizzle migrations, seed script | M | P0 | `docker compose up` then `npm run db:reset` gives a seeded Mumbai dataset: 3 agencies, 45 suppliers, 10 studios, 5 gear houses |
| FND-3 | Money, tax and matching maths in `packages/shared` | M | P0 | Unit tests reproduce every PRD money table to the rupee |
| FND-4 | State machines for shoot, share and payout | M | P0 | Only legal transitions pass; each writes an audit event |
| FND-5 | Adapter interfaces and stubs (otp, kyc, esign, escrow, nbfc, storage, messaging) | L | P0 | Each stub has magic values that force every failure path |
| FND-6 | Job runner (pg-boss) and webhook intake (store raw, process once) | M | P0 | A replayed webhook changes nothing |
| FND-7 | Typed API client in web, generated from the Zod schemas | S | P0 | A schema change breaks the web build until the screen is fixed |
| FND-8 | CI: types, unit, API, end-to-end, UI audit | M | P0 | Every pull request runs all five |

## AUTH Accounts and login

| ID | Story | Actor | Size | P | Acceptance criteria |
|---|---|---|---|---|---|
| AUTH-1 | Log in with phone and one-time code | All but Ops | M | P0 | 6-digit code, 10-minute expiry, 5 tries, rate limit; session cookie lasts 30 days |
| AUTH-2 | Organisations with members and roles | Producer, Supplier | M | P0 | Owner, producer, finance for agencies; owner and member for supplier businesses |
| AUTH-3 | Invite by link (WhatsApp share) | Producer, Supplier | S | P0 | The link opens sign-up with the organisation and role already set |
| AUTH-4 | Brand access by per-shoot link | Approver, Finance | S | P0 | No account; the link opens only its shoot; ops can revoke it |
| AUTH-5 | Ops login with single sign-on and two-factor | Ops | M | P0 | Dev stub logs in a fixed ops user; every ops session is logged |
| AUTH-6 | Switch between organisations | All | S | P1 | A person in two organisations picks one; the screen says which |

## SUP Supplier onboarding

| ID | Story | Actor | Size | P | Acceptance criteria |
|---|---|---|---|---|---|
| SUP-1 | Five-step sign-up: sign up, role, your work, portfolio, review | Supplier | M | P0 | Sign-up, role, city, rate and kit take under 2 minutes, with no documents |
| SUP-2 | Step 3 by role (photographer, makeup and hair, studio, gear, assistants) | Supplier | L | P0 | Each role asks only the fields in the PRD table |
| SUP-3 | Portfolio upload | Supplier | M | P0 | Shows how many more images are needed until there are 5 |
| SUP-4 | "Under review" state and ops approval | Supplier, Ops | S | P0 | Goes live only with 5+ images and ops approval; ops decides within 1 working day |
| SUP-5 | PAN and bank check at first booking | Supplier | M | P0 | Asked only when the first booking arrives; a failed check says what to fix |
| SUP-6 | Business invites staff; any member can check in | Supplier | S | P0 | Members see the business's shoots and can check in |
| SUP-7 | Block dates I am not free | Supplier | S | P1 | Blocked dates are never matched |

## AGY Agency onboarding

| ID | Story | Actor | Size | P | Acceptance criteria |
|---|---|---|---|---|---|
| AGY-1 | Owner sign-up: phone, OTP, work email, agency name, city, typical budget | Producer | S | P0 | Lands on "Start a brief" after these fields only |
| AGY-2 | "Bring your crew" WhatsApp invites | Producer | S | P0 | Invited suppliers sign up with the agency already tagged |
| AGY-3 | GSTIN or PAN and billing address before the first contract | Producer | S | P0 | Checked once; "Send contract" stays off until it passes |
| AGY-4 | Finance member sees money screens only | Finance | S | P1 | Funding, payouts and invoices; no briefs or contracts |

## BRF Brief and matching

| ID | Story | Actor | Size | P | Acceptance criteria |
|---|---|---|---|---|---|
| BRF-1 | Speak or type the brief | Producer | M | P0 | Fills brand, idea, date, city, budget and roles; each field can be edited |
| BRF-2 | Mark roles "I already have this" | Producer | S | P0 | That role gets no match and adds nothing to the total |
| BRF-3 | Matched crew within budget | Producer | M | P0 | Only verified, live suppliers in the city and free on the date; total within budget |
| BRF-4 | No crew fits | Producer | S | P0 | Shows the cheapest crew and the gap; "No one free" suggests changing the date |
| BRF-5 | Swap a pick by hand | Producer | S | P0 | Alternates show fee, rating, jobs and payment score; the total updates |
| BRF-6 | Supplier profile view | Producer | S | P0 | Portfolio, rates, kit, rating with count, jobs done |
| BRF-7 | LLM brief extraction | System | M | P1 | Same fields as BRF-1; falls back to rules on failure |

## CON Contract and signing

| ID | Story | Actor | Size | P | Acceptance criteria |
|---|---|---|---|---|---|
| CON-1 | Send one contract to every supplier | Producer | M | P0 | One contract, one line per supplier; PDF stored |
| CON-2 | Booking request | Supplier | M | P0 | Shows only their scope, fee, tax, payment stage, cancellation terms and the agency's payment score |
| CON-3 | Sign | Supplier | S | P0 | Blocked until PAN and bank checks pass; stores time and verified phone |
| CON-4 | Decline | Supplier | S | P0 | The role reopens for the producer to swap |
| CON-5 | Signing progress | Producer | S | P0 | Shows who has not signed; "Request advance" stays off and says how many are left |
| CON-6 | Contract version on change | System | S | P0 | A swap or an extra look creates a new version; affected suppliers re-sign their line only |

## FUN Funding and pay later

| ID | Story | Actor | Size | P | Acceptance criteria |
|---|---|---|---|---|---|
| FUN-1 | Send the brand a payment link | Producer | S | P0 | Unlocks when every supplier has signed |
| FUN-2 | Brand funding page | Finance | M | P0 | Opens without an account; shows every line and the total; brand accepts the terms |
| FUN-3 | Pay now by bank transfer | Finance | M | P0 | A virtual account number, IFSC and amount for this shoot only |
| FUN-4 | Funded | System | M | P0 | When the exact amount lands, "Funded" within 5 minutes; every supplier sees "Your share is secured" |
| FUN-5 | Pay later: credit application | Finance | M | P0 | Asks only company name, GSTIN, company PAN, finance contact and consent; decision in 1 working day |
| FUN-6 | Pay later: offer and key fact statement | Finance | M | P0 | Names the NBFC; shows amount, 30/60/90-day tenure, interest, APR, fees, due date and total before accepting; funded only when the NBFC's money lands |
| FUN-7 | Declined brand falls back | Finance | S | P1 | Can still pay now or pay part in advance |
| FUN-8 | Part advance | Finance, Producer | M | P1 | Rules in `spec.md` open question 2 |

## DAY Shoot day

| ID | Story | Actor | Size | P | Acceptance criteria |
|---|---|---|---|---|---|
| DAY-1 | Start shoot day | Producer | S | P0 | Only on the shoot date and only when funded |
| DAY-2 | Check in | Supplier | M | P0 | Within 300 m of the studio pin, from 60 minutes before call time; assistants check in one by one |
| DAY-3 | Late alert | System | S | P0 | 30 minutes after call time, alerts the producer and ops; the list shows "Not checked in" |
| DAY-4 | Extra look | Producer, Approver | M | P0 | Producer sees each supplier's extra pay and the brand's top-up before approving; contracts update; the brand tops up escrow |
| DAY-5 | Wrap the shoot | Producer | S | P0 | Queues shares for suppliers who checked in; no-show shares are marked for refund |

## DEL Delivery and approval

| ID | Story | Actor | Size | P | Acceptance criteria |
|---|---|---|---|---|---|
| DEL-1 | Send images | Supplier (photographer) | S | P0 | A link and an image count; starts the 3-day timer |
| DEL-2 | Approve all | Approver | S | P0 | Queues the photographer and agency shares |
| DEL-3 | Ask for changes | Approver | S | P0 | Needs a note; round 1 or 2 of 2; restarts the 3-day timer |
| DEL-4 | Auto-approve after 3 days | System | S | P0 | Countdown shown to everyone; approves and queues the shares at zero |
| DEL-5 | Waiting states | All | S | P0 | "Waiting for delivery", the round number, and "Held" during a dispute |

## PAY Release and payout

| ID | Story | Actor | Size | P | Acceptance criteria |
|---|---|---|---|---|---|
| PAY-1 | Release queue with evidence | Ops | M | P0 | Each item shows contract line, check-in time, delivery and approval; approve or hold the same working day |
| PAY-2 | Release instruction to the escrow bank | System | M | P0 | Sent only for approved releases within the contract line |
| PAY-3 | Choose payout speed | Supplier | S | P0 | Amount after TDS and GST TCS, bank last 4 digits, standard (free, 2 working days) or same day (2% fee, before 4 pm) |
| PAY-4 | Payout status and reference | Supplier | S | P0 | "Waiting for approval", "Paying", "Paid" with the UTR in groups of 4 |
| PAY-5 | Failed payout | Supplier, System | M | P0 | Says why; supplier fixes bank details; money stays held; retried the same working day |
| PAY-6 | Money home | Producer, Supplier, Finance | M | P0 | Held, paid this month, waiting approval; list of shares by state |
| PAY-7 | "You fronted" counter | Producer | S | P1 | Counts every payment the producer made from its own account |

## RAT Rating and rebooking

| ID | Story | Actor | Size | P | Acceptance criteria |
|---|---|---|---|---|---|
| RAT-1 | Rate each supplier | Producer | S | P0 | Stars and a note, once each, up to 14 days after approval |
| RAT-2 | Payment score | System | S | P0 | On-time share over 12 months; "New" until 3 shoots; shown on booking requests |
| RAT-3 | Rebook this crew | Producer | M | P0 | Starts a new brief with the same picks, checks each against the new date, offers a one-tap swap for anyone busy |
| RAT-4 | Supplier reviews on profile | Producer | S | P1 | Recent notes with stars and shoot month |

## OPS Ops console

| ID | Story | Actor | Size | P | Acceptance criteria |
|---|---|---|---|---|---|
| OPS-1 | Profile review queue | Ops | S | P0 | Approve, or reject with a reason the supplier sees |
| OPS-2 | Release approvals | Ops | M | P0 | See PAY-1; "Nothing waiting" when empty |
| OPS-3 | Exception with a second person | Ops | M | P0 | Needs a second ops user and a written reason; both logged |
| OPS-4 | Shoot timeline | Ops | M | P0 | Every event, payment and decision for one shoot, newest first |
| OPS-5 | Replace a no-show or drop-out | Ops | M | P0 | Pick a replacement; the share moves to them; the new supplier signs their line |
| OPS-6 | Audit log | Ops | S | P0 | Every ops action, who, when, why; read-only |
| OPS-7 | Stub control panel (staging only) | Ops | S | P1 | Simulate a bank credit, an NBFC decision, a failed payout |

## EDG Cancellations and disputes

| ID | Story | Actor | Size | P | Acceptance criteria |
|---|---|---|---|---|---|
| EDG-1 | Brand cancels 72+ hours before | Producer, Finance | S | P0 | Full refund, platform fee included |
| EDG-2 | Brand cancels inside 72 hours | Producer, Finance | M | P0 | Each supplier queued for 50% of their fee; the rest refunded |
| EDG-3 | Brand disputes the work within 3 days | Approver, Ops | M | P0 | Photographer and agency shares held; ops rules, and can split |
| EDG-4 | Short or late funding | System | S | P0 | Shoot stays "Unfunded"; producer and ops alerted 48 hours before |
| EDG-5 | Supplier drops out before the shoot | Supplier, Ops | S | P1 | Role shows "Replacing"; share moves to the replacement |

## TAX Taxes and invoices

| ID | Story | Actor | Size | P | Acceptance criteria |
|---|---|---|---|---|---|
| TAX-1 | TDS and GST TCS kept back on each payout | System | S | P0 | 0.1% TDS (5% with no PAN; none for individuals with PAN under ₹5 lakh a year); 0.5% GST TCS for GST-registered suppliers; both shown on the payout screen |
| TAX-2 | Platform fee invoice to the brand | System | S | P0 | 5% fee plus 18% GST, issued at funding |
| TAX-3 | Supplier invoices to the brand | System | M | P1 | Generated at release on the supplier's behalf, so the brand claims GST input credit |
| TAX-4 | Monthly TDS and GST TCS report | Ops | S | P1 | Per supplier, per month, ready to file |

## NTF Notifications

| ID | Story | Actor | Size | P | Acceptance criteria |
|---|---|---|---|---|---|
| NTF-1 | WhatsApp and SMS templates for each flow step | System | M | P0 | Booking request, signed, funded, check-in reminder, delivered, approved, paid |
| NTF-2 | In-app inbox with counts | All | S | P0 | AppShell tab badge shows unread items |
| NTF-3 | Notification preferences | All | S | P1 | Choose WhatsApp, SMS or both |

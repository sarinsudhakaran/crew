import { creditOffer, payout as payoutMaths, pct, priceShoot, settleCancellation, transition, type ShareEvent, type ShootEvent, type Tenure } from '@crew/shared'
import { randomBytes } from 'node:crypto'
import { and, asc, eq, inArray, isNull, ne } from 'drizzle-orm'
import type { EscrowBank } from './adapters/escrow'
import type { Messenger } from './adapters/messenger'
import type { Nbfc } from './adapters/nbfc'
import { shootCtx } from './contracts'
import type { Db } from './db'
import {
  contractLines, creditOffers, escrowAccounts, inboundPayments, memberships, notifications, orgs, payouts,
  shares, shootEvents, shoots, supplierKyc, supplierProfiles, users,
} from './schema'
import type { Shoot } from './shoots'

export interface MoneyDeps { db: Db; escrow: EscrowBank; nbfc: Nbfc; messenger?: Messenger; clock: () => Date; /** Demo: the shoot date counts as today. */ demoDates?: boolean }
type Fail = { ok: false; status: number; reason: string }
type Result<T = object> = ({ ok: true } & T) | Fail
const fail = (status: number, reason: string): Fail => ({ ok: false, status, reason })

const AUTO_APPROVE_MS = 3 * 24 * 3600 * 1000
const MAX_CHANGE_ROUNDS = 2
/** Call time for cancellation hours: 09:00 IST on the shoot date. */
const callTime = (date: string) => new Date(`${date}T09:00:00+05:30`)
/** Today's date in India, as YYYY-MM-DD. */
export const istDate = (d: Date) => new Date(d.getTime() + 5.5 * 3600 * 1000).toISOString().slice(0, 10)

// ── Timeline and inbox ──────────────────────────────────────────────────────

export async function logEvent(db: Db, shootId: string, e: { actorId?: string | null; actor: string; kind: string; text: string; detail?: unknown }) {
  await db.insert(shootEvents).values({ shootId, actorId: e.actorId ?? null, actor: e.actor, kind: e.kind, text: e.text, detail: e.detail ?? null })
}

/** Sends an inbox message to every member of an organisation. */
export async function notifyOrg(db: Db, orgId: string, text: string, link?: string) {
  const members = await db.select({ userId: memberships.userId }).from(memberships).where(eq(memberships.orgId, orgId))
  if (members.length) await db.insert(notifications).values(members.map((m) => ({ userId: m.userId, text, link: link ?? null })))
}

async function notifyStaff(db: Db, text: string, link?: string) {
  const staff = await db.select({ id: users.id }).from(users).where(eq(users.staff, true))
  if (staff.length) await db.insert(notifications).values(staff.map((u) => ({ userId: u.id, text, link: link ?? null })))
}

async function setState(db: Db, shoot: Shoot, event: ShootEvent, ctx = shootCtx({})) {
  const step = transition('shoot', shoot.state, event, ctx)
  if (!step.ok) return step
  await db.update(shoots).set({ state: step.to }).where(eq(shoots.id, shoot.id))
  shoot.state = step.to
  return step
}

const activeLines = (db: Db, shootId: string) =>
  db.select().from(contractLines).where(and(eq(contractLines.shootId, shootId), ne(contractLines.status, 'declined'))).orderBy(asc(contractLines.createdAt))

// ── Funding ─────────────────────────────────────────────────────────────────

/** FUN-1: fixes the contract total, opens the escrow account and makes the brand link. */
export async function requestFunding({ db, escrow }: MoneyDeps, shoot: Shoot, actorId: string): Promise<Result> {
  if (shoot.state !== 'signed') return fail(409, 'Everyone must sign before you request funding.')
  const lines = await activeLines(db, shoot.id)
  const total = priceShoot({ lines: lines.map((l) => ({ role: l.role, fee: l.fee, gstRegistered: l.gst > 0 })) }).total
  const account = await escrow.openAccount(shoot.id)
  const token = randomBytes(18).toString('base64url')
  await db.transaction(async (tx) => {
    await tx.insert(escrowAccounts).values({ shootId: shoot.id, ...account })
    await tx.update(shoots).set({ brandToken: token, contractTotal: total }).where(eq(shoots.id, shoot.id))
    await tx.insert(shares).values(lines.map((l) => ({ shootId: shoot.id, lineId: l.id, supplierOrgId: l.supplierOrgId, fee: l.fee, gst: l.gst })))
  })
  await setState(db, shoot, 'request_funding')
  await logEvent(db, shoot.id, { actorId, actor: 'Producer', kind: 'funding_requested', text: `Brand link sent. Escrow account ${account.accountNumber} opened for ₹${(total / 100).toLocaleString('en-IN')}.` })
  return { ok: true }
}

export async function shootByToken(db: Db, token: string) {
  const [shoot] = await db.select().from(shoots).where(eq(shoots.brandToken, token))
  return shoot ?? null
}

/** An escrow credit from the bank or the NBFC. Funds the shoot once the total is in; any excess is refunded. */
export async function receiveFunds(deps: MoneyDeps, shoot: Shoot, p: { source: 'bank' | 'nbfc'; amount: number; utr: string }): Promise<Result> {
  const { db } = deps
  if (shoot.state !== 'funding_requested') return fail(409, 'This shoot is not waiting for funds.')
  const [acct] = await db.select().from(escrowAccounts).where(eq(escrowAccounts.shootId, shoot.id))
  const received = acct.received + p.amount
  await db.insert(inboundPayments).values({ shootId: shoot.id, ...p })
  await db.update(escrowAccounts).set({ received }).where(eq(escrowAccounts.shootId, shoot.id))
  await logEvent(db, shoot.id, { actor: p.source === 'nbfc' ? 'Lender' : 'Brand', kind: 'payment_in', text: `₹${(p.amount / 100).toLocaleString('en-IN')} received (UTR ${p.utr}).` })
  const total = shoot.contractTotal!
  const step = await setState(db, shoot, 'funds_received', shootCtx({ contractTotal: total, escrowReceived: received }))
  if (!step.ok) return { ok: true }
  await db.update(shoots).set({ fundingMode: p.source === 'nbfc' ? 'credit' : 'bank' }).where(eq(shoots.id, shoot.id))
  await db.update(shares).set({ state: 'secured' }).where(eq(shares.shootId, shoot.id))
  await logEvent(db, shoot.id, { actor: 'Crew', kind: 'funds_received', text: 'Fully funded. Every supplier share is secured in escrow.' })
  if (received > total) {
    await refund(db, shoot.id, received - total, 'Overpayment returned to the brand.')
  }
  await notifyOrg(db, shoot.agencyId, `${shoot.brand} is funded. Every share is secured.`, `/app/shoots/${shoot.id}`)
  for (const l of await activeLines(db, shoot.id)) await notifyOrg(db, l.supplierOrgId, `${shoot.brand}: your pay is secured in escrow.`, '/app/bookings')
  return { ok: true }
}

async function refund(db: Db, shootId: string, amount: number, why: string) {
  const [acct] = await db.select().from(escrowAccounts).where(eq(escrowAccounts.shootId, shootId))
  await db.update(escrowAccounts).set({ refunded: acct.refunded + amount }).where(eq(escrowAccounts.shootId, shootId))
  await logEvent(db, shootId, { actor: 'Crew', kind: 'refund', text: `₹${(amount / 100).toLocaleString('en-IN')} refunded to the brand. ${why}` })
}

/** FUN-5/6: pay later. The NBFC decides; an approval becomes an offer the brand must accept. */
export async function applyForCredit({ db, nbfc }: MoneyDeps, shoot: Shoot, a: { gstin: string; days: Tenure }) {
  if (shoot.state !== 'funding_requested') return fail(409, 'This shoot is not waiting for funds.')
  const amount = shoot.contractTotal!
  const d = await nbfc.decide({ gstin: a.gstin, amount })
  const offer = d.approved ? creditOffer({ amount, annualRate: d.annualRate, days: a.days }) : { amount, days: a.days, interest: 0, totalRepayable: 0 }
  const [row] = await db.insert(creditOffers).values({
    shootId: shoot.id, nbfc: nbfc.name, gstin: a.gstin, status: d.approved ? 'offered' : 'declined', days: a.days,
    annualRate: d.approved ? d.annualRate : 0, amount, interest: offer.interest, totalRepayable: offer.totalRepayable,
    reason: d.approved ? null : d.reason,
  }).returning()
  await logEvent(db, shoot.id, { actor: 'Brand', kind: 'credit_applied', text: d.approved ? `Pay later offer: ${a.days} days from ${nbfc.name}.` : 'Pay later declined by the lender.' })
  return { ok: true as const, offer: row }
}

export async function acceptCredit(deps: MoneyDeps, shoot: Shoot, offerId: string): Promise<Result> {
  const [offer] = await deps.db.select().from(creditOffers).where(and(eq(creditOffers.id, offerId), eq(creditOffers.shootId, shoot.id)))
  if (!offer || offer.status !== 'offered') return fail(404, 'Offer not found.')
  await deps.db.update(creditOffers).set({ status: 'accepted' }).where(eq(creditOffers.id, offer.id))
  await logEvent(deps.db, shoot.id, { actor: 'Brand', kind: 'credit_accepted', text: `Accepted ${offer.days}-day pay later. ${offer.nbfc} pays the escrow directly.` })
  return receiveFunds(deps, shoot, { source: 'nbfc', amount: offer.amount, utr: `NBFC${randomBytes(5).toString('hex').toUpperCase()}` })
}

// ── Shoot day ───────────────────────────────────────────────────────────────

export async function startDay({ db, clock, demoDates }: MoneyDeps, shoot: Shoot, actorId: string): Promise<Result> {
  const step = await setState(db, shoot, 'start_day', shootCtx({ today: demoDates ? shoot.date : istDate(clock()), shootDate: shoot.date }))
  if (!step.ok) return fail(409, step.reason)
  await logEvent(db, shoot.id, { actorId, actor: 'Producer', kind: 'start_day', text: 'Shoot day started.' })
  return { ok: true }
}

async function shareForLine(db: Db, lineId: string) {
  const [s] = await db.select().from(shares).where(eq(shares.lineId, lineId))
  return s ?? null
}

export async function checkIn({ db, clock }: MoneyDeps, lineId: string, actorId: string): Promise<Result> {
  const share = await shareForLine(db, lineId)
  if (!share) return fail(409, 'This booking is not funded yet.')
  const [shoot] = await db.select().from(shoots).where(eq(shoots.id, share.shootId))
  if (shoot.state !== 'live') return fail(409, 'Check-in opens when the producer starts the shoot day.')
  if (share.checkedInAt) return { ok: true }
  await db.update(shares).set({ checkedInAt: clock() }).where(eq(shares.id, share.id))
  const [org] = await db.select({ name: orgs.name }).from(orgs).where(eq(orgs.id, share.supplierOrgId))
  await logEvent(db, shoot.id, { actorId, actor: org.name, kind: 'check_in', text: `${org.name} checked in.` })
  return { ok: true }
}

/** DAY-5: wrap. Checked-in wrap-stage shares are queued; anyone who did not check in is refunded. */
export async function wrap({ db }: MoneyDeps, shoot: Shoot, actorId: string): Promise<Result> {
  const step = await setState(db, shoot, 'wrap')
  if (!step.ok) return fail(409, step.reason)
  await logEvent(db, shoot.id, { actorId, actor: 'Producer', kind: 'wrap', text: 'Wrapped.' })
  const rows = await db.select({ s: shares, stage: contractLines.stage, name: orgs.name }).from(shares)
    .innerJoin(contractLines, eq(contractLines.id, shares.lineId)).innerJoin(orgs, eq(orgs.id, shares.supplierOrgId))
    .where(eq(shares.shootId, shoot.id))
  for (const { s, stage, name } of rows) {
    if (!s.checkedInAt) {
      await moveShare(db, s, 'refund')
      await refund(db, shoot.id, s.fee + s.gst, `${name} did not check in.`)
    } else if (stage === 'wrap') {
      await queueShare(db, s, 'wrap')
    }
  }
  return { ok: true }
}

async function moveShare(db: Db, s: typeof shares.$inferSelect, event: ShareEvent, extra: Partial<typeof shares.$inferInsert> = {}) {
  const step = transition('share', s.state, event, { amount: s.fee + s.gst, contractLine: Infinity })
  if (!step.ok) return step
  await db.update(shares).set({ state: step.to, ...extra }).where(eq(shares.id, s.id))
  s.state = step.to
  return step
}

async function queueShare(db: Db, s: typeof shares.$inferSelect, trigger: string) {
  await moveShare(db, s, 'queue', { trigger })
  await notifyStaff(db, 'A payout is waiting for release.', '/app/ops')
}

// ── Delivery and approval ───────────────────────────────────────────────────

export async function deliver({ db, clock }: MoneyDeps, lineId: string, actorId: string, d: { link: string; count: number }): Promise<Result> {
  const share = await shareForLine(db, lineId)
  const [line] = await db.select().from(contractLines).where(eq(contractLines.id, lineId))
  if (!share || line.stage !== 'approval') return fail(409, 'Only the photographer sends images.')
  if (share.state !== 'secured') return fail(409, 'This booking cannot send images now.')
  const [shoot] = await db.select().from(shoots).where(eq(shoots.id, share.shootId))
  const redelivery = shoot.state === 'delivered' && !!shoot.changeNote
  if (!redelivery) {
    const step = await setState(db, shoot, 'deliver')
    if (!step.ok) return fail(409, 'Images go out after the shoot wraps.')
  }
  await db.update(shoots).set({ deliveryLink: d.link, imageCount: d.count, deliveredAt: clock(), changeNote: null }).where(eq(shoots.id, shoot.id))
  await logEvent(db, shoot.id, { actorId, actor: 'Photographer', kind: 'deliver', text: `${d.count} images sent${redelivery ? ' (changes done)' : ''}. Auto-approves in 3 days.` })
  await notifyOrg(db, shoot.agencyId, `${shoot.brand}: images are ready for the brand to review.`, `/app/shoots/${shoot.id}`)
  return { ok: true }
}

export async function requestChanges({ db }: MoneyDeps, shoot: Shoot, note: string): Promise<Result> {
  if (shoot.state !== 'delivered' || shoot.changeNote) return fail(409, 'There are no new images to review.')
  if (shoot.changeRounds >= MAX_CHANGE_ROUNDS) return fail(409, 'Both change rounds are used. Approve, or raise a dispute.')
  await db.update(shoots).set({ changeRounds: shoot.changeRounds + 1, changeNote: note }).where(eq(shoots.id, shoot.id))
  await logEvent(db, shoot.id, { actor: 'Brand', kind: 'changes', text: `Changes asked (round ${shoot.changeRounds + 1} of ${MAX_CHANGE_ROUNDS}): ${note}` })
  const photo = (await activeLines(db, shoot.id)).find((l) => l.stage === 'approval')
  if (photo) await notifyOrg(db, photo.supplierOrgId, `${shoot.brand}: the brand asked for changes.`, '/app/bookings')
  return { ok: true }
}

export async function approve({ db }: MoneyDeps, shoot: Shoot, how: 'approval' | 'auto_approval' | 'ops'): Promise<Result> {
  if (shoot.changeNote) return fail(409, 'Changes are in progress.')
  if (shoot.disputedAt) return fail(409, 'A dispute is open. Crew ops will decide.')
  const step = await setState(db, shoot, 'approve')
  if (!step.ok) return fail(409, 'There are no images to approve.')
  const text = { approval: 'Brand approved the images.', auto_approval: 'Auto-approved: 3 days passed with no reply.', ops: 'Crew ops approved the images after a dispute.' }[how]
  await logEvent(db, shoot.id, { actor: how === 'approval' ? 'Brand' : how === 'ops' ? 'Crew ops' : 'Crew', kind: 'approve', text })
  const rows = await db.select({ s: shares }).from(shares).innerJoin(contractLines, eq(contractLines.id, shares.lineId))
    .where(and(eq(shares.shootId, shoot.id), eq(contractLines.stage, 'approval')))
  for (const { s } of rows) if (s.state === 'secured') await queueShare(db, s, how)
  await completeIfSettled(db, shoot)
  return { ok: true }
}

// ── Release and payout ──────────────────────────────────────────────────────

/** PAY-3/4: ops approves a queued share; the payout goes out at the supplier's chosen speed. */
export async function releaseShare(deps: MoneyDeps, shareId: string, actorId: string) {
  const { db } = deps
  const [s] = await db.select().from(shares).where(eq(shares.id, shareId))
  if (!s) return fail(404, 'Share not found.')
  const [line] = await db.select().from(contractLines).where(eq(contractLines.id, s.lineId))
  const step = transition('share', s.state, 'approve', { amount: s.fee + s.gst, contractLine: line.fee + line.gst })
  if (!step.ok) return fail(409, step.reason)
  await db.update(shares).set({ state: 'approved' }).where(eq(shares.id, s.id))
  s.state = 'approved'

  const [p] = await db.select().from(supplierProfiles).where(eq(supplierProfiles.orgId, s.supplierOrgId))
  const paidThisYear = await feesPaidThisYear(db, s.supplierOrgId, deps.clock())
  const m = payoutMaths({ fee: s.fee, gstRegistered: s.gst > 0, speed: p.payoutSpeed, individual: p.individual, panOnFile: true, paidThisYear })
  const [row] = await db.insert(payouts).values({ shareId: s.id, state: 'requested', speed: p.payoutSpeed, ...m, approvedBy: actorId }).returning()
  return sendPayout(deps, row.id)
}

async function feesPaidThisYear(db: Db, orgId: string, now: Date) {
  const y = now.getUTCMonth() >= 3 ? now.getUTCFullYear() : now.getUTCFullYear() - 1
  const start = new Date(`${y}-04-01T00:00:00+05:30`)
  const rows = await db.select({ fee: shares.fee, at: payouts.createdAt }).from(payouts).innerJoin(shares, eq(shares.id, payouts.shareId))
    .where(and(eq(shares.supplierOrgId, orgId), eq(payouts.state, 'paid')))
  return rows.filter((r) => r.at >= start).reduce((sum, r) => sum + r.fee, 0)
}

async function sendPayout(deps: MoneyDeps, payoutId: string) {
  const { db, escrow } = deps
  const [po] = await db.select().from(payouts).where(eq(payouts.id, payoutId))
  const [s] = await db.select().from(shares).where(eq(shares.id, po.shareId))
  const [kyc] = await db.select().from(supplierKyc).where(eq(supplierKyc.orgId, s.supplierOrgId))
  const [org] = await db.select({ name: orgs.name }).from(orgs).where(eq(orgs.id, s.supplierOrgId))
  await db.update(payouts).set({ state: 'processing', failure: null }).where(eq(payouts.id, po.id))
  if (s.state === 'approved') await moveShare(db, s, 'pay')
  const r = await escrow.sendPayout({ bankLast4: kyc?.bankLast4 ?? '', amount: po.net })
  const [shoot] = await db.select().from(shoots).where(eq(shoots.id, s.shootId))
  if (!r.ok) {
    await db.update(payouts).set({ state: 'failed', failure: r.failure }).where(eq(payouts.id, po.id))
    await moveShare(db, s, 'payout_failed')
    await logEvent(db, shoot.id, { actor: 'Crew', kind: 'payout_failed', text: `Payout to ${org.name} failed: ${r.reason} The money stays in escrow.` })
    await notifyOrg(db, s.supplierOrgId, `Your payout for ${shoot.brand} failed. Update your bank account to get paid.`, '/app/kyc')
  } else {
    await db.update(payouts).set({ state: 'paid', utr: r.utr }).where(eq(payouts.id, po.id))
    await moveShare(db, s, 'paid')
    await logEvent(db, shoot.id, { actor: 'Crew', kind: 'payout_paid', text: `₹${(po.net / 100).toLocaleString('en-IN')} paid to ${org.name} (UTR ${r.utr}).` })
    await notifyOrg(db, s.supplierOrgId, `₹${(po.net / 100).toLocaleString('en-IN')} paid for ${shoot.brand}. UTR ${r.utr}.`, '/app/money')
    await completeIfSettled(db, shoot)
  }
  const [out] = await db.select().from(payouts).where(eq(payouts.id, po.id))
  return { ok: true as const, payout: out }
}

export async function retryPayout(deps: MoneyDeps, payoutId: string) {
  const [po] = await deps.db.select().from(payouts).where(eq(payouts.id, payoutId))
  if (!po) return fail(404, 'Payout not found.')
  const step = transition('payout', po.state, 'retry', { failure: (po.failure ?? 'bank') as 'bank' })
  if (!step.ok) return fail(409, step.reason)
  return sendPayout(deps, po.id)
}

export async function holdShare(db: Db, shareId: string, reason: string, release = false): Promise<Result> {
  const [s] = await db.select().from(shares).where(eq(shares.id, shareId))
  if (!s) return fail(404, 'Share not found.')
  const step = await moveShare(db, s, release ? 'release_hold' : 'hold', { holdReason: release ? null : reason })
  if (!step.ok) return fail(409, step.reason)
  await logEvent(db, s.shootId, { actor: 'Crew ops', kind: release ? 'hold_released' : 'hold', text: release ? 'Hold released.' : `Payout held: ${reason}` })
  return { ok: true }
}

async function completeIfSettled(db: Db, shoot: Shoot) {
  const all = await db.select({ state: shares.state }).from(shares).where(eq(shares.shootId, shoot.id))
  const settled = all.every((s) => s.state === 'paid' || s.state === 'refunded')
  const step = await setState(db, shoot, 'complete', shootCtx({ allSharesSettled: settled }))
  if (step.ok) {
    await logEvent(db, shoot.id, { actor: 'Crew', kind: 'completed', text: 'Every share is settled. Shoot complete.' })
    await notifyOrg(db, shoot.agencyId, `${shoot.brand} is complete. Rate your crew.`, `/app/shoots/${shoot.id}`)
  }
}

// ── Disputes ────────────────────────────────────────────────────────────────

const DISPUTABLE = ['live', 'wrapped', 'delivered', 'approved']

/** EDG-2: holds every queued or approved payout on the shoot and stops auto-approve until ops decides. */
export async function raiseDispute({ db }: MoneyDeps, shoot: Shoot, by: string, reason: string, actorId?: string): Promise<Result> {
  if (!DISPUTABLE.includes(shoot.state)) return fail(409, 'Disputes open from shoot day until payouts are released.')
  if (shoot.disputedAt) return fail(409, 'A dispute is already open on this shoot.')
  await db.update(shoots).set({ disputeBy: by, disputeReason: reason, disputedAt: new Date() }).where(eq(shoots.id, shoot.id))
  for (const s of await db.select().from(shares).where(and(eq(shares.shootId, shoot.id), inArray(shares.state, ['queued', 'approved'])))) {
    await moveShare(db, s, 'hold', { holdReason: `Dispute: ${reason}` })
  }
  await logEvent(db, shoot.id, { actorId, actor: by, kind: 'dispute', text: `Dispute raised: ${reason}` })
  await notifyStaff(db, `Dispute on ${shoot.brand}: ${reason}`, '/app/ops')
  await notifyOrg(db, shoot.agencyId, `${by} raised a dispute on ${shoot.brand}. Payouts are on hold.`, `/app/shoots/${shoot.id}`)
  return { ok: true }
}

/** Ops decides: release pays as normal; refund_photo returns the photographer's share to the brand. */
export async function resolveDispute(deps: MoneyDeps, shoot: Shoot, outcome: 'release' | 'refund_photo', note: string, actorId: string): Promise<Result> {
  const { db } = deps
  if (!shoot.disputedAt) return fail(409, 'There is no open dispute on this shoot.')
  await db.update(shoots).set({ disputeBy: null, disputeReason: null, disputedAt: null, changeNote: null }).where(eq(shoots.id, shoot.id))
  shoot.disputedAt = null
  shoot.changeNote = null
  for (const s of await db.select().from(shares).where(and(eq(shares.shootId, shoot.id), eq(shares.state, 'held')))) {
    if (s.holdReason?.startsWith('Dispute')) await moveShare(db, s, 'release_hold', { holdReason: null })
  }
  if (outcome === 'refund_photo') {
    const rows = await db.select({ s: shares }).from(shares).innerJoin(contractLines, eq(contractLines.id, shares.lineId))
      .where(and(eq(shares.shootId, shoot.id), eq(contractLines.stage, 'approval'), eq(shares.state, 'secured')))
    for (const { s } of rows) {
      await moveShare(db, s, 'refund')
      await refund(db, shoot.id, s.fee + s.gst, 'Dispute decided for the brand.')
    }
  }
  await logEvent(db, shoot.id, { actorId, actor: 'Crew ops', kind: 'dispute_resolved', text: `Dispute resolved (${outcome === 'release' ? 'pay as agreed' : 'photographer share refunded'}): ${note}` })
  if (shoot.state === 'delivered') await approve(deps, shoot, 'ops')
  else await completeIfSettled(db, shoot)
  await notifyOrg(db, shoot.agencyId, `The dispute on ${shoot.brand} is resolved.`, `/app/shoots/${shoot.id}`)
  return { ok: true }
}

// ── Cancellation ────────────────────────────────────────────────────────────

export async function cancellationPreview({ db, clock }: MoneyDeps, shoot: Shoot) {
  const hours = (callTime(shoot.date).getTime() - clock().getTime()) / 3600_000
  const funded = shoot.state === 'funded'
  const lines = await activeLines(db, shoot.id)
  const settle = settleCancellation({ lines: lines.map((l) => ({ role: l.role, fee: l.fee, gstRegistered: l.gst > 0 })), hoursBeforeCall: hours })
  return { hoursBeforeCall: Math.floor(hours), lateCancellation: funded && hours < 72, funded, ...(funded ? settle : { refund: 0, crewKeeps: 0, suppliers: [] }) }
}

/** EDG-1: before funding nothing moves; once funded, the 72-hour rule splits the escrow. */
export async function cancel(deps: MoneyDeps, shoot: Shoot, actorId: string, reason: string): Promise<Result> {
  const { db } = deps
  const preview = await cancellationPreview(deps, shoot)
  const step = await setState(db, shoot, 'cancel')
  if (!step.ok) return fail(409, 'This shoot can no longer be cancelled. Raise a dispute instead.')
  await logEvent(db, shoot.id, { actorId, actor: 'Producer', kind: 'cancel', text: `Cancelled ${preview.hoursBeforeCall} hours before call time: ${reason}` })
  if (preview.funded) {
    const rows = await db.select().from(shares).where(eq(shares.shootId, shoot.id))
    for (const s of rows) {
      if (preview.lateCancellation) {
        const half = pct(s.fee, 0.5)
        await db.update(shares).set({ fee: half, gst: s.gst > 0 ? pct(half, 0.18) : 0 }).where(eq(shares.id, s.id))
        await queueShare(db, { ...s, fee: half }, 'cancellation')
      } else {
        await moveShare(db, s, 'refund')
      }
    }
    await refund(db, shoot.id, preview.refund, preview.lateCancellation ? 'Late cancellation: suppliers get half their fee; Crew keeps its fee.' : 'Cancelled 72+ hours ahead: full refund.')
  }
  for (const l of await activeLines(db, shoot.id)) await notifyOrg(db, l.supplierOrgId, `${shoot.brand} on ${shoot.date} was cancelled.${preview.lateCancellation ? ' You get half your fee.' : ''}`, '/app/bookings')
  return { ok: true }
}

// ── Jobs ────────────────────────────────────────────────────────────────────

/** Sends the WhatsApp/SMS copy of every inbox message still in the outbox. */
async function sendOutbox(db: Db, messenger: Messenger, publicUrl: string) {
  const pending = await db.select({ n: notifications, phone: users.phone }).from(notifications).innerJoin(users, eq(users.id, notifications.userId))
    .where(isNull(notifications.sentAt)).limit(200)
  for (const { n, phone } of pending) {
    try {
      await messenger.send({ phone, text: n.link ? `${n.text} ${publicUrl}${n.link}` : n.text })
      await db.update(notifications).set({ sentAt: new Date() }).where(eq(notifications.id, n.id))
    } catch (e) {
      console.error('[outbox]', e)
    }
  }
}

/** Runs the timers: 3-day auto-approve, the 48-hour unfunded alert, and the message outbox. Safe to run repeatedly. */
export async function runDueJobs(deps: MoneyDeps & { publicUrl?: string }, now: Date) {
  const { db } = deps
  const delivered = await db.select().from(shoots).where(eq(shoots.state, 'delivered'))
  for (const s of delivered) {
    if (!s.changeNote && !s.disputedAt && s.deliveredAt && now.getTime() - s.deliveredAt.getTime() >= AUTO_APPROVE_MS) await approve(deps, s, 'auto_approval')
  }
  const early = ['draft', 'matched', 'contract_sent', 'signed', 'funding_requested'] as const
  const unfunded = await db.select().from(shoots).where(and(inArray(shoots.state, [...early]), eq(shoots.fundingAlertSent, false)))
  for (const s of unfunded) {
    const hours = (callTime(s.date).getTime() - now.getTime()) / 3600_000
    if (hours > 0 && hours <= 48) {
      await db.update(shoots).set({ fundingAlertSent: true }).where(eq(shoots.id, s.id))
      await notifyOrg(db, s.agencyId, `${s.brand} is not funded and shoots in under 48 hours.`, `/app/shoots/${s.id}`)
      await notifyStaff(db, `${s.brand} is not funded and shoots in under 48 hours.`, '/app/ops')
      await logEvent(db, s.id, { actor: 'Crew', kind: 'funding_alert', text: 'Alert: not funded 48 hours before the shoot.' })
    }
  }
  if (deps.messenger) await sendOutbox(db, deps.messenger, deps.publicUrl ?? '')
}

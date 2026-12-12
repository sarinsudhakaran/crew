import { priceShoot } from '@crew/shared'
import { and, asc, desc, eq, inArray, isNotNull, isNull, ne } from 'drizzle-orm'
import type { FastifyInstance, FastifyReply } from 'fastify'
import { z } from 'zod'
import { lineFor, supplierOrgsOf } from '../contracts'
import type { Db } from '../db'
import {
  acceptCredit, applyForCredit, approve, cancel, cancellationPreview, checkIn, deliver, holdShare, receiveFunds,
  notifyOrg, raiseDispute, resolveDispute, releaseShare, requestChanges, requestFunding, retryPayout, shootByToken, startDay, wrap, logEvent, istDate, type MoneyDeps,
} from '../money'
import {
  contractLines, creditOffers, escrowAccounts, notifications, orgs, payouts, ratings, shares, shootRoles,
  shoots, supplierKyc, supplierProfiles, users,
} from '../schema'
import { createShoot, matchShoot, shootView, type Shoot } from '../shoots'
import { briefAgencies } from './shoots'
import { requireUser, type User } from './session'

export const ROLE_ORDER = ['studio', 'photo', 'mua', 'gear', 'assist']
const byRole = <T extends { role: string }>(a: T, b: T) => ROLE_ORDER.indexOf(a.role) - ROLE_ORDER.indexOf(b.role)
const send = (reply: FastifyReply, r: { ok: true } | { ok: false; status: number; reason: string }) =>
  r.ok ? null : reply.code(r.status).send({ error: r.reason })
const isUuid = (s: string) => z.string().uuid().safeParse(s).success

/** Brand-facing view of a shoot, reached by its secret link. */
export async function brandView(db: Db, shoot: Shoot) {
  const [agency] = await db.select({ name: orgs.name }).from(orgs).where(eq(orgs.id, shoot.agencyId))
  const lines = (await db.select({ l: contractLines, name: orgs.name }).from(contractLines).innerJoin(orgs, eq(orgs.id, contractLines.supplierOrgId))
    .where(and(eq(contractLines.shootId, shoot.id), ne(contractLines.status, 'declined'))))
    .map(({ l, name }) => ({ role: l.role, supplier: name, fee: l.fee, gst: l.gst, stage: l.stage })).sort(byRole)
  const price = priceShoot({ lines: lines.map((l) => ({ role: l.role, fee: l.fee, gstRegistered: l.gst > 0 })) })
  const [acct] = await db.select().from(escrowAccounts).where(eq(escrowAccounts.shootId, shoot.id))
  const offers = await db.select().from(creditOffers).where(eq(creditOffers.shootId, shoot.id)).orderBy(desc(creditOffers.createdAt))
  return {
    brand: shoot.brand, idea: shoot.idea, date: shoot.date, city: shoot.city, agency: agency.name, state: shoot.state,
    lines, fees: price.fees, gstOnFees: price.gstOnFees, platformFee: price.platformFee, platformGst: price.platformGst,
    total: shoot.contractTotal ?? price.total, fundingMode: shoot.fundingMode,
    dispute: shoot.disputedAt ? { by: shoot.disputeBy, reason: shoot.disputeReason } : null,
    received: acct?.received ?? 0, refunded: acct?.refunded ?? 0,
    escrow: acct ? { accountNumber: acct.accountNumber, ifsc: acct.ifsc, name: `Crew Escrow – ${shoot.brand}` } : null,
    offers: offers.map((o) => ({ id: o.id, status: o.status, nbfc: o.nbfc, days: o.days, annualRate: o.annualRate, amount: o.amount, interest: o.interest, totalRepayable: o.totalRepayable, reason: o.reason })),
    delivery: shoot.deliveryLink ? {
      link: shoot.deliveryLink, count: shoot.imageCount, changeRounds: shoot.changeRounds, changeNote: shoot.changeNote,
      deliveredAt: shoot.deliveredAt, autoApproveAt: shoot.deliveredAt && new Date(shoot.deliveredAt.getTime() + 3 * 24 * 3600 * 1000),
    } : null,
  }
}

export async function paymentScore(db: Db, agencyId: string) {
  const done = await db.select({ id: shoots.id }).from(shoots).where(and(eq(shoots.agencyId, agencyId), eq(shoots.state, 'completed')))
  return done.length ? `Paid every supplier · ${done.length} shoot${done.length > 1 ? 's' : ''}` : 'New'
}

export function moneyRoutes(app: FastifyInstance, deps: MoneyDeps & { devTools?: boolean }) {
  const { db } = deps

  const producerShoot = async (user: User, id: string) => {
    if (!isUuid(id)) return null
    const [shoot] = await db.select().from(shoots).where(eq(shoots.id, id))
    return shoot && (await briefAgencies(db, user.id)).includes(shoot.agencyId) ? shoot : null
  }
  /** Registers a producer action on /shoots/:id/<name> that returns the updated shoot view. */
  const action = (name: string, run: (shoot: Shoot, user: User, body: unknown) => Promise<{ ok: true } | { ok: false; status: number; reason: string }>) =>
    app.post<{ Params: { id: string } }>(`/shoots/:id/${name}`, async (req, reply) => {
      const user = await requireUser(db, req, reply)
      if (!user) return
      const shoot = await producerShoot(user, req.params.id)
      if (!shoot) return reply.code(404).send({ error: 'Shoot not found.' })
      const r = await run(shoot, user, req.body)
      return send(reply, r) ?? reply.send(await shootView(db, shoot.id))
    })

  action('funding', (s, u) => requestFunding(deps, s, u.id))
  action('start', (s, u) => startDay(deps, s, u.id))
  action('wrap', (s, u) => wrap(deps, s, u.id))
  action('cancel', (s, u, body) => cancel(deps, s, u.id, z.object({ reason: z.string().trim().min(3, 'Say why, in a few words') }).parse(body).reason))
  action('ratings', async (s, u, body) => {
    if (s.state !== 'completed') return { ok: false, status: 409, reason: 'Rate the crew once the shoot is complete.' }
    const { ratings: list } = z.object({ ratings: z.array(z.object({ lineId: z.string().uuid(), stars: z.number().int().min(1).max(5), note: z.string().max(280).optional() })).min(1) }).parse(body)
    for (const r of list) {
      const [line] = await db.select().from(contractLines).where(and(eq(contractLines.id, r.lineId), eq(contractLines.shootId, s.id)))
      if (!line) continue
      const inserted = await db.insert(ratings).values({ shootId: s.id, fromOrgId: s.agencyId, toOrgId: line.supplierOrgId, stars: r.stars, note: r.note ?? null }).onConflictDoNothing().returning()
      if (!inserted.length) continue
      const [p] = await db.select().from(supplierProfiles).where(eq(supplierProfiles.orgId, line.supplierOrgId))
      const jobs = p.jobs + 1
      await db.update(supplierProfiles).set({ jobs, rating: Math.round(((p.rating * p.jobs + r.stars) / jobs) * 10) / 10 }).where(eq(supplierProfiles.orgId, p.orgId))
    }
    await logEvent(db, s.id, { actorId: u.id, actor: 'Producer', kind: 'rated', text: 'Producer rated the crew.' })
    return { ok: true }
  })

  app.get<{ Params: { id: string } }>('/shoots/:id/cancel', async (req, reply) => {
    const user = await requireUser(db, req, reply)
    if (!user) return
    const shoot = await producerShoot(user, req.params.id)
    if (!shoot) return reply.code(404).send({ error: 'Shoot not found.' })
    return reply.send(await cancellationPreview(deps, shoot))
  })

  /** RAT-3: rebook the same crew on a new date. Anyone busy that day is re-matched. */
  app.post<{ Params: { id: string } }>('/shoots/:id/rebook', async (req, reply) => {
    const user = await requireUser(db, req, reply)
    if (!user) return
    const old = await producerShoot(user, req.params.id)
    if (!old) return reply.code(404).send({ error: 'Shoot not found.' })
    const { date } = z.object({ date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/) }).parse(req.body)
    const roles = await db.select().from(shootRoles).where(eq(shootRoles.shootId, old.id)).orderBy(asc(shootRoles.position))
    const fresh = await createShoot(db, { agencyId: old.agencyId, createdBy: user.id, brand: old.brand, idea: old.idea, date, city: old.city, budget: old.budget, roles: roles.map((r) => ({ role: r.role, have: r.have })) })
    await matchShoot(db, fresh)
    const signed = await db.select().from(contractLines).where(and(eq(contractLines.shootId, old.id), eq(contractLines.status, 'signed')))
    for (const l of signed) {
      const [p] = await db.select().from(supplierProfiles).where(eq(supplierProfiles.orgId, l.supplierOrgId))
      if (p?.verified && p.live) await db.update(shootRoles).set({ supplierOrgId: l.supplierOrgId }).where(and(eq(shootRoles.shootId, fresh.id), eq(shootRoles.role, l.role)))
    }
    return reply.code(201).send(await shootView(db, fresh.id))
  })

  /** TAX-2: Crew's platform fee invoice to the brand. */
  app.get<{ Params: { id: string } }>('/shoots/:id/invoice', async (req, reply) => {
    const user = await requireUser(db, req, reply)
    if (!user) return
    const shoot = await producerShoot(user, req.params.id)
    if (!shoot || !shoot.contractTotal) return reply.code(404).send({ error: 'No invoice until funding is requested.' })
    const b = await brandView(db, shoot)
    const now = deps.clock()
    const y = Number(istDate(now).slice(0, 4)) - (Number(istDate(now).slice(5, 7)) < 4 ? 1 : 0)
    return reply.send({
      number: `CREW/${y}-${String(y + 1).slice(2)}/${shoot.id.slice(0, 8).toUpperCase()}`, date: istDate(now),
      billTo: shoot.brand, agency: b.agency, shoot: `${shoot.brand} · ${shoot.date}`, sac: '998599',
      platformFee: b.platformFee, platformGst: b.platformGst, total: b.platformFee + b.platformGst,
      note: 'Supplier fees and their GST are invoiced by each supplier. Crew collects them into escrow as an e-commerce operator.',
    })
  })

  // ── Brand link (no login) ──
  const brandShoot = async (token: string, reply: FastifyReply) => {
    const shoot = token.length >= 16 ? await shootByToken(db, token) : null
    if (!shoot) reply.code(404).send({ error: 'This link is not valid.' })
    return shoot
  }
  app.get<{ Params: { token: string } }>('/brand/:token', async (req, reply) => {
    const shoot = await brandShoot(req.params.token, reply)
    return shoot && reply.send(await brandView(db, shoot))
  })
  app.post<{ Params: { token: string } }>('/brand/:token/credit', async (req, reply) => {
    const shoot = await brandShoot(req.params.token, reply)
    if (!shoot) return
    const a = z.object({
      gstin: z.string().trim().toUpperCase().regex(/^\d{2}[A-Z]{5}\d{4}[A-Z][A-Z0-9]Z[A-Z0-9]$/, 'Enter the 15-character GSTIN'),
      days: z.union([z.literal(30), z.literal(60), z.literal(90)]),
    }).parse(req.body)
    const r = await applyForCredit(deps, shoot, a)
    if (!r.ok) return send(reply, r)
    const o = r.offer
    return reply.send({ id: o.id, status: o.status, nbfc: o.nbfc, days: o.days, annualRate: o.annualRate, amount: o.amount, interest: o.interest, totalRepayable: o.totalRepayable, reason: o.reason })
  })
  app.post<{ Params: { token: string; offer: string } }>('/brand/:token/credit/:offer/accept', async (req, reply) => {
    const shoot = await brandShoot(req.params.token, reply)
    if (!shoot) return
    if (!isUuid(req.params.offer)) return reply.code(404).send({ error: 'Offer not found.' })
    const r = await acceptCredit(deps, shoot, req.params.offer)
    return send(reply, r) ?? reply.send(await brandView(db, (await shootByToken(db, req.params.token))!))
  })
  app.post<{ Params: { token: string } }>('/brand/:token/approve', async (req, reply) => {
    const shoot = await brandShoot(req.params.token, reply)
    if (!shoot) return
    const r = await approve(deps, shoot, 'approval')
    return send(reply, r) ?? reply.send(await brandView(db, (await shootByToken(db, req.params.token))!))
  })
  app.post<{ Params: { token: string } }>('/brand/:token/changes', async (req, reply) => {
    const shoot = await brandShoot(req.params.token, reply)
    if (!shoot) return
    const { note } = z.object({ note: z.string().trim().min(3, 'Say what to change').max(500) }).parse(req.body)
    const r = await requestChanges(deps, shoot, note)
    return send(reply, r) ?? reply.send(await brandView(db, (await shootByToken(db, req.params.token))!))
  })

  app.post<{ Params: { token: string } }>('/brand/:token/dispute', async (req, reply) => {
    const shoot = await brandShoot(req.params.token, reply)
    if (!shoot) return
    const { reason } = z.object({ reason: z.string().trim().min(5, 'Say what went wrong').max(500) }).parse(req.body)
    const r = await raiseDispute(deps, shoot, 'Brand', reason)
    return send(reply, r) ?? reply.send(await brandView(db, (await shootByToken(db, req.params.token))!))
  })

  // ── Demo controls: simulate the bank ──
  if (deps.devTools) {
    app.post<{ Params: { token: string } }>('/dev/escrow/:token/credit', async (req, reply) => {
      const shoot = await brandShoot(req.params.token, reply)
      if (!shoot) return
      const { amount } = z.object({ amount: z.number().int().positive() }).parse(req.body)
      const r = await receiveFunds(deps, shoot, { source: 'bank', amount, utr: `DEMO${Date.now().toString().slice(-10)}` })
      return send(reply, r) ?? reply.send(await brandView(db, (await shootByToken(db, req.params.token))!))
    })
  }

  // ── Supplier ──
  const supplierLine = (name: string, run: (lineId: string, user: User, body: unknown) => Promise<{ ok: true } | { ok: false; status: number; reason: string }>) =>
    app.post<{ Params: { id: string } }>(`/bookings/:id/${name}`, async (req, reply) => {
      const user = await requireUser(db, req, reply)
      if (!user) return
      if (!isUuid(req.params.id) || !(await lineFor(db, user.id, req.params.id))) return reply.code(404).send({ error: 'Booking not found.' })
      return send(reply, await run(req.params.id, user, req.body)) ?? reply.send({ ok: true })
    })
  supplierLine('checkin', (id, u) => checkIn(deps, id, u.id))
  supplierLine('dispute', async (id, u, body) => {
    const { reason } = z.object({ reason: z.string().trim().min(5, 'Say what went wrong').max(500) }).parse(body)
    const [line] = await db.select().from(contractLines).where(eq(contractLines.id, id))
    const [shoot] = await db.select().from(shoots).where(eq(shoots.id, line.shootId))
    const [org] = await db.select({ name: orgs.name }).from(orgs).where(eq(orgs.id, line.supplierOrgId))
    return raiseDispute(deps, shoot, org.name, reason, u.id)
  })
  supplierLine('deliver', (id, u, body) => deliver(deps, id, u.id, z.object({ link: z.string().trim().url('Paste the full link, starting https://'), count: z.number().int().positive() }).parse(body)))

  app.post('/supplier/speed', async (req, reply) => {
    const user = await requireUser(db, req, reply)
    if (!user) return
    const [orgId] = await supplierOrgsOf(db, user.id)
    if (!orgId) return reply.code(404).send({ error: 'You are not a supplier yet.' })
    const { speed } = z.object({ speed: z.enum(['standard', 'same_day']) }).parse(req.body)
    await db.update(supplierProfiles).set({ payoutSpeed: speed }).where(eq(supplierProfiles.orgId, orgId))
    return reply.send({ speed })
  })

  /** PAY-6: what is secured, what is paid, every payout with its tax lines. */
  app.get('/supplier/money', async (req, reply) => {
    const user = await requireUser(db, req, reply)
    if (!user) return
    const mine = await supplierOrgsOf(db, user.id)
    if (!mine.length) return reply.send({ paid: 0, secured: 0, payouts: [], speed: 'standard' })
    const [p] = await db.select().from(supplierProfiles).where(eq(supplierProfiles.orgId, mine[0]))
    const sh = await db.select({ s: shares, brand: shoots.brand, date: shoots.date }).from(shares).innerJoin(shoots, eq(shoots.id, shares.shootId)).where(inArray(shares.supplierOrgId, mine))
    const pos = sh.length ? await db.select().from(payouts).where(inArray(payouts.shareId, sh.map((x) => x.s.id))).orderBy(desc(payouts.createdAt)) : []
    const byShare = new Map(sh.map((x) => [x.s.id, x]))
    return reply.send({
      speed: p.payoutSpeed,
      paid: pos.filter((x) => x.state === 'paid').reduce((sum, x) => sum + x.net, 0),
      secured: sh.filter((x) => ['secured', 'queued', 'approved', 'held'].includes(x.s.state)).reduce((sum, x) => sum + x.s.fee + x.s.gst, 0),
      shares: sh.map((x) => ({ id: x.s.id, brand: x.brand, date: x.date, state: x.s.state, amount: x.s.fee + x.s.gst })),
      payouts: pos.map((x) => ({ id: x.id, brand: byShare.get(x.shareId)!.brand, date: byShare.get(x.shareId)!.date, state: x.state, speed: x.speed, gross: x.gross, tds: x.tds, gstTcs: x.gstTcs, speedFee: x.speedFee, net: x.net, utr: x.utr, failure: x.failure, at: x.createdAt })),
    })
  })

  // ── Inbox ──
  app.get('/inbox', async (req, reply) => {
    const user = await requireUser(db, req, reply)
    if (!user) return
    const items = await db.select().from(notifications).where(eq(notifications.userId, user.id)).orderBy(desc(notifications.createdAt)).limit(50)
    return reply.send({ unread: items.filter((i) => !i.readAt).length, items: items.map((i) => ({ id: i.id, text: i.text, link: i.link, read: !!i.readAt, at: i.createdAt })) })
  })
  app.post('/inbox/read', async (req, reply) => {
    const user = await requireUser(db, req, reply)
    if (!user) return
    await db.update(notifications).set({ readAt: new Date() }).where(and(eq(notifications.userId, user.id), isNull(notifications.readAt)))
    return reply.send({ ok: true })
  })

  // ── Ops ──
  const staff = async (req: Parameters<typeof requireUser>[1], reply: FastifyReply) => {
    const user = await requireUser(db, req, reply)
    if (!user) return null
    const [u] = await db.select({ staff: users.staff }).from(users).where(eq(users.id, user.id))
    if (!u?.staff) { reply.code(403).send({ error: 'Crew ops only.' }); return null }
    return user
  }

  /** PAY-2: the release queue with the evidence for each share. */
  app.get('/ops/releases', async (req, reply) => {
    if (!(await staff(req, reply))) return
    const rows = await db.select({ s: shares, l: contractLines, name: orgs.name, shoot: shoots }).from(shares)
      .innerJoin(contractLines, eq(contractLines.id, shares.lineId)).innerJoin(orgs, eq(orgs.id, shares.supplierOrgId)).innerJoin(shoots, eq(shoots.id, shares.shootId))
      .where(inArray(shares.state, ['queued', 'held']))
    const failed = await db.select({ p: payouts, s: shares, name: orgs.name, brand: shoots.brand }).from(payouts)
      .innerJoin(shares, eq(shares.id, payouts.shareId)).innerJoin(orgs, eq(orgs.id, shares.supplierOrgId)).innerJoin(shoots, eq(shoots.id, shares.shootId))
      .where(eq(payouts.state, 'failed'))
    const list = rows.map(({ s, l, name, shoot }) => ({
      id: s.id, kind: 'share' as const, state: s.state, supplier: name, role: l.role, brand: shoot.brand, shootId: shoot.id, date: shoot.date,
      trigger: s.trigger, fee: s.fee, gst: s.gst, holdReason: s.holdReason,
      evidence: { checkedIn: !!s.checkedInAt, checkedInAt: s.checkedInAt, deliveryLink: l.stage === 'approval' ? shoot.deliveryLink : null, contractLine: l.fee + l.gst },
    })).sort((a, b) => a.date.localeCompare(b.date) || byRole(a, b))
    return reply.send([...list, ...failed.map(({ p, name, brand, s }) => ({ id: p.id, kind: 'failed_payout' as const, state: 'failed', supplier: name, brand, shootId: s.shootId, net: p.net, failure: p.failure }))])
  })
  app.post<{ Params: { id: string } }>('/ops/shares/:id/approve', async (req, reply) => {
    const user = await staff(req, reply)
    if (!user) return
    if (!isUuid(req.params.id)) return reply.code(404).send({ error: 'Share not found.' })
    const r = await releaseShare(deps, req.params.id, user.id)
    return r.ok ? reply.send(r.payout) : send(reply, r)
  })
  app.post<{ Params: { id: string } }>('/ops/shares/:id/hold', async (req, reply) => {
    if (!(await staff(req, reply))) return
    const { reason } = z.object({ reason: z.string().trim().min(3) }).parse(req.body)
    return send(reply, await holdShare(db, req.params.id, reason)) ?? reply.send({ ok: true })
  })
  app.post<{ Params: { id: string } }>('/ops/shares/:id/release-hold', async (req, reply) => {
    if (!(await staff(req, reply))) return
    return send(reply, await holdShare(db, req.params.id, '', true)) ?? reply.send({ ok: true })
  })
  app.post<{ Params: { id: string } }>('/ops/payouts/:id/retry', async (req, reply) => {
    if (!(await staff(req, reply))) return
    if (!isUuid(req.params.id)) return reply.code(404).send({ error: 'Payout not found.' })
    const r = await retryPayout(deps, req.params.id)
    return r.ok ? reply.send(r.payout) : send(reply, r)
  })

  /** EDG-2: open disputes and the ops decision. */
  app.get('/ops/disputes', async (req, reply) => {
    if (!(await staff(req, reply))) return
    const rows = await db.select({ s: shoots, agency: orgs.name }).from(shoots).innerJoin(orgs, eq(orgs.id, shoots.agencyId)).where(isNotNull(shoots.disputedAt))
    return reply.send(rows.map(({ s, agency }) => ({ shootId: s.id, brand: s.brand, agency, date: s.date, state: s.state, by: s.disputeBy, reason: s.disputeReason, at: s.disputedAt, deliveryLink: s.deliveryLink })))
  })
  app.post<{ Params: { id: string } }>('/ops/shoots/:id/resolve', async (req, reply) => {
    const user = await staff(req, reply)
    if (!user) return
    if (!isUuid(req.params.id)) return reply.code(404).send({ error: 'Shoot not found.' })
    const { outcome, note } = z.object({ outcome: z.enum(['release', 'refund_photo']), note: z.string().trim().min(3, 'Record the reason') }).parse(req.body)
    const [shoot] = await db.select().from(shoots).where(eq(shoots.id, req.params.id))
    if (!shoot) return reply.code(404).send({ error: 'Shoot not found.' })
    return send(reply, await resolveDispute(deps, shoot, outcome, note, user.id)) ?? reply.send({ ok: true })
  })

  /** OPS-1: new supplier profiles waiting for review. */
  app.get('/ops/suppliers', async (req, reply) => {
    if (!(await staff(req, reply))) return
    const rows = await db.select({ id: orgs.id, name: orgs.name, p: supplierProfiles, kyc: supplierKyc.status }).from(supplierProfiles)
      .innerJoin(orgs, eq(orgs.id, supplierProfiles.orgId)).leftJoin(supplierKyc, eq(supplierKyc.orgId, orgs.id))
      .where(eq(supplierProfiles.live, false))
    return reply.send(rows.filter((r) => !r.p.verified).map((r) => ({ id: r.id, name: r.name, role: r.p.role, fee: r.p.fee, gstRegistered: r.p.gstRegistered, kyc: r.kyc ?? null })))
  })
  app.post<{ Params: { id: string } }>('/ops/suppliers/:id/approve', async (req, reply) => {
    if (!(await staff(req, reply))) return
    if (!isUuid(req.params.id)) return reply.code(404).send({ error: 'Supplier not found.' })
    await db.update(supplierProfiles).set({ verified: true, live: true }).where(eq(supplierProfiles.orgId, req.params.id))
    await notifyOrg(db, req.params.id, 'Your profile is live. Producers can now book you.', '/app/bookings')
    return reply.send({ ok: true })
  })

  /** OPS-4: every shoot, newest first, and each one's full timeline. */
  app.get('/ops/shoots', async (req, reply) => {
    if (!(await staff(req, reply))) return
    const rows = await db.select({ s: shoots, agency: orgs.name }).from(shoots).innerJoin(orgs, eq(orgs.id, shoots.agencyId)).orderBy(desc(shoots.createdAt)).limit(100)
    return reply.send(rows.map(({ s, agency }) => ({ id: s.id, brand: s.brand, date: s.date, state: s.state, agency, total: s.contractTotal })))
  })
  app.get<{ Params: { id: string } }>('/ops/shoots/:id', async (req, reply) => {
    if (!(await staff(req, reply))) return
    if (!isUuid(req.params.id)) return reply.code(404).send({ error: 'Shoot not found.' })
    const v = await shootView(db, req.params.id)
    return v ? reply.send(v) : reply.code(404).send({ error: 'Shoot not found.' })
  })
}


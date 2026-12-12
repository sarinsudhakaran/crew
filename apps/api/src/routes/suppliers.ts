import { desc, eq, inArray } from 'drizzle-orm'
import type { FastifyInstance } from 'fastify'
import { z } from 'zod'
import type { KycChecker } from '../adapters/kyc'
import { declineLine, signLine, supplierOrgsOf } from '../contracts'
import type { Db } from '../db'
import { contractLines, memberships, orgs, shares, shoots, supplierKyc, supplierProfiles } from '../schema'
import { paymentScore } from './money'
import { City } from './agencies'
import { requireUser } from './session'

const Kyc = z.object({
  pan: z.string().trim().toUpperCase().regex(/^[A-Z]{5}\d{4}[A-Z]$/, 'Enter your 10-character PAN, like ABCDE1234F'),
  accountNumber: z.string().trim().regex(/^\d{9,18}$/, 'Enter the account number, digits only'),
  ifsc: z.string().trim().toUpperCase().regex(/^[A-Z]{4}0[A-Z0-9]{6}$/, 'Enter the 11-character IFSC, like HDFC0001234'),
})

const NewSupplier = z.object({
  name: z.string().trim().min(2, 'Enter your name or business name'),
  role: z.enum(['studio', 'photo', 'mua', 'gear', 'assist']),
  city: City,
  /** Day rate in paise. */
  fee: z.number().int().positive('Enter your day rate'),
  gstRegistered: z.boolean(),
})

export function supplierRoutes(app: FastifyInstance, { db, kyc }: { db: Db; kyc: KycChecker }) {
  /** SUP-1: sign up as a supplier. The profile goes live after ops review. */
  app.post('/suppliers', async (req, reply) => {
    const user = await requireUser(db, req, reply)
    if (!user) return
    const s = NewSupplier.parse(req.body)
    const org = await db.transaction(async (tx) => {
      const [o] = await tx.insert(orgs).values({ kind: 'supplier', name: s.name, city: s.city }).returning()
      await tx.insert(supplierProfiles).values({ orgId: o.id, role: s.role, city: s.city, fee: s.fee, gstRegistered: s.gstRegistered })
      await tx.insert(memberships).values({ orgId: o.id, userId: user.id, role: 'owner' })
      return o
    })
    return reply.code(201).send({ id: org.id, name: org.name, status: 'under_review' })
  })

  app.get('/supplier', async (req, reply) => {
    const user = await requireUser(db, req, reply)
    if (!user) return
    const [orgId] = await supplierOrgsOf(db, user.id)
    if (!orgId) return reply.code(404).send({ error: 'You are not a supplier yet.' })
    const [row] = await db.select({ name: orgs.name, p: supplierProfiles }).from(supplierProfiles).innerJoin(orgs, eq(orgs.id, supplierProfiles.orgId)).where(eq(orgs.id, orgId))
    const [k] = await db.select().from(supplierKyc).where(eq(supplierKyc.orgId, orgId))
    return reply.send({
      id: orgId, name: row.name, role: row.p.role, fee: row.p.fee, rating: row.p.rating, jobs: row.p.jobs,
      status: row.p.verified && row.p.live ? 'live' : 'under_review',
      kyc: k ? { status: k.status, pan: k.panMasked, bank: `••••${k.bankLast4}`, ifsc: k.ifsc, reason: k.reason } : null,
    })
  })

  /** SUP-5: PAN and bank check. Stores masked values only. */
  app.post('/supplier/kyc', async (req, reply) => {
    const user = await requireUser(db, req, reply)
    if (!user) return
    const [orgId] = await supplierOrgsOf(db, user.id)
    if (!orgId) return reply.code(404).send({ error: 'You are not a supplier yet.' })
    const input = Kyc.parse(req.body)
    const result = await kyc.check(input)
    const row = {
      orgId, status: result.ok ? ('verified' as const) : ('failed' as const),
      panMasked: `${input.pan.slice(0, 5)}••••${input.pan.slice(-1)}`, bankLast4: input.accountNumber.slice(-4), ifsc: input.ifsc,
      reason: result.ok ? null : result.reason, checkedAt: new Date(),
    }
    await db.insert(supplierKyc).values(row).onConflictDoUpdate({ target: supplierKyc.orgId, set: row })
    return reply.send(result.ok
      ? { status: 'verified', pan: row.panMasked, bank: `••••${row.bankLast4}`, ifsc: row.ifsc }
      : { status: 'failed', reason: result.reason })
  })

  /** CON-2: booking requests and bookings for my supplier businesses. */
  app.get('/bookings', async (req, reply) => {
    const user = await requireUser(db, req, reply)
    if (!user) return
    const mine = await supplierOrgsOf(db, user.id)
    if (!mine.length) return reply.send([])
    const rows = await db
      .select({ l: contractLines, s: shoots, agency: orgs.name, share: shares })
      .from(contractLines)
      .innerJoin(shoots, eq(shoots.id, contractLines.shootId))
      .leftJoin(shares, eq(shares.lineId, contractLines.id))
      .innerJoin(orgs, eq(orgs.id, shoots.agencyId))
      .where(inArray(contractLines.supplierOrgId, mine))
      .orderBy(desc(contractLines.createdAt))
    const scores = new Map<string, string>()
    for (const { s } of rows) if (!scores.has(s.agencyId)) scores.set(s.agencyId, await paymentScore(db, s.agencyId))
    return reply.send(rows.map(({ l, s, agency, share }) => ({
      id: l.id, shootId: s.id, brand: s.brand, idea: s.idea, date: s.date, city: s.city, shootState: s.state,
      role: l.role, fee: l.fee, gst: l.gst, stage: l.stage, status: l.status, agency, paymentScore: scores.get(s.agencyId)!,
      dispute: s.disputedAt ? { by: s.disputeBy, reason: s.disputeReason } : null,
      share: share ? { state: share.state, checkedInAt: share.checkedInAt, fee: share.fee, gst: share.gst } : null,
      delivery: l.stage === 'approval' && s.deliveryLink ? { link: s.deliveryLink, count: s.imageCount, changeNote: s.changeNote, changeRounds: s.changeRounds } : null,
    })))
  })

  app.post<{ Params: { id: string } }>('/bookings/:id/sign', async (req, reply) => {
    const user = await requireUser(db, req, reply)
    if (!user) return
    if (!z.string().uuid().safeParse(req.params.id).success) return reply.code(404).send({ error: 'Booking not found.' })
    const r = await signLine(db, user.id, req.params.id)
    return r.ok ? reply.send({ ok: true }) : reply.code(r.status).send({ error: r.reason })
  })

  app.post<{ Params: { id: string } }>('/bookings/:id/decline', async (req, reply) => {
    const user = await requireUser(db, req, reply)
    if (!user) return
    if (!z.string().uuid().safeParse(req.params.id).success) return reply.code(404).send({ error: 'Booking not found.' })
    const r = await declineLine(db, user.id, req.params.id)
    return r.ok ? reply.send({ ok: true }) : reply.code(r.status).send({ error: r.reason })
  })
}


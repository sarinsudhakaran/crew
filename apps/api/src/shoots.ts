import { matchCrew, priceShoot, transition, type MatchSupplier } from '@crew/shared'
import { and, asc, eq, inArray } from 'drizzle-orm'
import type { Db } from './db'
import { contractLines, escrowAccounts, orgs, shares, shootEvents, shootRoles, shoots, supplierBusyDates, supplierProfiles } from './schema'
import type { RoleId } from './seed'

export type Shoot = typeof shoots.$inferSelect
type Supplier = MatchSupplier & { name: string }

export interface NewShoot {
  agencyId: string
  createdBy: string
  brand: string
  idea: string
  date: string
  city: string
  /** Paise. */
  budget: number
  roles: { role: RoleId; have?: boolean }[]
}

export async function createShoot(db: Db, { roles, ...brief }: NewShoot): Promise<Shoot> {
  return db.transaction(async (tx) => {
    const [s] = await tx.insert(shoots).values(brief).returning()
    await tx.insert(shootRoles).values(roles.map((r, position) => ({ shootId: s.id, position, role: r.role, have: r.have ?? false })))
    return s
  })
}

/** Matches a draft shoot's crew, stores the picks and moves it to matched. */
export async function matchShoot(db: Db, shoot: Shoot): Promise<{ ok: true } | { ok: false; reason: string }> {
  const step = transition('shoot', shoot.state, 'match')
  if (!step.ok) return step
  const roles = await db.select().from(shootRoles).where(eq(shootRoles.shootId, shoot.id)).orderBy(asc(shootRoles.position))
  const result = matchCrew({
    roles: roles.map((r) => ({ role: r.role, have: r.have })),
    suppliers: await loadSuppliers(db, shoot.city),
    city: shoot.city,
    date: shoot.date,
    budget: shoot.budget,
  })
  await db.transaction(async (tx) => {
    for (const [i, pick] of result.picks.entries()) {
      await tx.update(shootRoles).set({ supplierOrgId: pick.supplierId }).where(and(eq(shootRoles.shootId, shoot.id), eq(shootRoles.position, roles[i].position)))
    }
    await tx.update(shoots).set({ state: step.to }).where(eq(shoots.id, shoot.id))
  })
  return { ok: true }
}

/** A shoot with its crew and what the brand pays for that crew. */
export async function shootView(db: Db, shootId: string) {
  const [shoot] = await db.select().from(shoots).where(eq(shoots.id, shootId))
  if (!shoot) return null
  const roles = await db.select().from(shootRoles).where(eq(shootRoles.shootId, shoot.id)).orderBy(asc(shootRoles.position))
  const ids = roles.flatMap((r) => (r.supplierOrgId ? [r.supplierOrgId] : []))
  const suppliers = ids.length
    ? await db
        .select({ id: orgs.id, name: orgs.name, p: supplierProfiles })
        .from(supplierProfiles)
        .innerJoin(orgs, eq(orgs.id, supplierProfiles.orgId))
        .where(inArray(orgs.id, ids))
    : []
  const byId = new Map(suppliers.map((s) => [s.id, s]))
  const picks = roles.map((r) => {
    const s = r.supplierOrgId ? byId.get(r.supplierOrgId) : undefined
    return { role: r.role, supplier: s ? { id: s.id, name: s.name, fee: s.p.fee, rating: s.p.rating, jobs: s.p.jobs, gstRegistered: s.p.gstRegistered } : null }
  })
  const lineRows = await db
    .select({ l: contractLines, name: orgs.name })
    .from(contractLines)
    .innerJoin(orgs, eq(orgs.id, contractLines.supplierOrgId))
    .where(eq(contractLines.shootId, shoot.id))
    .orderBy(asc(contractLines.createdAt))
  const order = new Map(roles.map((r) => [r.role, r.position]))
  const lines = lineRows
    .map(({ l, name }) => ({ id: l.id, role: l.role, supplier: name, fee: l.fee, gst: l.gst, stage: l.stage, status: l.status, signedAt: l.signedAt }))
    .sort((a, b) => (order.get(a.role) ?? 0) - (order.get(b.role) ?? 0))
  const total = priceShoot({ lines: picks.flatMap((p) => (p.supplier ? [{ role: p.role, fee: p.supplier.fee, gstRegistered: p.supplier.gstRegistered }] : [])) }).total
  return {
    id: shoot.id, agencyId: shoot.agencyId, brand: shoot.brand, idea: shoot.idea, date: shoot.date, city: shoot.city,
    budget: shoot.budget, state: shoot.state, total, gap: Math.max(0, total - shoot.budget),
    lines: await withShares(db, shoot.id, lines),
    contractTotal: shoot.contractTotal,
    fundingMode: shoot.fundingMode,
    dispute: shoot.disputedAt ? { by: shoot.disputeBy, reason: shoot.disputeReason } : null,
    brandLink: shoot.brandToken ? `/b/${shoot.brandToken}` : null,
    escrow: await escrowOf(db, shoot.id),
    delivery: shoot.deliveryLink ? { link: shoot.deliveryLink, count: shoot.imageCount, changeRounds: shoot.changeRounds, changeNote: shoot.changeNote, deliveredAt: shoot.deliveredAt } : null,
    timeline: (await db.select().from(shootEvents).where(eq(shootEvents.shootId, shoot.id)).orderBy(asc(shootEvents.createdAt)))
      .map((e) => ({ kind: e.kind, actor: e.actor, text: e.text, at: e.createdAt })),
    picks: picks.map(({ role, supplier }) => ({ role, supplier: supplier && { id: supplier.id, name: supplier.name, fee: supplier.fee, rating: supplier.rating, jobs: supplier.jobs } })),
  }
}

async function escrowOf(db: Db, shootId: string) {
  const [a] = await db.select().from(escrowAccounts).where(eq(escrowAccounts.shootId, shootId))
  return a ? { accountNumber: a.accountNumber, ifsc: a.ifsc, received: a.received, refunded: a.refunded } : null
}

/** Adds each line's escrow share state and check-in time, once funding exists. */
async function withShares<L extends { id: string }>(db: Db, shootId: string, lines: L[]) {
  const rows = await db.select().from(shares).where(eq(shares.shootId, shootId))
  const byLine = new Map(rows.map((r) => [r.lineId, r]))
  return lines.map((l) => {
    const s = byLine.get(l.id)
    return { ...l, share: s ? { state: s.state, checkedInAt: s.checkedInAt, trigger: s.trigger } : null }
  })
}

async function loadSuppliers(db: Db, city: string): Promise<Supplier[]> {
  const rows = await db
    .select({ id: orgs.id, name: orgs.name, p: supplierProfiles })
    .from(supplierProfiles)
    .innerJoin(orgs, eq(orgs.id, supplierProfiles.orgId))
    .where(eq(supplierProfiles.city, city))
  const busy = rows.length ? await db.select().from(supplierBusyDates).where(inArray(supplierBusyDates.orgId, rows.map((r) => r.id))) : []
  return rows.map(({ id, name, p }) => ({
    id, name, role: p.role, city: p.city, verified: p.verified, live: p.live,
    rating: p.rating, jobs: p.jobs, fee: p.fee, gstRegistered: p.gstRegistered,
    busyDates: busy.filter((b) => b.orgId === id).map((b) => b.date),
  }))
}

import { matchCrew, transition, type MatchSupplier } from '@crew/shared'
import { and, asc, eq, inArray } from 'drizzle-orm'
import type { FastifyInstance } from 'fastify'
import { z } from 'zod'
import type { Db } from '../db'
import { memberships, orgs, shootRoles, shoots, supplierBusyDates, supplierProfiles } from '../schema'
import { City } from './agencies'
import { requireUser } from './session'

const Role = z.enum(['studio', 'photo', 'mua', 'gear', 'assist'])

const NewShoot = z.object({
  agencyId: z.string().uuid(),
  brand: z.string().trim().min(1, 'Enter the brand'),
  idea: z.string().trim().min(1, 'Describe the shoot'),
  date: z.string().date('Pick a shoot date'),
  city: City,
  /** Paise. */
  budget: z.number().int().positive('Enter the budget'),
  roles: z.array(z.object({ role: Role, have: z.boolean().optional() })).min(1, 'Pick at least one role'),
})

/** Owners and producers run briefs; finance members do not. */
async function canRunBriefs(db: Db, userId: string, agencyId: string) {
  const [m] = await db
    .select({ role: memberships.role })
    .from(memberships)
    .innerJoin(orgs, eq(orgs.id, memberships.orgId))
    .where(and(eq(memberships.userId, userId), eq(memberships.orgId, agencyId), eq(orgs.kind, 'agency')))
  return m?.role === 'owner' || m?.role === 'producer'
}

export function shootRoutes(app: FastifyInstance, { db }: { db: Db }) {
  app.post('/shoots', async (req, reply) => {
    const user = await requireUser(db, req, reply)
    if (!user) return
    const { roles, ...brief } = NewShoot.parse(req.body)
    if (!(await canRunBriefs(db, user.id, brief.agencyId))) return reply.code(403).send({ error: 'You cannot start briefs for this agency.' })
    const shoot = await db.transaction(async (tx) => {
      const [s] = await tx.insert(shoots).values({ ...brief, createdBy: user.id }).returning()
      await tx.insert(shootRoles).values(roles.map((r, position) => ({ shootId: s.id, position, role: r.role, have: r.have ?? false })))
      return s
    })
    return reply.code(201).send({ id: shoot.id, state: shoot.state })
  })

  app.post<{ Params: { id: string } }>('/shoots/:id/match', async (req, reply) => {
    const user = await requireUser(db, req, reply)
    if (!user) return
    const [shoot] = await db.select().from(shoots).where(eq(shoots.id, req.params.id))
    if (!shoot || !(await canRunBriefs(db, user.id, shoot.agencyId))) return reply.code(404).send({ error: 'Shoot not found.' })

    const step = transition('shoot', shoot.state, 'match')
    if (!step.ok) return reply.code(409).send({ error: step.reason })

    const roles = await db.select().from(shootRoles).where(eq(shootRoles.shootId, shoot.id)).orderBy(asc(shootRoles.position))
    const suppliers = await loadSuppliers(db, shoot.city)
    const result = matchCrew({
      roles: roles.map((r) => ({ role: r.role, have: r.have })),
      suppliers,
      city: shoot.city,
      date: shoot.date,
      budget: shoot.budget,
    })

    await db.transaction(async (tx) => {
      for (const [i, pick] of result.picks.entries()) {
        await tx
          .update(shootRoles)
          .set({ supplierOrgId: pick.supplierId })
          .where(and(eq(shootRoles.shootId, shoot.id), eq(shootRoles.position, roles[i].position)))
      }
      await tx.update(shoots).set({ state: step.to }).where(eq(shoots.id, shoot.id))
    })

    const byId = new Map(suppliers.map((s) => [s.id, s]))
    return reply.send({
      id: shoot.id,
      state: step.to,
      picks: result.picks.map((p) => {
        const s = p.supplierId ? byId.get(p.supplierId) : undefined
        return { role: p.role, supplier: s ? { id: s.id, name: s.name, fee: s.fee, rating: s.rating, jobs: s.jobs } : null }
      }),
      total: result.total,
      gap: result.gap,
    })
  })
}

async function loadSuppliers(db: Db, city: string): Promise<(MatchSupplier & { name: string })[]> {
  const rows = await db
    .select({ id: orgs.id, name: orgs.name, p: supplierProfiles })
    .from(supplierProfiles)
    .innerJoin(orgs, eq(orgs.id, supplierProfiles.orgId))
    .where(eq(supplierProfiles.city, city))
  const busy = rows.length
    ? await db.select().from(supplierBusyDates).where(inArray(supplierBusyDates.orgId, rows.map((r) => r.id)))
    : []
  return rows.map(({ id, name, p }) => ({
    id, name,
    role: p.role, city: p.city, verified: p.verified, live: p.live,
    rating: p.rating, jobs: p.jobs, fee: p.fee, gstRegistered: p.gstRegistered,
    busyDates: busy.filter((b) => b.orgId === id).map((b) => b.date),
  }))
}

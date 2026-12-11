import { and, asc, eq, inArray } from 'drizzle-orm'
import type { FastifyInstance } from 'fastify'
import { z } from 'zod'
import type { Db } from '../db'
import { memberships, orgs, shoots } from '../schema'
import { replaceRole, sendContract } from '../contracts'
import { createShoot, matchShoot, shootView } from '../shoots'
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

/** Agencies where this person may run briefs: owners and producers. */
export async function briefAgencies(db: Db, userId: string) {
  const rows = await db
    .select({ id: orgs.id, role: memberships.role })
    .from(memberships)
    .innerJoin(orgs, eq(orgs.id, memberships.orgId))
    .where(and(eq(memberships.userId, userId), eq(orgs.kind, 'agency')))
  return rows.filter((r) => r.role === 'owner' || r.role === 'producer').map((r) => r.id)
}

export function shootRoutes(app: FastifyInstance, { db }: { db: Db }) {
  app.get('/shoots', async (req, reply) => {
    const user = await requireUser(db, req, reply)
    if (!user) return
    const agencies = await briefAgencies(db, user.id)
    if (!agencies.length) return reply.send([])
    const rows = await db.select({ id: shoots.id }).from(shoots).where(inArray(shoots.agencyId, agencies)).orderBy(asc(shoots.date), asc(shoots.createdAt))
    const views = await Promise.all(rows.map((r) => shootView(db, r.id)))
    return reply.send(views.map((v) => v && {
      id: v.id, brand: v.brand, idea: v.idea, date: v.date, state: v.state, total: v.total, budget: v.budget,
      crew: v.picks.filter((p) => p.supplier).length,
    }))
  })

  app.get<{ Params: { id: string } }>('/shoots/:id', async (req, reply) => {
    const user = await requireUser(db, req, reply)
    if (!user) return
    const view = z.string().uuid().safeParse(req.params.id).success ? await shootView(db, req.params.id) : null
    if (!view || !(await briefAgencies(db, user.id)).includes(view.agencyId)) return reply.code(404).send({ error: 'Shoot not found.' })
    return reply.send(view)
  })

  app.post('/shoots', async (req, reply) => {
    const user = await requireUser(db, req, reply)
    if (!user) return
    const brief = NewShoot.parse(req.body)
    if (!(await briefAgencies(db, user.id)).includes(brief.agencyId)) return reply.code(403).send({ error: 'You cannot start briefs for this agency.' })
    const shoot = await createShoot(db, { ...brief, createdBy: user.id })
    return reply.code(201).send({ id: shoot.id, state: shoot.state })
  })

  app.post<{ Params: { id: string } }>('/shoots/:id/match', async (req, reply) => {
    const user = await requireUser(db, req, reply)
    if (!user) return
    const [shoot] = z.string().uuid().safeParse(req.params.id).success ? await db.select().from(shoots).where(eq(shoots.id, req.params.id)) : []
    if (!shoot || !(await briefAgencies(db, user.id)).includes(shoot.agencyId)) return reply.code(404).send({ error: 'Shoot not found.' })
    const r = await matchShoot(db, shoot)
    if (!r.ok) return reply.code(409).send({ error: r.reason })
    return reply.send(await shootView(db, shoot.id))
  })
}

/** Producer actions on a shoot that needs the caller to run briefs for its agency. */
export function shootActionRoutes(app: FastifyInstance, { db }: { db: Db }) {
  const load = async (userId: string, id: string) => {
    if (!z.string().uuid().safeParse(id).success) return null
    const [shoot] = await db.select().from(shoots).where(eq(shoots.id, id))
    return shoot && (await briefAgencies(db, userId)).includes(shoot.agencyId) ? shoot : null
  }

  app.post<{ Params: { id: string } }>('/shoots/:id/contract', async (req, reply) => {
    const user = await requireUser(db, req, reply)
    if (!user) return
    const shoot = await load(user.id, req.params.id)
    if (!shoot) return reply.code(404).send({ error: 'Shoot not found.' })
    const view = await shootView(db, shoot.id)
    const r = await sendContract(db, shoot, { gap: view!.gap })
    if (!r.ok) return reply.code(r.status).send({ error: r.reason })
    return reply.send(await shootView(db, shoot.id))
  })

  app.post<{ Params: { id: string } }>('/shoots/:id/replace', async (req, reply) => {
    const user = await requireUser(db, req, reply)
    if (!user) return
    const shoot = await load(user.id, req.params.id)
    if (!shoot) return reply.code(404).send({ error: 'Shoot not found.' })
    const { role } = z.object({ role: Role }).parse(req.body)
    const r = await replaceRole(db, shoot, role)
    if (!r.ok) return reply.code(r.status).send({ error: r.reason })
    return reply.send(await shootView(db, shoot.id))
  })
}

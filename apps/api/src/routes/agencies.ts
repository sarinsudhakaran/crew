import type { FastifyInstance } from 'fastify'
import { z } from 'zod'
import type { Db } from '../db'
import { memberships, orgs } from '../schema'
import { requireUser } from './session'

/** v1 runs in Mumbai only (PRD scope). */
export const City = z.enum(['Mumbai'], { message: 'Crew runs in Mumbai for now' })

const NewAgency = z.object({
  name: z.string().trim().min(2, 'Enter the agency name'),
  city: City,
  workEmail: z.string().email('Enter a work email'),
  /** Paise. */
  typicalBudget: z.number().int().positive(),
})

export function agencyRoutes(app: FastifyInstance, { db }: { db: Db }) {
  app.post('/agencies', async (req, reply) => {
    const user = await requireUser(db, req, reply)
    if (!user) return
    const input = NewAgency.parse(req.body)
    const agency = await db.transaction(async (tx) => {
      const [org] = await tx.insert(orgs).values({ kind: 'agency', ...input }).returning()
      await tx.insert(memberships).values({ orgId: org.id, userId: user.id, role: 'owner' })
      return org
    })
    return reply.code(201).send({ id: agency.id, name: agency.name, city: agency.city, role: 'owner' })
  })
}

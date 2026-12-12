import type { FastifyReply, FastifyRequest } from 'fastify'
import type { Db } from '../db'
import { currentUser } from './auth'

export type User = NonNullable<Awaited<ReturnType<typeof currentUser>>>

/** Returns the logged-in user, or sends 401 and returns null. */
export async function requireUser(db: Db, req: FastifyRequest, reply: FastifyReply): Promise<User | null> {
  const user = await currentUser(db, req)
  if (!user) reply.code(401).send({ error: 'Log in first.' })
  return user
}

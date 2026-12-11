import { createHash, randomBytes, randomInt } from 'node:crypto'
import { and, desc, eq, gt, isNull } from 'drizzle-orm'
import type { FastifyInstance, FastifyRequest } from 'fastify'
import { z } from 'zod'
import type { OtpSender } from '../adapters/otp'
import type { Db } from '../db'
import { memberships, orgs, otpChallenges, sessions, users } from '../schema'

export const SESSION_COOKIE = 'crew_session'
const CODE_TTL_MS = 10 * 60 * 1000
const SESSION_DAYS = 30
const MAX_ATTEMPTS = 5

const sha256 = (s: string) => createHash('sha256').update(s).digest('hex')
/** An Indian mobile number in E.164: +91 then 10 digits starting 6–9. */
const Phone = z.string().regex(/^\+91[6-9]\d{9}$/, 'Enter a 10-digit Indian mobile number')

export function authRoutes(app: FastifyInstance, { db, otp, fixedOtp }: { db: Db; otp: OtpSender; fixedOtp?: string }) {
  app.post('/auth/otp/start', async (req, reply) => {
    const { phone } = z.object({ phone: Phone }).parse(req.body)
    const code = fixedOtp ?? String(randomInt(0, 1_000_000)).padStart(6, '0')
    await db.insert(otpChallenges).values({ phone, codeHash: sha256(`${phone}:${code}`), expiresAt: new Date(Date.now() + CODE_TTL_MS) })
    await otp.send(phone, code)
    return reply.send({ sent: true })
  })

  app.post('/auth/otp/verify', async (req, reply) => {
    const { phone, code } = z.object({ phone: Phone, code: z.string().regex(/^\d{6}$/) }).parse(req.body)
    const [challenge] = await db
      .select()
      .from(otpChallenges)
      .where(and(eq(otpChallenges.phone, phone), isNull(otpChallenges.usedAt), gt(otpChallenges.expiresAt, new Date())))
      .orderBy(desc(otpChallenges.createdAt))
      .limit(1)
    if (!challenge || challenge.attempts >= MAX_ATTEMPTS) return reply.code(401).send({ error: 'Code expired. Ask for a new one.' })
    if (challenge.codeHash !== sha256(`${phone}:${code}`)) {
      await db.update(otpChallenges).set({ attempts: challenge.attempts + 1 }).where(eq(otpChallenges.id, challenge.id))
      return reply.code(401).send({ error: 'That code is wrong.' })
    }
    await db.update(otpChallenges).set({ usedAt: new Date() }).where(eq(otpChallenges.id, challenge.id))

    const [user] = await db
      .insert(users)
      .values({ phone })
      .onConflictDoUpdate({ target: users.phone, set: { phone } })
      .returning()
    const token = randomBytes(32).toString('base64url')
    await db.insert(sessions).values({ tokenHash: sha256(token), userId: user.id, expiresAt: new Date(Date.now() + SESSION_DAYS * 864e5) })
    reply.setCookie(SESSION_COOKIE, token, { httpOnly: true, sameSite: 'lax', secure: 'auto', path: '/', maxAge: SESSION_DAYS * 86400, signed: true })
    return reply.send({ user: { id: user.id, phone: user.phone, name: user.name } })
  })

  app.post('/auth/logout', async (req, reply) => {
    const raw = req.cookies[SESSION_COOKIE]
    const token = raw ? req.unsignCookie(raw).value : null
    if (token) await db.delete(sessions).where(eq(sessions.tokenHash, sha256(token)))
    reply.clearCookie(SESSION_COOKIE, { path: '/' })
    return reply.send({ ok: true })
  })

  app.get('/me', async (req, reply) => {
    const user = await currentUser(db, req)
    if (!user) return reply.code(401).send({ error: 'Log in first.' })
    const myOrgs = await db
      .select({ id: orgs.id, kind: orgs.kind, name: orgs.name, role: memberships.role })
      .from(memberships)
      .innerJoin(orgs, eq(orgs.id, memberships.orgId))
      .where(eq(memberships.userId, user.id))
    return reply.send({ id: user.id, phone: user.phone, name: user.name, staff: user.staff, orgs: myOrgs })
  })
}

export async function currentUser(db: Db, req: FastifyRequest) {
  const raw = req.cookies[SESSION_COOKIE]
  if (!raw) return null
  const { valid, value } = req.unsignCookie(raw)
  if (!valid || !value) return null
  const [row] = await db
    .select({ user: users })
    .from(sessions)
    .innerJoin(users, eq(users.id, sessions.userId))
    .where(and(eq(sessions.tokenHash, sha256(value)), gt(sessions.expiresAt, new Date())))
    .limit(1)
  return row?.user ?? null
}

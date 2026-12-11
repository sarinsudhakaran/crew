import cookie from '@fastify/cookie'
import Fastify from 'fastify'
import { ZodError } from 'zod'
import type { OtpSender } from './adapters/otp'
import { dbUp, type Db } from './db'
import { agencyRoutes } from './routes/agencies'
import { authRoutes } from './routes/auth'
import { shootRoutes } from './routes/shoots'

export interface AppOptions {
  db: Db
  otp: OtpSender
  cookieSecret: string
  /** Demo only: every OTP is this code. Never set in production. */
  fixedOtp?: string
}

export async function buildApp({ db, otp, cookieSecret, fixedOtp }: AppOptions) {
  const app = Fastify({ logger: false })
  await app.register(cookie, { secret: cookieSecret })

  app.setErrorHandler((err, _req, reply) => {
    if (err instanceof ZodError) return reply.code(400).send({ error: err.issues[0]?.message ?? 'Invalid request' })
    reply.log.error(err)
    return reply.code(500).send({ error: 'Something went wrong. Try again.' })
  })

  app.get('/health', async (_req, reply) => {
    const up = await dbUp(db)
    return reply.code(up ? 200 : 503).send({ ok: up, db: up ? 'up' : 'down' })
  })

  authRoutes(app, { db, otp, fixedOtp })
  agencyRoutes(app, { db })
  shootRoutes(app, { db })
  return app
}

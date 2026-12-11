import cookie from '@fastify/cookie'
import fastifyStatic from '@fastify/static'
import Fastify from 'fastify'
import { ZodError } from 'zod'
import { stubEscrow, type EscrowBank } from './adapters/escrow'
import { stubKyc, type KycChecker } from './adapters/kyc'
import { stubNbfc, type Nbfc } from './adapters/nbfc'
import type { OtpSender } from './adapters/otp'
import { dbUp, type Db } from './db'
import { agencyRoutes } from './routes/agencies'
import { authRoutes } from './routes/auth'
import { shootActionRoutes, shootRoutes } from './routes/shoots'
import { moneyRoutes } from './routes/money'
import { supplierRoutes } from './routes/suppliers'
import { DEMO_ACCOUNTS } from './seed'

export interface AppOptions {
  db: Db
  otp: OtpSender
  /** PAN and bank checks; the stub is used until a vendor is chosen. */
  kyc?: KycChecker
  escrow?: EscrowBank
  nbfc?: Nbfc
  /** Current time; tests pin it. */
  clock?: () => Date
  /** Demo controls (simulate a bank credit) and shoot-day-on-any-date. Never in production with real users. */
  devTools?: boolean
  cookieSecret: string
  /** Demo only: every OTP is this code. Never set in production. */
  fixedOtp?: string
  /** Folder with the built web app. When set, the API serves it on the same origin. */
  webDist?: string
}

export async function buildApp({ db, otp, kyc = stubKyc, escrow = stubEscrow, nbfc = stubNbfc, clock = () => new Date(), devTools = false, cookieSecret, fixedOtp, webDist }: AppOptions) {
  const app = Fastify({ logger: false })
  await app.register(cookie, { secret: cookieSecret })

  app.setErrorHandler((err, _req, reply) => {
    if (err instanceof ZodError) return reply.code(400).send({ error: err.issues[0]?.message ?? 'Invalid request' })
    reply.log.error(err)
    return reply.code(500).send({ error: 'Something went wrong. Try again.' })
  })

  await app.register(
    async (api) => {
      api.get('/health', async (_req, reply) => {
        const up = await dbUp(db)
        return reply.code(up ? 200 : 503).send({ ok: up, db: up ? 'up' : 'down' })
      })
      authRoutes(api, { db, otp, fixedOtp })
      agencyRoutes(api, { db })
      shootRoutes(api, { db })
      shootActionRoutes(api, { db })
      supplierRoutes(api, { db, kyc })
      moneyRoutes(api, { db, escrow, nbfc, clock, devTools, demoDates: devTools && !!fixedOtp })
      // Demo mode only: lets the login screen offer one-tap demo accounts.
      if (fixedOtp) api.get('/demo', async () => ({ code: fixedOtp, accounts: DEMO_ACCOUNTS }))
    },
    { prefix: '/api' },
  )

  if (webDist) await app.register(fastifyStatic, { root: webDist, wildcard: false })

  app.setNotFoundHandler((req, reply) => {
    // App routes such as /app/brief are client-side; send the web app and let it route.
    if (webDist && req.method === 'GET' && !req.url.startsWith('/api/')) return reply.sendFile('index.html')
    return reply.code(404).send({ error: 'Not found' })
  })
  return app
}

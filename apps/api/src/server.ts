import { existsSync } from 'node:fs'
import { logOtp } from './adapters/otp'
import { buildApp } from './app'
import { runJobs } from './jobs'
import { createDb } from './db'
import { seedDemo } from './seed'

const env = process.env
const production = env.NODE_ENV === 'production'

const cookieSecret = env.COOKIE_SECRET ?? (production ? '' : 'dev-only-cookie-secret-change-me-please')
if (cookieSecret.length < 32) {
  console.error('COOKIE_SECRET must be set to at least 32 characters.')
  process.exit(1)
}

const db = await createDb({ url: env.DATABASE_URL ?? new URL('../.data/pglite', import.meta.url).pathname })
if (env.SEED_DEMO === '1') console.log('[seed]', await seedDemo(db))

// The repo-root web build, when it exists, is served on the same origin as the API.
const webDist = env.WEB_DIST ?? new URL('../../../dist', import.meta.url).pathname
// Demo mode (fixed OTP) also turns on the demo bank controls and shoot day on any date.
const devTools = !!env.OTP_FIXED_CODE
const app = await buildApp({ db, otp: logOtp, cookieSecret, fixedOtp: env.OTP_FIXED_CODE, devTools, webDist: existsSync(webDist) ? webDist : undefined })
await app.listen({ host: '0.0.0.0', port: Number(env.PORT ?? 4000) })
console.log(`[api] listening on ${env.PORT ?? 4000}`)

// Timers: 3-day auto-approve, 48-hour unfunded alert.
setInterval(() => runJobs(db, new Date(), { publicUrl: env.PUBLIC_URL ?? '' }).catch((e) => console.error('[jobs]', e)), 60_000).unref()

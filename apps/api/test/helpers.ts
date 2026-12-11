import { buildApp } from '../src/app'
import { PGlite } from '@electric-sql/pglite'
import { migratedPglite } from '../src/db'
import type { OtpSender } from '../src/adapters/otp'

/** Records every code it is asked to send, so tests can log in. */
export function recordingOtp() {
  const sent: { phone: string; code: string }[] = []
  const otp: OtpSender = { async send(phone, code) { sent.push({ phone, code }) } }
  return { otp, lastCode: (phone: string) => sent.filter((s) => s.phone === phone).at(-1)?.code }
}

let template: Promise<PGlite> | undefined
/** One migrated in-memory Postgres per test file; each test gets its own clone. */
async function freshDb() {
  template ??= (async () => {
    const pg = new PGlite()
    await migratedPglite(pg)
    return pg
  })()
  return migratedPglite((await (await template).clone()) as PGlite, { migrated: true })
}

/** A fresh app on its own in-memory Postgres. */
export async function testApp() {
  const db = await freshDb()
  const rec = recordingOtp()
  const app = await buildApp({ db, otp: rec.otp, cookieSecret: 'test-secret-test-secret-test-secret' })

  /** Logs a phone in and returns the cookie header to send on later requests. */
  async function login(phone = '+919820000001') {
    await app.inject({ method: 'POST', url: '/api/auth/otp/start', payload: { phone } })
    const res = await app.inject({ method: 'POST', url: '/api/auth/otp/verify', payload: { phone, code: rec.lastCode(phone) } })
    const cookie = res.cookies.find((c) => c.name === 'crew_session')
    return { cookie: `crew_session=${cookie?.value}` }
  }

  return Object.assign(app, { db, lastCode: rec.lastCode, login })
}

import { buildApp } from '../src/app'
import { createHash } from 'node:crypto'
import { existsSync, readdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { PGlite } from '@electric-sql/pglite'
import { migratedPglite } from '../src/db'
import type { OtpSender } from '../src/adapters/otp'

/** Records every code it is asked to send, so tests can log in. */
export function recordingOtp() {
  const sent: { phone: string; code: string }[] = []
  const otp: OtpSender = { async send(phone, code) { sent.push({ phone, code }) } }
  return { otp, lastCode: (phone: string) => sent.filter((s) => s.phone === phone).at(-1)?.code }
}

/**
 * Migrating takes ~2 s, so it happens once per migration set: the migrated database is saved
 * as a snapshot in the OS temp folder, keyed by a hash of the migrations. Each test file loads
 * the snapshot once, and each test gets its own clone.
 */
async function snapshot(): Promise<Blob> {
  const dir = fileURLToPath(new URL('../drizzle', import.meta.url))
  const hash = createHash('sha256')
  for (const f of readdirSync(dir).filter((f) => f.endsWith('.sql')).sort()) hash.update(readFileSync(join(dir, f)))
  const file = join(tmpdir(), `crew-api-test-${hash.digest('hex').slice(0, 16)}.tar`)
  if (existsSync(file)) return new Blob([readFileSync(file)])
  const pg = new PGlite()
  await migratedPglite(pg)
  const dump = await pg.dumpDataDir('none')
  const tmp = `${file}.${process.pid}.tmp`
  writeFileSync(tmp, Buffer.from(await dump.arrayBuffer()))
  renameSync(tmp, file)
  return new Blob([readFileSync(file)])
}

let template: Promise<PGlite> | undefined
async function freshDb() {
  template ??= snapshot().then((loadDataDir) => PGlite.create({ loadDataDir }))
  return migratedPglite((await (await template).clone()) as PGlite, { migrated: true })
}

/** A fresh app on its own in-memory Postgres. */
export async function testApp(opts: { clock?: () => Date } = {}) {
  const db = await freshDb()
  const rec = recordingOtp()
  const app = await buildApp({ db, otp: rec.otp, cookieSecret: 'test-secret-test-secret-test-secret', devTools: true, ...opts })

  /** Logs a phone in and returns the cookie header to send on later requests. */
  async function login(phone = '+919820000001') {
    await app.inject({ method: 'POST', url: '/api/auth/otp/start', payload: { phone } })
    const res = await app.inject({ method: 'POST', url: '/api/auth/otp/verify', payload: { phone, code: rec.lastCode(phone) } })
    const cookie = res.cookies.find((c) => c.name === 'crew_session')
    return { cookie: `crew_session=${cookie?.value}` }
  }

  return Object.assign(app, { db, lastCode: rec.lastCode, login })
}

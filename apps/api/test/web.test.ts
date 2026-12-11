import { mkdtempSync, writeFileSync, mkdirSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { buildApp } from '../src/app'
import { testApp } from './helpers'

function fakeWebBuild() {
  const dir = mkdtempSync(join(tmpdir(), 'crew-web-'))
  writeFileSync(join(dir, 'index.html'), '<!doctype html><title>Crew</title>')
  mkdirSync(join(dir, 'assets'))
  writeFileSync(join(dir, 'assets', 'app.js'), 'console.log(1)')
  return dir
}

describe('one origin for web and API', () => {
  it('serves the web build, sends app routes to index.html, and keeps unknown /api paths as 404 JSON', async () => {
    const base = await testApp()
    const app = await buildApp({ db: base.db, otp: { async send() {} }, cookieSecret: 'x'.repeat(32), webDist: fakeWebBuild() })

    expect((await app.inject({ url: '/assets/app.js' })).body).toBe('console.log(1)')
    const deep = await app.inject({ url: '/app/brief' })
    expect(deep.statusCode).toBe(200)
    expect(deep.body).toContain('<title>Crew</title>')
    const missing = await app.inject({ url: '/api/nope' })
    expect(missing.statusCode).toBe(404)
    expect(missing.json()).toEqual({ error: 'Not found' })
  })
})

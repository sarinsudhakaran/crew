import { describe, expect, it } from 'vitest'
import { buildApp } from '../src/app'
import { seedDemo } from '../src/seed'
import { testApp } from './helpers'

describe('demo accounts', () => {
  it('lists the demo accounts and code in demo mode, and Riya logs in to Frame & Co.', async () => {
    const base = await testApp()
    await seedDemo(base.db)
    const app = await buildApp({ db: base.db, otp: { async send() {} }, cookieSecret: 'x'.repeat(32), fixedOtp: '123456' })

    const demo = (await app.inject({ url: '/api/demo' })).json()
    expect(demo.code).toBe('123456')
    expect(demo.accounts).toEqual([
      { phone: '+919820000001', name: 'Riya Kapoor', role: 'Producer at Frame & Co.' },
      { phone: null, name: 'New user', role: 'Starts from sign-up' },
    ])

    await app.inject({ method: 'POST', url: '/api/auth/otp/start', payload: { phone: '+919820000001' } })
    const login = await app.inject({ method: 'POST', url: '/api/auth/otp/verify', payload: { phone: '+919820000001', code: '123456' } })
    const cookie = login.cookies.find((c) => c.name === 'crew_session')!
    const me = (await app.inject({ url: '/api/me', headers: { cookie: `crew_session=${cookie.value}` } })).json()
    expect(me).toMatchObject({ name: 'Riya Kapoor', orgs: [{ kind: 'agency', name: 'Frame & Co.', role: 'owner' }] })
  })

  it('hides /api/demo when demo mode is off', async () => {
    const app = await testApp()
    expect((await app.inject({ url: '/api/demo' })).statusCode).toBe(404)
  })
})

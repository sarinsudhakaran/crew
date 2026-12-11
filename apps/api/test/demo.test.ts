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
    expect(demo.accounts.map((a: any) => a.name)).toEqual(['Riya Kapoor', 'Sameer Rao', 'Ira Menon', 'New user'])
    expect(demo.accounts.at(-1).phone).toBeNull()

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

  it('gives Sameer a booking request on Lumen Skin, with three suppliers already signed', async () => {
    const base = await testApp()
    await seedDemo(base.db)
    await seedDemo(base.db)
    const app = await buildApp({ db: base.db, otp: { async send() {} }, cookieSecret: 'x'.repeat(32), fixedOtp: '123456' })
    const login = async (phone: string) => {
      await app.inject({ method: 'POST', url: '/api/auth/otp/start', payload: { phone } })
      const r = await app.inject({ method: 'POST', url: '/api/auth/otp/verify', payload: { phone, code: '123456' } })
      return `crew_session=${r.cookies.find((c) => c.name === 'crew_session')!.value}`
    }
    const sameer = await login('+919820000002')
    const bookings = (await app.inject({ url: '/api/bookings', headers: { cookie: sameer } })).json()
    expect(bookings.map((b: any) => [b.brand, b.status])).toEqual([['Lumen Skin', 'pending']])
    expect((await app.inject({ url: '/api/supplier', headers: { cookie: sameer } })).json().kyc.status).toBe('verified')

    const ira = await login('+919820000003')
    expect((await app.inject({ url: '/api/supplier', headers: { cookie: ira } })).json().kyc).toBeNull()

    const riya = await login('+919820000001')
    const lumen = (await app.inject({ url: '/api/shoots', headers: { cookie: riya } })).json()[0]
    const view = (await app.inject({ url: `/api/shoots/${lumen.id}`, headers: { cookie: riya } })).json()
    expect(view.state).toBe('contract_sent')
    expect(view.lines.map((l: any) => [l.role, l.status])).toEqual([
      ['studio', 'signed'], ['photo', 'pending'], ['mua', 'pending'], ['gear', 'signed'], ['assist', 'signed'],
    ])
  })
})

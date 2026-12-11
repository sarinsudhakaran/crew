import { describe, expect, it } from 'vitest'
import { buildApp } from '../src/app'
import { seedDemo } from '../src/seed'
import { testApp } from './helpers'

/** Seeded app in demo mode, logged in as Riya. */
async function asRiya() {
  const base = await testApp()
  await seedDemo(base.db)
  const app = await buildApp({ db: base.db, otp: { async send() {} }, cookieSecret: 'x'.repeat(32), fixedOtp: '123456' })
  await app.inject({ method: 'POST', url: '/api/auth/otp/start', payload: { phone: '+919820000001' } })
  const login = await app.inject({ method: 'POST', url: '/api/auth/otp/verify', payload: { phone: '+919820000001', code: '123456' } })
  const cookie = `crew_session=${login.cookies.find((c) => c.name === 'crew_session')!.value}`
  return { app, db: base.db, cookie }
}

describe('Riya\'s shoots', () => {
  it('lists the seeded shoots by date, with state and brand total', async () => {
    const { app, cookie } = await asRiya()
    const list = (await app.inject({ url: '/api/shoots', headers: { cookie } })).json()
    expect(list.map((s: any) => [s.brand, s.date, s.state])).toEqual([
      ['Lumen Skin', '2026-12-17', 'contract_sent'],
      ['Kora Jewellery', '2027-01-08', 'matched'],
      ['Nimbu Sodas', '2027-01-22', 'draft'],
    ])
    expect(list[0].total).toBeGreaterThan(0)
    expect(list[2].total).toBe(0)
  })

  it('opens one shoot with its crew, and seeding again adds nothing', async () => {
    const { app, db, cookie } = await asRiya()
    await seedDemo(db)
    const list = (await app.inject({ url: '/api/shoots', headers: { cookie } })).json()
    expect(list).toHaveLength(3)

    const kora = (await app.inject({ url: `/api/shoots/${list[1].id}`, headers: { cookie } })).json()
    expect(kora).toMatchObject({ brand: 'Kora Jewellery', state: 'matched', gap: 0 })
    expect(kora.picks.map((p: any) => [p.role, Boolean(p.supplier)])).toEqual([
      ['studio', true], ['photo', true], ['mua', true], ['gear', true], ['assist', false],
    ])
  })

  it('does not show another agency\'s shoots', async () => {
    const { app } = await asRiya()
    await app.inject({ method: 'POST', url: '/api/auth/otp/start', payload: { phone: '+919820000077' } })
    const login = await app.inject({ method: 'POST', url: '/api/auth/otp/verify', payload: { phone: '+919820000077', code: '123456' } })
    const cookie = `crew_session=${login.cookies.find((c) => c.name === 'crew_session')!.value}`
    expect((await app.inject({ url: '/api/shoots', headers: { cookie } })).json()).toEqual([])
  })
})

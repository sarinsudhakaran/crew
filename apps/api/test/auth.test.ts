import { describe, expect, it } from 'vitest'
import { testApp } from './helpers'

const PHONE = '+919820000001'

describe('phone OTP login', () => {
  it('sends a 6-digit code, logs in with it, and keeps the session in a cookie', async () => {
    const app = await testApp()

    const start = await app.inject({ method: 'POST', url: '/api/auth/otp/start', payload: { phone: PHONE } })
    expect(start.statusCode).toBe(200)
    expect(app.lastCode(PHONE)).toMatch(/^\d{6}$/)

    const verify = await app.inject({ method: 'POST', url: '/api/auth/otp/verify', payload: { phone: PHONE, code: app.lastCode(PHONE) } })
    expect(verify.statusCode).toBe(200)
    const cookie = verify.cookies.find((c) => c.name === 'crew_session')
    expect(cookie).toMatchObject({ httpOnly: true, maxAge: 30 * 24 * 60 * 60 })

    const me = await app.inject({ method: 'GET', url: '/api/me', headers: { cookie: `crew_session=${cookie!.value}` } })
    expect(me.statusCode).toBe(200)
    expect(me.json()).toMatchObject({ phone: PHONE })
  })

  it('rejects a wrong code, and locks the code after 5 wrong tries', async () => {
    const app = await testApp()
    await app.inject({ method: 'POST', url: '/api/auth/otp/start', payload: { phone: PHONE } })
    const right = app.lastCode(PHONE)!
    const wrong = right === '111111' ? '222222' : '111111'
    for (let i = 0; i < 5; i++) {
      const r = await app.inject({ method: 'POST', url: '/api/auth/otp/verify', payload: { phone: PHONE, code: wrong } })
      expect(r.statusCode).toBe(401)
    }
    const late = await app.inject({ method: 'POST', url: '/api/auth/otp/verify', payload: { phone: PHONE, code: right } })
    expect(late.statusCode).toBe(401)
  })

  it('refuses a number that is not an Indian mobile', async () => {
    const app = await testApp()
    const r = await app.inject({ method: 'POST', url: '/api/auth/otp/start', payload: { phone: '12345' } })
    expect(r.statusCode).toBe(400)
    expect(r.json().error).toMatch(/10-digit/)
  })

  it('answers 401 on /me without a session', async () => {
    const app = await testApp()
    expect((await app.inject({ method: 'GET', url: '/api/me' })).statusCode).toBe(401)
  })

  it('logs out: the session stops working', async () => {
    const app = await testApp()
    const { cookie } = await app.login()
    const out = await app.inject({ method: 'POST', url: '/api/auth/logout', headers: { cookie } })
    expect(out.statusCode).toBe(200)
    expect((await app.inject({ method: 'GET', url: '/api/me', headers: { cookie } })).statusCode).toBe(401)
  })
})

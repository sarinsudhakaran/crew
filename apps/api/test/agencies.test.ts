import { describe, expect, it } from 'vitest'
import { testApp } from './helpers'

describe('POST /agencies', () => {
  it('creates the agency and makes the caller its owner', async () => {
    const app = await testApp()
    const { cookie } = await app.login()

    const res = await app.inject({
      method: 'POST', url: '/api/agencies', headers: { cookie },
      payload: { name: 'Frame & Co.', city: 'Mumbai', workEmail: 'riya@frameandco.in', typicalBudget: 15000000 },
    })
    expect(res.statusCode).toBe(201)
    const agency = res.json()
    expect(agency).toMatchObject({ name: 'Frame & Co.', city: 'Mumbai', role: 'owner' })

    const me = await app.inject({ method: 'GET', url: '/api/me', headers: { cookie } })
    expect(me.json().orgs).toEqual([{ id: agency.id, kind: 'agency', name: 'Frame & Co.', role: 'owner' }])
  })

  it('needs a login', async () => {
    const app = await testApp()
    const res = await app.inject({ method: 'POST', url: '/api/agencies', payload: { name: 'X', city: 'Mumbai', workEmail: 'a@b.in', typicalBudget: 1 } })
    expect(res.statusCode).toBe(401)
  })
})

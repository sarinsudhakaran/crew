import { describe, expect, it } from 'vitest'
import { seedDemo } from '../src/seed'
import { testApp } from './helpers'

describe('demo seed', () => {
  it('gives a ₹1,50,000 Mumbai brief a full crew within budget, and seeds only once', async () => {
    const app = await testApp()
    expect(await seedDemo(app.db)).toEqual({ suppliers: 45 })
    expect(await seedDemo(app.db)).toEqual({ suppliers: 0 })

    const { cookie } = await app.login()
    const agency = await app.inject({ method: 'POST', url: '/api/agencies', headers: { cookie }, payload: { name: 'Frame & Co.', city: 'Mumbai', workEmail: 'riya@frameandco.in', typicalBudget: 15000000 } })
    const shoot = await app.inject({
      method: 'POST', url: '/api/shoots', headers: { cookie },
      payload: {
        agencyId: agency.json().id, brand: 'Lumen Skin', idea: 'Lookbook', date: '2026-12-17', city: 'Mumbai', budget: 15000000,
        roles: ['studio', 'photo', 'mua', 'gear', 'assist'].map((role) => ({ role })),
      },
    })
    const matched = (await app.inject({ method: 'POST', url: `/api/shoots/${shoot.json().id}/match`, headers: { cookie } })).json()
    expect(matched.picks.every((p: { supplier: unknown }) => p.supplier)).toBe(true)
    expect(matched.total).toBeLessThanOrEqual(15000000)
    expect(matched.gap).toBe(0)
  })
})

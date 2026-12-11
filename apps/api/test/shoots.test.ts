import { describe, expect, it } from 'vitest'
import { addSupplier } from '../src/seed'
import { testApp } from './helpers'

const rupees = (n: number) => n * 100

/** Logs in as an agency owner and returns the cookie and agency id. */
async function agencyOwner(app: Awaited<ReturnType<typeof testApp>>) {
  const { cookie } = await app.login()
  const res = await app.inject({
    method: 'POST', url: '/api/agencies', headers: { cookie },
    payload: { name: 'Frame & Co.', city: 'Mumbai', workEmail: 'riya@frameandco.in', typicalBudget: rupees(150000) },
  })
  return { cookie, agencyId: res.json().id as string }
}

const BRIEF = {
  brand: 'Lumen Skin',
  idea: 'Skincare launch lookbook, 4 looks, 20 images',
  date: '2026-12-17',
  city: 'Mumbai',
  budget: rupees(150000),
  roles: [{ role: 'studio' }, { role: 'photo' }, { role: 'mua' }, { role: 'gear' }, { role: 'assist' }],
}

describe('brief to matched crew', () => {
  it('matches the PRD default crew for a ₹1,50,000 brief: the brand pays ₹1,36,926', async () => {
    const app = await testApp()
    // PRD default crew: studio, photographer and gear have a GSTIN; makeup and assistants do not.
    await addSupplier(app.db, { name: 'Bandra Light Studio', role: 'studio', fee: rupees(28000), gstRegistered: true })
    await addSupplier(app.db, { name: 'Sameer Rao', role: 'photo', fee: rupees(48000), gstRegistered: true })
    await addSupplier(app.db, { name: 'Ira Menon', role: 'mua', fee: rupees(16000) })
    await addSupplier(app.db, { name: 'Lensworks Rentals', role: 'gear', fee: rupees(14000), gstRegistered: true })
    await addSupplier(app.db, { name: 'Two assistants', role: 'assist', fee: rupees(8000) })
    const { cookie, agencyId } = await agencyOwner(app)

    const created = await app.inject({ method: 'POST', url: '/api/shoots', headers: { cookie }, payload: { agencyId, ...BRIEF } })
    expect(created.statusCode).toBe(201)
    expect(created.json()).toMatchObject({ state: 'draft' })

    const matched = await app.inject({ method: 'POST', url: `/api/shoots/${created.json().id}/match`, headers: { cookie } })
    expect(matched.statusCode).toBe(200)
    const body = matched.json()
    expect(body.state).toBe('matched')
    expect(body.picks.map((p: { role: string; supplier: { name: string } | null }) => [p.role, p.supplier?.name])).toEqual([
      ['studio', 'Bandra Light Studio'],
      ['photo', 'Sameer Rao'],
      ['mua', 'Ira Menon'],
      ['gear', 'Lensworks Rentals'],
      ['assist', 'Two assistants'],
    ])
    expect(body.total).toBe(rupees(136926))
    expect(body.gap).toBe(0)
  })

  it('never picks a supplier who is busy on the shoot date', async () => {
    const app = await testApp()
    await addSupplier(app.db, { name: 'Busy Studio', role: 'studio', fee: rupees(20000), rating: 5, jobs: 60, busyDates: ['2026-12-17'] })
    await addSupplier(app.db, { name: 'Free Studio', role: 'studio', fee: rupees(28000) })
    const { cookie, agencyId } = await agencyOwner(app)
    const created = await app.inject({ method: 'POST', url: '/api/shoots', headers: { cookie }, payload: { agencyId, ...BRIEF, roles: [{ role: 'studio' }] } })
    const matched = await app.inject({ method: 'POST', url: `/api/shoots/${created.json().id}/match`, headers: { cookie } })
    expect(matched.json().picks[0].supplier.name).toBe('Free Studio')
  })

  it('refuses a brief for an agency the caller does not belong to', async () => {
    const app = await testApp()
    const { agencyId } = await agencyOwner(app)
    const stranger = await app.login('+919820000002')
    const res = await app.inject({ method: 'POST', url: '/api/shoots', headers: stranger, payload: { agencyId, ...BRIEF } })
    expect(res.statusCode).toBe(403)
  })
})

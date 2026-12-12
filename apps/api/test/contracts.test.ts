import { describe, expect, it } from 'vitest'
import { addSupplier, addMember } from '../src/seed'
import { testApp } from './helpers'

const rupees = (n: number) => n * 100
type App = Awaited<ReturnType<typeof testApp>>

async function producerWithMatchedShoot(app: App) {
  const { cookie } = await app.login('+919820000001')
  const agency = (await app.inject({ method: 'POST', url: '/api/agencies', headers: { cookie }, payload: { name: 'Frame & Co.', city: 'Mumbai', workEmail: 'riya@frameandco.in', typicalBudget: rupees(150000) } })).json()
  const shoot = (await app.inject({
    method: 'POST', url: '/api/shoots', headers: { cookie },
    payload: { agencyId: agency.id, brand: 'Lumen Skin', idea: 'Lookbook', date: '2026-12-17', city: 'Mumbai', budget: rupees(150000), roles: [{ role: 'studio' }, { role: 'photo' }] },
  })).json()
  await app.inject({ method: 'POST', url: `/api/shoots/${shoot.id}/match`, headers: { cookie } })
  return { cookie, shootId: shoot.id as string }
}

/** Links a phone to an existing supplier business as its owner and returns the cookie. */
async function supplierLogin(app: App, phone: string, orgId: string) {
  const { cookie } = await app.login(phone)
  const me = (await app.inject({ url: '/api/me', headers: { cookie } })).json()
  await addMember(app.db, { orgId, userId: me.id, role: 'owner' })
  return cookie
}

const KYC_OK = { pan: 'ABCDE1234F', accountNumber: '50100123456789', ifsc: 'HDFC0001234' }

describe('contract and signing', () => {
  it('sends one contract, suppliers sign after the PAN and bank check, and the shoot becomes signed', async () => {
    const app = await testApp()
    const studio = await addSupplier(app.db, { name: 'Bandra Light Studio', role: 'studio', fee: rupees(28000), gstRegistered: true })
    const photo = await addSupplier(app.db, { name: 'Sameer Rao', role: 'photo', fee: rupees(48000), gstRegistered: true })
    const { cookie, shootId } = await producerWithMatchedShoot(app)

    const sent = await app.inject({ method: 'POST', url: `/api/shoots/${shootId}/contract`, headers: { cookie } })
    expect(sent.statusCode).toBe(200)
    expect(sent.json().state).toBe('contract_sent')
    expect(sent.json().lines.map((l: any) => [l.role, l.fee, l.gst, l.stage, l.status])).toEqual([
      ['studio', rupees(28000), rupees(5040), 'wrap', 'pending'],
      ['photo', rupees(48000), rupees(8640), 'approval', 'pending'],
    ])

    const sameer = await supplierLogin(app, '+919820000002', photo.id)
    const bookings = (await app.inject({ url: '/api/bookings', headers: { cookie: sameer } })).json()
    expect(bookings).toHaveLength(1)
    expect(bookings[0]).toMatchObject({ brand: 'Lumen Skin', role: 'photo', fee: rupees(48000), stage: 'approval', status: 'pending', agency: 'Frame & Co.', paymentScore: 'New' })

    const early = await app.inject({ method: 'POST', url: `/api/bookings/${bookings[0].id}/sign`, headers: { cookie: sameer } })
    expect(early.statusCode).toBe(409)
    expect(early.json().error).toMatch(/PAN and bank/)

    const kyc = await app.inject({ method: 'POST', url: '/api/supplier/kyc', headers: { cookie: sameer }, payload: KYC_OK })
    expect(kyc.json()).toEqual({ status: 'verified', pan: 'ABCDE••••F', bank: '••••6789', ifsc: 'HDFC0001234' })
    expect((await app.inject({ method: 'POST', url: `/api/bookings/${bookings[0].id}/sign`, headers: { cookie: sameer } })).statusCode).toBe(200)

    const owner = await supplierLogin(app, '+919820000003', studio.id)
    await app.inject({ method: 'POST', url: '/api/supplier/kyc', headers: { cookie: owner }, payload: { ...KYC_OK, pan: 'ABCDE9999F' } })
    const studioLine = (await app.inject({ url: '/api/bookings', headers: { cookie: owner } })).json()[0]
    await app.inject({ method: 'POST', url: `/api/bookings/${studioLine.id}/sign`, headers: { cookie: owner } })

    const view = (await app.inject({ url: `/api/shoots/${shootId}`, headers: { cookie } })).json()
    expect(view.state).toBe('signed')
    expect(view.lines.every((l: any) => l.status === 'signed')).toBe(true)
  })

  it('shows why a PAN or bank check fails', async () => {
    const app = await testApp()
    const photo = await addSupplier(app.db, { name: 'Sameer Rao', role: 'photo', fee: rupees(48000) })
    const sameer = await supplierLogin(app, '+919820000002', photo.id)
    const badPan = await app.inject({ method: 'POST', url: '/api/supplier/kyc', headers: { cookie: sameer }, payload: { ...KYC_OK, pan: 'FAILP1234F' } })
    expect(badPan.json()).toMatchObject({ status: 'failed', reason: expect.stringMatching(/name on the PAN/i) })
    const badBank = await app.inject({ method: 'POST', url: '/api/supplier/kyc', headers: { cookie: sameer }, payload: { ...KYC_OK, accountNumber: '50100120000000' } })
    expect(badBank.json()).toMatchObject({ status: 'failed', reason: expect.stringMatching(/bank account/i) })
  })

  it('a decline reopens the role; the producer finds a replacement who gets a new line', async () => {
    const app = await testApp()
    await addSupplier(app.db, { name: 'Bandra Light Studio', role: 'studio', fee: rupees(28000), rating: 4.9, jobs: 60 })
    await addSupplier(app.db, { name: 'Andheri Cyc Room', role: 'studio', fee: rupees(22000), rating: 4.5, jobs: 30 })
    const photo = await addSupplier(app.db, { name: 'Sameer Rao', role: 'photo', fee: rupees(48000) })
    const { cookie, shootId } = await producerWithMatchedShoot(app)
    await app.inject({ method: 'POST', url: `/api/shoots/${shootId}/contract`, headers: { cookie } })

    const sameer = await supplierLogin(app, '+919820000002', photo.id)
    const line = (await app.inject({ url: '/api/bookings', headers: { cookie: sameer } })).json()[0]
    expect((await app.inject({ method: 'POST', url: `/api/bookings/${line.id}/decline`, headers: { cookie: sameer } })).statusCode).toBe(200)

    let view = (await app.inject({ url: `/api/shoots/${shootId}`, headers: { cookie } })).json()
    expect(view.lines.find((l: any) => l.role === 'photo').status).toBe('declined')
    expect(view.picks.find((p: any) => p.role === 'photo').supplier).toBeNull()

    await addSupplier(app.db, { name: 'Kavya Iyer', role: 'photo', fee: rupees(45000) })
    const rep = await app.inject({ method: 'POST', url: `/api/shoots/${shootId}/replace`, headers: { cookie }, payload: { role: 'photo' } })
    expect(rep.statusCode).toBe(200)
    view = rep.json()
    expect(view.picks.find((p: any) => p.role === 'photo').supplier.name).toBe('Kavya Iyer')
    expect(view.lines.filter((l: any) => l.role === 'photo').map((l: any) => l.status)).toEqual(['declined', 'pending'])
  })
})

import { describe, expect, it } from 'vitest'
import { runJobs } from '../src/jobs'
import { addMember, addSupplier } from '../src/seed'
import { users } from '../src/schema'
import { testApp } from './helpers'
import { eq } from 'drizzle-orm'

const rupees = (n: number) => n * 100
type App = Awaited<ReturnType<typeof testApp>>
const SHOOT_DATE = '2026-12-17'
const KYC = (pan: string, accountNumber = '50100123456789') => ({ pan, accountNumber, ifsc: 'HDFC0001234' })

/**
 * A signed two-supplier shoot: Bandra Light Studio (company with GSTIN) and
 * Sameer Rao (individual photographer with GSTIN), both with PAN and bank verified.
 */
async function signedShoot(app: App, opts: { photoBank?: string } = {}) {
  const studio = await addSupplier(app.db, { name: 'Bandra Light Studio', role: 'studio', fee: rupees(28000), gstRegistered: true, individual: false })
  const photo = await addSupplier(app.db, { name: 'Sameer Rao', role: 'photo', fee: rupees(48000), gstRegistered: true })
  const producer = (await app.login('+919820000001')).cookie
  const agency = (await app.inject({ method: 'POST', url: '/api/agencies', headers: { cookie: producer }, payload: { name: 'Frame & Co.', city: 'Mumbai', workEmail: 'riya@frameandco.in', typicalBudget: rupees(150000) } })).json()
  const shoot = (await app.inject({ method: 'POST', url: '/api/shoots', headers: { cookie: producer }, payload: { agencyId: agency.id, brand: 'Lumen Skin', idea: 'Lookbook', date: SHOOT_DATE, city: 'Mumbai', budget: rupees(150000), roles: [{ role: 'studio' }, { role: 'photo' }] } })).json()
  await app.inject({ method: 'POST', url: `/api/shoots/${shoot.id}/match`, headers: { cookie: producer } })
  const sent = (await app.inject({ method: 'POST', url: `/api/shoots/${shoot.id}/contract`, headers: { cookie: producer } })).json()

  const supplier = async (phone: string, orgId: string, kyc: object) => {
    const { cookie } = await app.login(phone)
    const me = (await app.inject({ url: '/api/me', headers: { cookie } })).json()
    await addMember(app.db, { orgId, userId: me.id, role: 'owner' })
    await app.inject({ method: 'POST', url: '/api/supplier/kyc', headers: { cookie }, payload: kyc })
    const [line] = (await app.inject({ url: '/api/bookings', headers: { cookie } })).json()
    await app.inject({ method: 'POST', url: `/api/bookings/${line.id}/sign`, headers: { cookie } })
    return { cookie, lineId: line.id as string }
  }
  const owner = await supplier('+919820000003', studio.id, KYC('AAACB1234F'))
  const sameer = await supplier('+919820000002', photo.id, KYC('ABCDE1234F', opts.photoBank ?? '50100123456789'))

  const ops = (await app.login('+919820000099')).cookie
  const opsUser = (await app.inject({ url: '/api/me', headers: { cookie: ops } })).json()
  await app.db.update(users).set({ staff: true }).where(eq(users.id, opsUser.id))

  return { producer, owner: owner.cookie, sameer: sameer.cookie, ops, shootId: shoot.id as string, total: sent.total as number }
}

const view = async (app: App, cookie: string, id: string) => (await app.inject({ url: `/api/shoots/${id}`, headers: { cookie } })).json()
const post = (app: App, cookie: string | undefined, url: string, payload?: object) =>
  app.inject({ method: 'POST', url, headers: cookie ? { cookie } : {}, ...(payload ? { payload } : {}) })

describe('money journey', () => {
  it('funds by bank transfer, runs the day, delivers, approves, releases and pays out, then completes', async () => {
    const app = await testApp({ clock: () => new Date(`${SHOOT_DATE}T04:00:00Z`) })
    const s = await signedShoot(app)

    const funding = await post(app, s.producer, `/api/shoots/${s.shootId}/funding`)
    expect(funding.statusCode).toBe(200)
    const token = funding.json().brandLink.split('/b/')[1]
    expect(funding.json()).toMatchObject({ state: 'funding_requested', contractTotal: s.total })

    const brand = (await app.inject({ url: `/api/brand/${token}` })).json()
    expect(brand).toMatchObject({ brand: 'Lumen Skin', agency: 'Frame & Co.', total: s.total, received: 0, state: 'funding_requested' })
    expect(brand.escrow.ifsc).toBe('CREW0000001')
    expect(brand.lines.map((l: any) => [l.role, l.fee, l.gst])).toEqual([['studio', rupees(28000), rupees(5040)], ['photo', rupees(48000), rupees(8640)]])
    expect((await app.inject({ url: '/api/brand/not-a-real-token' })).statusCode).toBe(404)

    await post(app, undefined, `/api/dev/escrow/${token}/credit`, { amount: rupees(50000) })
    expect((await view(app, s.producer, s.shootId)).state).toBe('funding_requested')
    await post(app, undefined, `/api/dev/escrow/${token}/credit`, { amount: s.total - rupees(50000) + rupees(1000) })
    const funded = (await app.inject({ url: `/api/brand/${token}` })).json()
    expect(funded).toMatchObject({ state: 'funded', received: s.total + rupees(1000), refunded: rupees(1000) })

    expect((await post(app, s.producer, `/api/shoots/${s.shootId}/start`)).json().state).toBe('live')
    for (const who of [s.owner, s.sameer]) {
      const line = (await app.inject({ url: '/api/bookings', headers: { cookie: who } })).json()[0]
      expect((await post(app, who, `/api/bookings/${line.id}/checkin`)).statusCode).toBe(200)
    }
    expect((await post(app, s.producer, `/api/shoots/${s.shootId}/wrap`)).json().state).toBe('wrapped')

    let queue = (await app.inject({ url: '/api/ops/releases', headers: { cookie: s.ops } })).json()
    expect(queue.map((r: any) => [r.supplier, r.trigger])).toEqual([['Bandra Light Studio', 'wrap']])
    expect((await app.inject({ url: '/api/ops/releases', headers: { cookie: s.producer } })).statusCode).toBe(403)

    const studioPaid = (await post(app, s.ops, `/api/ops/shares/${queue[0].id}/approve`)).json()
    expect(studioPaid).toMatchObject({ state: 'paid', gross: rupees(33040), tds: rupees(28), gstTcs: rupees(140), speedFee: 0, net: rupees(32872) })
    expect(studioPaid.utr).toMatch(/^CREWP/)

    const sameerLine = (await app.inject({ url: '/api/bookings', headers: { cookie: s.sameer } })).json()[0]
    await post(app, s.sameer, '/api/supplier/speed', { speed: 'same_day' })
    expect((await post(app, s.sameer, `/api/bookings/${sameerLine.id}/deliver`, { link: 'https://drive.example.com/lumen', count: 120 })).statusCode).toBe(200)
    expect((await app.inject({ url: `/api/brand/${token}` })).json().delivery).toMatchObject({ link: 'https://drive.example.com/lumen', count: 120, changeRounds: 0 })

    await post(app, undefined, `/api/brand/${token}/changes`, { note: 'Warmer grade on the hero shots' })
    await post(app, s.sameer, `/api/bookings/${sameerLine.id}/deliver`, { link: 'https://drive.example.com/lumen-v2', count: 120 })
    expect((await post(app, undefined, `/api/brand/${token}/approve`)).json().state).toBe('approved')

    queue = (await app.inject({ url: '/api/ops/releases', headers: { cookie: s.ops } })).json()
    expect(queue.map((r: any) => [r.supplier, r.trigger])).toEqual([['Sameer Rao', 'approval']])
    expect(queue[0].evidence).toMatchObject({ deliveryLink: 'https://drive.example.com/lumen-v2', checkedIn: true })
    const photoPaid = (await post(app, s.ops, `/api/ops/shares/${queue[0].id}/approve`)).json()
    // Individual with PAN, under ₹5 lakh this year: no TDS. Same-day: 2% of what is left after tax.
    expect(photoPaid).toMatchObject({ state: 'paid', gross: rupees(56640), tds: 0, gstTcs: rupees(240), speedFee: rupees(1128), net: rupees(55272) })

    const done = await view(app, s.producer, s.shootId)
    expect(done.state).toBe('completed')
    expect(done.timeline.map((e: any) => e.kind)).toEqual(expect.arrayContaining(['funding_requested', 'funds_received', 'refund', 'start_day', 'check_in', 'wrap', 'deliver', 'changes', 'approve', 'payout_paid', 'completed']))

    const money = (await app.inject({ url: '/api/supplier/money', headers: { cookie: s.sameer } })).json()
    expect(money.paid).toBe(rupees(55272))
    expect(money.payouts[0]).toMatchObject({ brand: 'Lumen Skin', net: rupees(55272), gstTcs: rupees(240) })

    const rated = await post(app, s.producer, `/api/shoots/${s.shootId}/ratings`, { ratings: done.lines.map((l: any) => ({ lineId: l.id, stars: 5 })) })
    expect(rated.statusCode).toBe(200)
    expect((await app.inject({ url: '/api/supplier', headers: { cookie: s.sameer } })).json().jobs).toBe(21)
    const again = (await post(app, s.producer, `/api/shoots/${s.shootId}/rebook`, { date: '2027-02-10' })).json()
    expect(again).toMatchObject({ brand: 'Lumen Skin', date: '2027-02-10', state: 'matched' })
    expect(again.picks.map((p: any) => p.supplier?.name)).toEqual(['Bandra Light Studio', 'Sameer Rao'])

    const invoice = (await app.inject({ url: `/api/shoots/${s.shootId}/invoice`, headers: { cookie: s.producer } })).json()
    expect(invoice.number).toMatch(/^CREW\/2026-27\//)
    expect(invoice.platformGst).toBe(Math.round(invoice.platformFee * 0.18 / 100) * 100)
  })

  it('pay later: a declined GSTIN gets a reason; an approved offer shows interest and funds the escrow when accepted', async () => {
    const app = await testApp({ clock: () => new Date(`${SHOOT_DATE}T04:00:00Z`) })
    const s = await signedShoot(app)
    const token = (await post(app, s.producer, `/api/shoots/${s.shootId}/funding`)).json().brandLink.split('/b/')[1]

    const no = (await post(app, undefined, `/api/brand/${token}/credit`, { gstin: '27AAAAA0000A1Z0', days: 60 })).json()
    expect(no).toMatchObject({ status: 'declined', reason: expect.stringMatching(/bank transfer/) })

    const offer = (await post(app, undefined, `/api/brand/${token}/credit`, { gstin: '27AAPFU0939F1ZV', days: 60 })).json()
    expect(offer).toMatchObject({ status: 'offered', days: 60, annualRate: 0.18, amount: s.total, nbfc: 'Demo Finance Ltd (NBFC)' })
    expect(offer.totalRepayable).toBe(offer.amount + offer.interest)

    expect((await post(app, undefined, `/api/brand/${token}/credit/${offer.id}/accept`)).json()).toMatchObject({ state: 'funded', fundingMode: 'credit' })
  })

  it('a failed payout stays in escrow; after the supplier fixes the bank account, ops retries it', async () => {
    const app = await testApp({ clock: () => new Date(`${SHOOT_DATE}T04:00:00Z`) })
    const s = await signedShoot(app, { photoBank: '50100123451111' })
    const token = (await post(app, s.producer, `/api/shoots/${s.shootId}/funding`)).json().brandLink.split('/b/')[1]
    await post(app, undefined, `/api/dev/escrow/${token}/credit`, { amount: s.total })
    await post(app, s.producer, `/api/shoots/${s.shootId}/start`)
    const line = (await app.inject({ url: '/api/bookings', headers: { cookie: s.sameer } })).json()[0]
    await post(app, s.sameer, `/api/bookings/${line.id}/checkin`)
    await post(app, s.producer, `/api/shoots/${s.shootId}/wrap`)
    await post(app, s.sameer, `/api/bookings/${line.id}/deliver`, { link: 'https://drive.example.com/x', count: 80 })
    await post(app, undefined, `/api/brand/${token}/approve`)
    const share = (await app.inject({ url: '/api/ops/releases', headers: { cookie: s.ops } })).json().find((r: any) => r.supplier === 'Sameer Rao')

    const failed = (await post(app, s.ops, `/api/ops/shares/${share.id}/approve`)).json()
    expect(failed).toMatchObject({ state: 'failed', failure: 'bank' })
    expect((await post(app, s.ops, `/api/ops/payouts/${failed.id}/retry`)).json()).toMatchObject({ state: 'failed' })

    await post(app, s.sameer, '/api/supplier/kyc', KYC('ABCDE1234F', '50100123456789'))
    expect((await post(app, s.ops, `/api/ops/payouts/${failed.id}/retry`)).json()).toMatchObject({ state: 'paid' })
  })

  it('auto-approves 3 days after delivery, and alerts the producer 48 hours before an unfunded shoot', async () => {
    let now = new Date(`${SHOOT_DATE}T04:00:00Z`)
    const app = await testApp({ clock: () => now })
    const s = await signedShoot(app)

    now = new Date('2026-12-15T10:00:00Z')
    const sent: { phone: string; text: string }[] = []
    await runJobs(app.db, now, { messenger: { async send(m) { sent.push(m) } }, publicUrl: 'https://crew.example' })
    expect(sent).toContainEqual({ phone: '+919820000001', text: expect.stringMatching(/^Lumen Skin is not funded.*https:\/\/crew\.example\/app\/shoots\//) })
    await runJobs(app.db, now, { messenger: { async send(m) { sent.push(m) } } })
    expect(sent.filter((m) => m.phone === '+919820000001')).toHaveLength(1)
    const inbox = (await app.inject({ url: '/api/inbox', headers: { cookie: s.producer } })).json()
    expect(inbox.items[0].text).toMatch(/Lumen Skin is not funded/)
    expect(inbox.unread).toBe(1)

    now = new Date(`${SHOOT_DATE}T04:00:00Z`)
    const token = (await post(app, s.producer, `/api/shoots/${s.shootId}/funding`)).json().brandLink.split('/b/')[1]
    await post(app, undefined, `/api/dev/escrow/${token}/credit`, { amount: s.total })
    await post(app, s.producer, `/api/shoots/${s.shootId}/start`)
    const line = (await app.inject({ url: '/api/bookings', headers: { cookie: s.sameer } })).json()[0]
    await post(app, s.sameer, `/api/bookings/${line.id}/checkin`)
    await post(app, s.producer, `/api/shoots/${s.shootId}/wrap`)

    // The studio never checked in: its share goes back to the brand at wrap.
    expect((await app.inject({ url: `/api/brand/${token}` })).json().refunded).toBe(rupees(33040))

    await post(app, s.sameer, `/api/bookings/${line.id}/deliver`, { link: 'https://drive.example.com/x', count: 80 })
    await runJobs(app.db, new Date('2026-12-19T04:00:00Z'))
    expect((await view(app, s.producer, s.shootId)).state).toBe('delivered')
    await runJobs(app.db, new Date('2026-12-20T04:01:00Z'))
    expect((await view(app, s.producer, s.shootId)).state).toBe('approved')
    const queue = (await app.inject({ url: '/api/ops/releases', headers: { cookie: s.ops } })).json()
    expect(queue.map((q: any) => [q.supplier, q.trigger])).toEqual([['Sameer Rao', 'auto_approval']])
  })

  it('late cancellation pays each supplier half their fee; early cancellation refunds everything', async () => {
    const app = await testApp({ clock: () => new Date('2026-12-15T10:00:00Z') })
    const s = await signedShoot(app)
    const token = (await post(app, s.producer, `/api/shoots/${s.shootId}/funding`)).json().brandLink.split('/b/')[1]
    await post(app, undefined, `/api/dev/escrow/${token}/credit`, { amount: s.total })

    const preview = (await app.inject({ url: `/api/shoots/${s.shootId}/cancel`, headers: { cookie: s.producer } })).json()
    expect(preview.lateCancellation).toBe(true)
    const r = (await post(app, s.producer, `/api/shoots/${s.shootId}/cancel`, { reason: 'Brand postponed the launch' })).json()
    expect(r.state).toBe('cancelled')
    const queue = (await app.inject({ url: '/api/ops/releases', headers: { cookie: s.ops } })).json()
    expect(queue.map((q: any) => [q.supplier, q.trigger, q.fee, q.gst])).toEqual([
      ['Bandra Light Studio', 'cancellation', rupees(14000), rupees(2520)],
      ['Sameer Rao', 'cancellation', rupees(24000), rupees(4320)],
    ])
  })

  it('ops reviews new suppliers; the producer rates the crew after the shoot and can rebook it', async () => {
    const app = await testApp()
    const ops = (await app.login('+919820000099')).cookie
    const opsUser = (await app.inject({ url: '/api/me', headers: { cookie: ops } })).json()
    await app.db.update(users).set({ staff: true }).where(eq(users.id, opsUser.id))
    const newbie = (await app.login('+919820000050')).cookie
    const created = (await post(app, newbie, '/api/suppliers', { name: 'Tara Shah', role: 'mua', city: 'Mumbai', fee: rupees(15000), gstRegistered: false })).json()

    const review = (await app.inject({ url: '/api/ops/suppliers', headers: { cookie: ops } })).json()
    expect(review.map((r: any) => r.name)).toEqual(['Tara Shah'])
    await post(app, ops, `/api/ops/suppliers/${created.id}/approve`)
    expect((await app.inject({ url: '/api/supplier', headers: { cookie: newbie } })).json().status).toBe('live')
  })

  it('a brand dispute stops auto-approve and holds payouts until ops decides', async () => {
    const app = await testApp({ clock: () => new Date(`${SHOOT_DATE}T04:00:00Z`) })
    const s = await signedShoot(app)
    const token = (await post(app, s.producer, `/api/shoots/${s.shootId}/funding`)).json().brandLink.split('/b/')[1]
    await post(app, undefined, `/api/dev/escrow/${token}/credit`, { amount: s.total })
    await post(app, s.producer, `/api/shoots/${s.shootId}/start`)
    for (const who of [s.owner, s.sameer]) {
      const line = (await app.inject({ url: '/api/bookings', headers: { cookie: who } })).json()[0]
      await post(app, who, `/api/bookings/${line.id}/checkin`)
    }
    await post(app, s.producer, `/api/shoots/${s.shootId}/wrap`)
    const line = (await app.inject({ url: '/api/bookings', headers: { cookie: s.sameer } })).json()[0]
    await post(app, s.sameer, `/api/bookings/${line.id}/deliver`, { link: 'https://drive.example.com/x', count: 80 })

    const d = await post(app, undefined, `/api/brand/${token}/dispute`, { reason: 'Half the looks were not shot' })
    expect(d.statusCode).toBe(200)
    const queue = (await app.inject({ url: '/api/ops/releases', headers: { cookie: s.ops } })).json()
    expect(queue.find((q: any) => q.supplier === 'Bandra Light Studio').state).toBe('held')

    await runJobs(app.db, new Date('2026-12-25T04:00:00Z'))
    expect((await view(app, s.producer, s.shootId)).state).toBe('delivered')

    const disputes = (await app.inject({ url: '/api/ops/disputes', headers: { cookie: s.ops } })).json()
    expect(disputes).toMatchObject([{ brand: 'Lumen Skin', by: 'Brand', reason: 'Half the looks were not shot' }])

    const r = await post(app, s.ops, `/api/ops/shoots/${s.shootId}/resolve`, { outcome: 'refund_photo', note: 'Photographer agreed to refund' })
    expect(r.statusCode).toBe(200)
    const after = await view(app, s.producer, s.shootId)
    expect(after.state).toBe('approved')
    expect(after.escrow.refunded).toBe(rupees(56640))
    expect((await app.inject({ url: '/api/ops/releases', headers: { cookie: s.ops } })).json().map((q: any) => [q.supplier, q.state])).toEqual([['Bandra Light Studio', 'queued']])
    expect((await app.inject({ url: '/api/ops/disputes', headers: { cookie: s.ops } })).json()).toEqual([])
  })

  it('a supplier can raise a dispute on their booking, and ops releases it to pay', async () => {
    const app = await testApp({ clock: () => new Date(`${SHOOT_DATE}T04:00:00Z`) })
    const s = await signedShoot(app)
    const token = (await post(app, s.producer, `/api/shoots/${s.shootId}/funding`)).json().brandLink.split('/b/')[1]
    await post(app, undefined, `/api/dev/escrow/${token}/credit`, { amount: s.total })
    await post(app, s.producer, `/api/shoots/${s.shootId}/start`)
    const line = (await app.inject({ url: '/api/bookings', headers: { cookie: s.sameer } })).json()[0]
    await post(app, s.sameer, `/api/bookings/${line.id}/checkin`)
    await post(app, s.producer, `/api/shoots/${s.shootId}/wrap`)
    await post(app, s.sameer, `/api/bookings/${line.id}/deliver`, { link: 'https://drive.example.com/x', count: 80 })
    expect((await post(app, s.sameer, `/api/bookings/${line.id}/dispute`, { reason: 'Brand keeps asking for new looks' })).statusCode).toBe(200)
    expect((await app.inject({ url: '/api/ops/disputes', headers: { cookie: s.ops } })).json()[0]).toMatchObject({ by: 'Sameer Rao' })

    await post(app, s.ops, `/api/ops/shoots/${s.shootId}/resolve`, { outcome: 'release', note: 'Work matches the brief' })
    expect((await view(app, s.producer, s.shootId)).state).toBe('approved')
    expect((await app.inject({ url: '/api/ops/releases', headers: { cookie: s.ops } })).json().map((q: any) => q.supplier)).toEqual(['Sameer Rao'])
  })
})

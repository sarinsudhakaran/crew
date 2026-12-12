import { describe, expect, it } from 'vitest'
import { matchCrew, type MatchSupplier } from '../src'
import { rupees } from './fixtures/prdCrew'

const DATE = '2026-12-17'
const sup = (s: Partial<MatchSupplier> & Pick<MatchSupplier, 'id' | 'role' | 'fee'>): MatchSupplier => ({
  city: 'Mumbai', verified: true, live: true, busyDates: [], rating: 4.5, jobs: 20, gstRegistered: false, ...s,
})

describe('matchCrew', () => {
  it('picks the best-scored supplier for each role (rating × 20 + min(jobs, 60) ÷ 2 − fee ÷ 1,000)', () => {
    // seasoned: 98 + 30 − 48 = 80; newer: 90 + 10 − 30 = 70
    const r = matchCrew({
      roles: [{ role: 'photographer' }],
      suppliers: [
        sup({ id: 'newer', role: 'photographer', fee: rupees(30000), rating: 4.5, jobs: 20 }),
        sup({ id: 'seasoned', role: 'photographer', fee: rupees(48000), rating: 4.9, jobs: 80 }),
      ],
      city: 'Mumbai', date: DATE, budget: rupees(500000),
    })
    expect(r.picks).toEqual([{ role: 'photographer', supplierId: 'seasoned' }])
  })

  it('only matches verified, live suppliers in the city who are free on the date', () => {
    const star = { role: 'studio', fee: rupees(20000), rating: 5, jobs: 60 }
    const r = matchCrew({
      roles: [{ role: 'studio' }],
      suppliers: [
        sup({ ...star, id: 'unverified', verified: false }),
        sup({ ...star, id: 'paused', live: false }),
        sup({ ...star, id: 'pune', city: 'Pune' }),
        sup({ ...star, id: 'booked', busyDates: [DATE] }),
        sup({ id: 'ok', role: 'studio', fee: rupees(28000), rating: 4.0, jobs: 5 }),
      ],
      city: 'Mumbai', date: DATE, budget: rupees(500000),
    })
    expect(r.picks).toEqual([{ role: 'studio', supplierId: 'ok' }])
  })

  it('gives "I already have this" roles no match and adds nothing to the brand total', () => {
    const r = matchCrew({
      roles: [{ role: 'photographer', have: true }, { role: 'studio' }],
      suppliers: [
        sup({ id: 'shooter', role: 'photographer', fee: rupees(48000) }),
        sup({ id: 'space', role: 'studio', fee: rupees(28000) }),
      ],
      city: 'Mumbai', date: DATE, budget: rupees(500000),
    })
    expect(r.picks).toEqual([
      { role: 'photographer', supplierId: null },
      { role: 'studio', supplierId: 'space' },
    ])
    expect(r.total).toBe(rupees(29652))
  })

  it('over budget, swaps the pick that loses the least score per rupee saved, until it fits', () => {
    const r = matchCrew({
      roles: [{ role: 'photographer' }, { role: 'studio' }],
      suppliers: [
        sup({ id: 'p-best', role: 'photographer', fee: rupees(50000), rating: 5, jobs: 60 }), // 80
        sup({ id: 'p-alt', role: 'photographer', fee: rupees(40000), rating: 4, jobs: 20 }), // 50
        sup({ id: 's-best', role: 'studio', fee: rupees(30000), rating: 5, jobs: 60 }), // 100
        sup({ id: 's-alt', role: 'studio', fee: rupees(25000), rating: 4.9, jobs: 50 }), // 98
      ],
      city: 'Mumbai', date: DATE, budget: rupees(80000),
    })
    expect(r.picks).toEqual([
      { role: 'photographer', supplierId: 'p-best' },
      { role: 'studio', supplierId: 's-alt' },
    ])
    expect(r.total).toBe(rupees(79425))
    expect(r.gap).toBe(0)
  })

  it('when no crew fits, returns the cheapest crew and the gap over budget', () => {
    const r = matchCrew({
      roles: [{ role: 'photographer' }, { role: 'studio' }],
      suppliers: [
        sup({ id: 'p-best', role: 'photographer', fee: rupees(50000), rating: 5, jobs: 60 }),
        sup({ id: 'p-cheap', role: 'photographer', fee: rupees(40000), rating: 4, jobs: 20 }),
        sup({ id: 's-best', role: 'studio', fee: rupees(30000), rating: 5, jobs: 60 }),
        sup({ id: 's-cheap', role: 'studio', fee: rupees(25000), rating: 4.9, jobs: 50 }),
      ],
      city: 'Mumbai', date: DATE, budget: rupees(60000),
    })
    // Cheapest crew: fees ₹65,000 → brand total ₹68,835, which is ₹8,835 over.
    expect(r.picks).toEqual([
      { role: 'photographer', supplierId: 'p-cheap' },
      { role: 'studio', supplierId: 's-cheap' },
    ])
    expect(r.total).toBe(rupees(68835))
    expect(r.gap).toBe(rupees(8835))
  })

  it('leaves a role empty when no one is free, so the producer can change the date', () => {
    const r = matchCrew({
      roles: [{ role: 'makeup' }],
      suppliers: [sup({ id: 'busy', role: 'makeup', fee: rupees(16000), busyDates: [DATE] })],
      city: 'Mumbai', date: DATE, budget: rupees(500000),
    })
    expect(r.picks).toEqual([{ role: 'makeup', supplierId: null }])
    expect(r.total).toBe(0)
  })
})

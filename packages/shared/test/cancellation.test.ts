import { describe, expect, it } from 'vitest'
import { settleCancellation } from '../src'
import { PRD_CREW, rupees } from './fixtures/prdCrew'

describe('settleCancellation', () => {
  it('refunds the brand in full, platform fee included, at 72 hours or more before call time', () => {
    const s = settleCancellation({ lines: PRD_CREW, hoursBeforeCall: 72 })
    expect(s.refund).toBe(rupees(136926))
    expect(s.crewKeeps).toBe(0)
    expect(s.suppliers.every((x) => x.amount === 0)).toBe(true)
  })

  it('pays each supplier 50% of their fee inside 72 hours, Crew keeps its fee, the rest is refunded', () => {
    const s = settleCancellation({ lines: PRD_CREW, hoursBeforeCall: 71 })
    expect(s.suppliers).toEqual([
      { role: 'studio', amount: rupees(16520) },
      { role: 'photographer', amount: rupees(28320) },
      { role: 'makeup', amount: rupees(8000) },
      { role: 'gear', amount: rupees(8260) },
      { role: 'assistants', amount: rupees(4000) },
    ])
    expect(s.crewKeeps).toBe(rupees(6726))
    expect(s.refund).toBe(rupees(65100))
  })
})

import { describe, expect, it } from 'vitest'
import { priceShoot } from '../src'
import { PRD_CREW, rupees } from './fixtures/prdCrew'

describe('priceShoot', () => {
  it('reproduces the PRD default crew: the brand pays ₹1,36,926', () => {
    const p = priceShoot({ lines: PRD_CREW })
    expect(p.fees).toBe(rupees(114000))
    expect(p.gstOnFees).toBe(rupees(16200))
    expect(p.platformFee).toBe(rupees(5700))
    expect(p.platformGst).toBe(rupees(1026))
    expect(p.total).toBe(rupees(136926))
  })
})

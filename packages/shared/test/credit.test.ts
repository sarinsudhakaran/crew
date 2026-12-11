import { describe, expect, it } from 'vitest'
import { creditOffer } from '../src'

const rupees = (n: number) => n * 100

// PRD "Pay later" example: 18% a year, simple interest, no fees, on the ₹1,36,926 shoot.
describe('creditOffer', () => {
  it.each([
    [30, 2026, 138952],
    [60, 4052, 140978],
    [90, 6077, 143003],
  ] as const)('%i days: interest ₹%i, brand repays ₹%i', (days, interest, total) => {
    const o = creditOffer({ amount: rupees(136926), annualRate: 0.18, days })
    expect(o.interest).toBe(rupees(interest))
    expect(o.totalRepayable).toBe(rupees(total))
  })
})

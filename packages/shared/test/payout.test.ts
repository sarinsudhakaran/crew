import { describe, expect, it } from 'vitest'
import { payout } from '../src'

const rupees = (n: number) => n * 100

describe('payout', () => {
  it('keeps back TDS and TCS from a GST-registered photographer, standard speed is free', () => {
    const p = payout({ fee: rupees(48000), gstRegistered: true, speed: 'standard' })
    expect(p.gross).toBe(rupees(56640))
    expect(p.tds).toBe(rupees(48))
    expect(p.tcs).toBe(rupees(240))
    expect(p.speedFee).toBe(0)
    expect(p.net).toBe(rupees(56352))
  })

  it('charges 2% of the net for same day, rounded to the rupee', () => {
    const p = payout({ fee: rupees(48000), gstRegistered: true, speed: 'same_day' })
    expect(p.speedFee).toBe(rupees(1127))
    expect(p.net).toBe(rupees(55225))
  })

  it('takes no GST and no TCS from a supplier without a GSTIN', () => {
    const p = payout({ fee: rupees(16000), gstRegistered: false, speed: 'standard' })
    expect(p.gross).toBe(rupees(16000))
    expect(p.tds).toBe(rupees(16))
    expect(p.tcs).toBe(0)
    expect(p.net).toBe(rupees(15984))
  })
})

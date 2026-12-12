import { describe, expect, it } from 'vitest'
import { payout } from '../src'

const rupees = (n: number) => n * 100

describe('payout', () => {
  it('keeps back TDS and GST_TCS from a GST-registered photographer, standard speed is free', () => {
    const p = payout({ fee: rupees(48000), gstRegistered: true, speed: 'standard' })
    expect(p.gross).toBe(rupees(56640))
    expect(p.tds).toBe(rupees(48))
    expect(p.gstTcs).toBe(rupees(240))
    expect(p.speedFee).toBe(0)
    expect(p.net).toBe(rupees(56352))
  })

  it('charges 2% of the net for same day, rounded to the rupee', () => {
    const p = payout({ fee: rupees(48000), gstRegistered: true, speed: 'same_day' })
    expect(p.speedFee).toBe(rupees(1127))
    expect(p.net).toBe(rupees(55225))
  })

  it('takes no GST and no GST_TCS from a supplier without a GSTIN', () => {
    const p = payout({ fee: rupees(16000), gstRegistered: false, speed: 'standard' })
    expect(p.gross).toBe(rupees(16000))
    expect(p.tds).toBe(rupees(16))
    expect(p.gstTcs).toBe(0)
    expect(p.net).toBe(rupees(15984))
  })

  describe('₹5 lakh exemption for resident individuals with PAN on file', () => {
    const individual = { fee: rupees(48000), gstRegistered: false, speed: 'standard' as const, individual: true }

    it('deducts no TDS while the year stays at ₹5 lakh or below', () => {
      const p = payout({ ...individual, paidThisYear: rupees(300000) })
      expect(p.tds).toBe(0)
      expect(p.net).toBe(rupees(48000))
    })

    it('deducts full TDS on the payment that takes the year past ₹5 lakh', () => {
      const p = payout({ ...individual, paidThisYear: rupees(480000) })
      expect(p.tds).toBe(rupees(48))
    })
  })

  it('deducts 5% TDS when no PAN is on file, with no ₹5 lakh exemption', () => {
    const p = payout({ fee: rupees(48000), gstRegistered: false, speed: 'standard', individual: true, paidThisYear: 0, panOnFile: false })
    expect(p.tds).toBe(rupees(2400))
    expect(p.net).toBe(rupees(45600))
  })
})

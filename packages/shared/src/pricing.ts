import { pct, type Paise } from './money'
export type { Paise }

export interface PriceLine {
  role: string
  fee: Paise
  gstRegistered: boolean
}

export interface ShootPrice {
  fees: Paise
  gstOnFees: Paise
  platformFee: Paise
  platformGst: Paise
  total: Paise
}

const GST = 0.18
const PLATFORM_RATE = 0.05

/** GST on one supplier fee: 18% when the supplier has a GSTIN. */
export const gstOn = (fee: Paise, gstRegistered: boolean): Paise => (gstRegistered ? pct(fee, GST) : 0)

export function priceShoot({ lines }: { lines: PriceLine[] }): ShootPrice {
  const fees = lines.reduce((sum, l) => sum + l.fee, 0)
  const gstOnFees = lines.reduce((sum, l) => sum + gstOn(l.fee, l.gstRegistered), 0)
  const platformFee = pct(fees, PLATFORM_RATE)
  const platformGst = pct(platformFee, GST)
  return { fees, gstOnFees, platformFee, platformGst, total: fees + gstOnFees + platformFee + platformGst }
}

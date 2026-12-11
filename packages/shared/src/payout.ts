import { pct, type Paise } from './money'

export type PayoutSpeed = 'standard' | 'same_day'

export interface Payout {
  gross: Paise
  tds: Paise
  tcs: Paise
  speedFee: Paise
  net: Paise
}

const GST = 0.18
const TDS = 0.001
const TCS = 0.005
const SAME_DAY = 0.02

export function payout({ fee, gstRegistered, speed }: { fee: Paise; gstRegistered: boolean; speed: PayoutSpeed }): Payout {
  const gross = fee + (gstRegistered ? pct(fee, GST) : 0)
  const tds = pct(fee, TDS)
  const tcs = gstRegistered ? pct(fee, TCS) : 0
  const afterTax = gross - tds - tcs
  const speedFee = speed === 'same_day' ? pct(afterTax, SAME_DAY) : 0
  return { gross, tds, tcs, speedFee, net: afterTax - speedFee }
}

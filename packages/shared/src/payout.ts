import { pct, type Paise } from './money'

export type PayoutSpeed = 'standard' | 'same_day'

export interface PayoutInput {
  fee: Paise
  gstRegistered: boolean
  speed: PayoutSpeed
  /** Resident individual or HUF. */
  individual?: boolean
  /** PAN (or Aadhaar) verified and on file. Defaults to true: signing is blocked without it. */
  panOnFile?: boolean
  /** Fees already paid to this supplier through Crew this financial year, before this payout. */
  paidThisYear?: Paise
}

export interface Payout {
  gross: Paise
  tds: Paise
  gstTcs: Paise
  speedFee: Paise
  net: Paise
}

const GST = 0.18
const TDS = 0.001
const TDS_NO_PAN = 0.05
const GST_TCS = 0.005
const SAME_DAY = 0.02
const TDS_EXEMPT_UP_TO = 500000_00

export function payout({ fee, gstRegistered, speed, individual = false, panOnFile = true, paidThisYear = 0 }: PayoutInput): Payout {
  const exempt = individual && panOnFile && paidThisYear + fee <= TDS_EXEMPT_UP_TO
  const gross = fee + (gstRegistered ? pct(fee, GST) : 0)
  const tds = exempt ? 0 : pct(fee, panOnFile ? TDS : TDS_NO_PAN)
  const gstTcs = gstRegistered ? pct(fee, GST_TCS) : 0
  const afterTax = gross - tds - gstTcs
  const speedFee = speed === 'same_day' ? pct(afterTax, SAME_DAY) : 0
  return { gross, tds, gstTcs, speedFee, net: afterTax - speedFee }
}

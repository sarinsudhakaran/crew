import { pct, type Paise } from './money'
import { priceShoot, type PriceLine } from './pricing'

export interface CancellationSettlement {
  refund: Paise
  crewKeeps: Paise
  suppliers: { role: string; amount: Paise }[]
}

const FULL_REFUND_HOURS = 72
const LATE_SHARE = 0.5
const GST = 0.18

/**
 * PRD: 72+ hours before call time is a full refund, platform fee included.
 * Inside 72 hours each supplier gets 50% of their fee (plus GST on it when they
 * have a GSTIN), Crew keeps its fee, and the rest goes back to the brand.
 */
export function settleCancellation({ lines, hoursBeforeCall }: { lines: PriceLine[]; hoursBeforeCall: number }): CancellationSettlement {
  const price = priceShoot({ lines })
  if (hoursBeforeCall >= FULL_REFUND_HOURS) {
    return { refund: price.total, crewKeeps: 0, suppliers: lines.map((l) => ({ role: l.role, amount: 0 })) }
  }
  const suppliers = lines.map((l) => {
    const half = pct(l.fee, LATE_SHARE)
    return { role: l.role, amount: half + (l.gstRegistered ? pct(half, GST) : 0) }
  })
  const crewKeeps = price.platformFee + price.platformGst
  const paid = suppliers.reduce((sum, s) => sum + s.amount, 0)
  return { refund: price.total - paid - crewKeeps, crewKeeps, suppliers }
}

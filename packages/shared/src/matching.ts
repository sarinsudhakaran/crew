import type { Paise } from './money'
import { priceShoot } from './pricing'

export interface MatchSupplier {
  id: string
  role: string
  city: string
  verified: boolean
  live: boolean
  busyDates: string[]
  rating: number
  jobs: number
  fee: Paise
  gstRegistered: boolean
}

export interface MatchInput {
  roles: { role: string; have?: boolean }[]
  suppliers: MatchSupplier[]
  city: string
  date: string
  /** Compared with the brand total: fees, GST and the platform fee. */
  budget: Paise
}

export interface MatchResult {
  picks: { role: string; supplierId: string | null }[]
  total: Paise
  /** How far the cheapest crew is over budget; 0 when it fits. */
  gap: Paise
}

/** PRD: rating × 20 + jobs capped at 60 ÷ 2 − fee (in rupees) ÷ 1,000. */
export const supplierScore = (s: Pick<MatchSupplier, 'rating' | 'jobs' | 'fee'>) => s.rating * 20 + Math.min(s.jobs, 60) / 2 - s.fee / 100 / 1000

type CrewPick = { role: string; supplier: MatchSupplier | null }

const brandTotal = (picks: CrewPick[]) =>
  priceShoot({
    lines: picks.flatMap(({ role, supplier }) => (supplier ? [{ role, fee: supplier.fee, gstRegistered: supplier.gstRegistered }] : [])),
  }).total

/**
 * Best-scored free supplier per role. While the brand total is over budget, make the
 * swap that loses the least score per rupee saved; stop when it fits or nothing cheaper is left.
 */
export function matchCrew({ roles, suppliers, city, date, budget }: MatchInput): MatchResult {
  const eligible = suppliers.filter((s) => s.verified && s.live && s.city === city && !s.busyDates.includes(date))
  const pool = (role: string) => eligible.filter((s) => s.role === role)

  const picks: CrewPick[] = roles.map(({ role, have }) => {
    if (have) return { role, supplier: null }
    const ranked = pool(role).sort((a, b) => supplierScore(b) - supplierScore(a))
    return { role, supplier: ranked[0] ?? null }
  })

  while (brandTotal(picks) > budget) {
    let best: { i: number; to: MatchSupplier; cost: number } | null = null
    picks.forEach(({ role, supplier }, i) => {
      if (!supplier) return
      for (const to of pool(role)) {
        const saved = supplier.fee - to.fee
        if (saved <= 0) continue
        const cost = (supplierScore(supplier) - supplierScore(to)) / saved
        if (!best || cost < best.cost) best = { i, to, cost }
      }
    })
    if (!best) break
    const { i, to } = best as { i: number; to: MatchSupplier }
    picks[i] = { ...picks[i], supplier: to }
  }

  const total = brandTotal(picks)
  return {
    picks: picks.map(({ role, supplier }) => ({ role, supplierId: supplier?.id ?? null })),
    total,
    gap: Math.max(0, total - budget),
  }
}

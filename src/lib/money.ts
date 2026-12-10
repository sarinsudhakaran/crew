import type { RoleId } from '@/data/mock'

/**
 * Sample tax treatment for the prototype. Real rates depend on each supplier's
 * registration and the payment type, so these are illustrative only.
 */
export const TAX: Record<RoleId, { gst: boolean; tds: number; sec: string }> = {
  studio: { gst: true, tds: 0.1, sec: '194I' },
  photo: { gst: true, tds: 0.1, sec: '194J' },
  mua: { gst: false, tds: 0.1, sec: '194J' },
  gear: { gst: true, tds: 0.02, sec: '194I' },
  assist: { gst: false, tds: 0.01, sec: '194C' },
}
export const GST = 0.18
export const PLATFORM = 0.05

/** Overtime added when the brand's extra look is approved */
export const EXTRA_LOOK: Partial<Record<RoleId, number>> = { photo: 8000, mua: 3000, assist: 2000 }

export type Line = { role: RoleId; fee: number; gst: number; tds: number; gross: number; net: number }

export function line(role: RoleId, fee: number): Line {
  const t = TAX[role]
  const gst = t.gst ? Math.round(fee * GST) : 0
  const tds = Math.round(fee * t.tds)
  return { role, fee, gst, tds, gross: fee + gst, net: fee + gst - tds }
}

export function totals(lines: Line[]) {
  const fees = lines.reduce((a, l) => a + l.fee, 0)
  const gst = lines.reduce((a, l) => a + l.gst, 0)
  const tds = lines.reduce((a, l) => a + l.tds, 0)
  const platform = Math.round(fees * PLATFORM)
  const platformGst = Math.round(platform * GST)
  const crew = fees + gst
  return { fees, gst, tds, platform, platformGst, crew, brand: crew + platform + platformGst }
}

import { cn } from '../lib'

export interface StatTileProps {
  /** What is counted: "Held in escrow". */
  label: React.ReactNode
  /** Short: 12, ₹4.2L, 98%. */
  value: React.ReactNode
  /** One line of context: "+3 vs last month". */
  hint?: React.ReactNode
  className?: string
}

/** One number a person checks often. Use 2–4 in a row. */
export function StatTile({ label, value, hint, className }: StatTileProps) {
  return (
    <div className={cn('rounded-lg bg-raised p-4', className)}>
      <p className="text-caption font-semibold text-ink-mute">{label}</p>
      <p className="tabular mt-1 font-display text-amount-lg font-extrabold text-ink">{value}</p>
      {hint && <p className="mt-1 text-caption text-ink-mute">{hint}</p>}
    </div>
  )
}

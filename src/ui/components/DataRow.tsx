import { cn } from '../lib'

export interface DataRowProps {
  /** What the value is, in muted text: "Shoot date". */
  label: React.ReactNode
  /** The value, right-aligned. Use Money for amounts. */
  value: React.ReactNode
  /** Bold, with a rule above: the total at the end of a breakdown. */
  total?: boolean
  className?: string
}

export function DataRow({ label, value, total, className }: DataRowProps) {
  return (
    <div
      className={cn(
        'flex items-baseline justify-between gap-4 py-2 text-body',
        total && 'mt-1 border-t border-line pt-3 font-bold',
        className,
      )}
    >
      <span className={total ? 'text-ink' : 'text-ink-mute'}>{label}</span>
      <span className="tabular text-right font-semibold text-ink">{value}</span>
    </div>
  )
}

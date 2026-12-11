import { cn, inr } from '../lib'

export interface MoneyProps {
  /** Amount in rupees. */
  value: number
  /** body: inline. amount: totals (20 px). hero: the one amount a screen is about (30 px). */
  size?: 'body' | 'amount' | 'hero'
  /** Show paise. Off by default: whole rupees are easier to compare. */
  paise?: boolean
  /** A muted line under the figure, such as "incl. 18% GST". */
  note?: React.ReactNode
  className?: string
}

const sizes = {
  body: 'text-body font-semibold',
  amount: 'font-display text-amount font-extrabold',
  hero: 'font-display text-amount-lg font-extrabold',
}

/** Every rupee amount: Indian grouping and tabular figures. Never animate it or colour it for status. */
export function Money({ value, size = 'body', paise, note, className }: MoneyProps) {
  return (
    <span className={cn('inline-flex flex-col', className)}>
      <span className={cn('tabular text-ink', sizes[size])}>{inr(value, { paise })}</span>
      {note && <span className="text-caption text-ink-mute">{note}</span>}
    </span>
  )
}

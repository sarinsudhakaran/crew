import { Star } from 'lucide-react'
import { cn } from '../lib'

export interface StarsProps {
  /** 0–5. Rounds to the nearest whole star. */
  value: number
  /** Number of reviews. Always show it: a rating from 2 reviews means little. */
  count?: number
  className?: string
}

/** Read aloud as "4.6 out of 5 from 38 reviews". Empty stars use edge so they stay visible. */
export function Stars({ value, count, className }: StarsProps) {
  const full = Math.round(value)
  return (
    <span
      className={cn('inline-flex items-center gap-1', className)}
      role="img"
      aria-label={`${value.toFixed(1)} out of 5${count !== undefined ? ` from ${count} reviews` : ''}`}
    >
      {[1, 2, 3, 4, 5].map((i) => (
        <Star key={i} aria-hidden className={cn('h-4 w-4', i <= full ? 'fill-star text-star' : 'text-edge')} strokeWidth={2} />
      ))}
      <span aria-hidden className="ml-1 text-caption font-semibold text-ink">
        {value.toFixed(1)}
      </span>
      {count !== undefined && (
        <span aria-hidden className="text-caption text-ink-mute">
          ({count})
        </span>
      )}
    </span>
  )
}

import * as React from 'react'
import { Clock3 } from 'lucide-react'
import { cn } from '../lib'

export interface CountdownProps {
  /** When the window closes. */
  until: Date
  /** What happens at zero, in words: "Auto-approves". Always name the consequence. */
  label: React.ReactNode
  /** Clock for tests and demos. Default Date.now. */
  now?: () => number
  className?: string
}

const DAY = 24 * 60 * 60 * 1000

/** "2d 21h", "4h 59m" or "12m". Never seconds: they add stress, not information. */
export function formatLeft(ms: number) {
  const mins = Math.max(0, Math.floor(ms / 60000))
  const d = Math.floor(mins / 1440)
  const h = Math.floor((mins % 1440) / 60)
  const m = mins % 60
  return d > 0 ? `${d}d ${h}h` : h > 0 ? `${h}h ${m}m` : `${m}m`
}

/** Time left before something happens on its own. Ticks once a minute; turns warning in the last 24 hours. */
export function Countdown({ until, label, now = Date.now, className }: CountdownProps) {
  const [t, setT] = React.useState(now)
  React.useEffect(() => {
    const id = setInterval(() => setT(now()), 60000)
    return () => clearInterval(id)
  }, [now])
  const left = until.getTime() - t
  const soon = left < DAY
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-pill px-2.5 py-1 text-caption font-semibold',
        soon ? 'bg-warning-bg text-warning' : 'bg-raised text-ink-soft',
        className,
      )}
    >
      <Clock3 className="h-3.5 w-3.5" aria-hidden />
      <span>
        {label} in{' '}
        <time dateTime={until.toISOString()} className="tabular">
          {formatLeft(left)}
        </time>
      </span>
    </span>
  )
}

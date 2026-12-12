import tokens from '../tokens.json'
import { cn } from '../lib'

export interface RadialProgressProps {
  /** Share done, 0–1: the share of ticks that light up. */
  value: number
  /** Read aloud, such as "₹96,000 of ₹1,36,926 secured". Required: the chart is a picture. */
  label: string
  /** Pixel size. Default 220. */
  size?: number
  /** Content in the middle, usually a hero Money. */
  children?: React.ReactNode
  className?: string
}

const TICKS = 72
const rgb = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16))
const FROM = rgb(tokens.color['sage-soft'])
const TO = rgb(tokens.color.tan)
const mix = (t: number) => `rgb(${FROM.map((a, i) => Math.round(a + (TO[i] - a) * t)).join(',')})`

/** Crew's signature chart: a ring of ticks that lights up to show how much of a whole is done. One per screen. */
export function RadialProgress({ value, label, size = 220, children, className }: RadialProgressProps) {
  const lit = Math.round(Math.min(1, Math.max(0, value)) * TICKS)
  return (
    <div className={cn('relative shrink-0', className)} style={{ width: size, height: size }} role="img" aria-label={label}>
      <svg viewBox="0 0 200 200" width={size} height={size} aria-hidden>
        {Array.from({ length: TICKS }, (_, i) => {
          const a = (i / TICKS) * Math.PI * 2 - Math.PI / 2
          const len = 14 + (0.72 + 0.28 * Math.abs(Math.sin(i * 1.7))) * 32
          return (
            <line
              key={i}
              x1={100 + Math.cos(a) * 52}
              y1={100 + Math.sin(a) * 52}
              x2={100 + Math.cos(a) * (52 + len)}
              y2={100 + Math.sin(a) * (52 + len)}
              stroke={i < lit ? mix(i / TICKS) : 'var(--line)'}
              strokeWidth={1.6}
              strokeLinecap="round"
            />
          )
        })}
      </svg>
      {children && <div className="absolute inset-0 grid place-items-center text-center">{children}</div>}
    </div>
  )
}

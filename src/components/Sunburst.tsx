import * as React from 'react'

const mix = (a: number[], b: number[], t: number) => a.map((v, i) => Math.round(v + (b[i] - v) * t))
const SAGE = [207, 230, 200]
const TAN = [168, 138, 110]

/** Radial tick chart from the reference design. `value` lights up that share of ticks; `levels` (0..1) sets each tick's length. */
export function Sunburst({
  size = 220, count = 72, value = 1, levels, children, label, className,
}: {
  size?: number; count?: number; value?: number; levels?: number[]; children?: React.ReactNode; label?: string; className?: string
}) {
  const c = 100
  const r0 = 52
  const lit = Math.round(value * count)
  return (
    <div className={'relative shrink-0 ' + (className ?? '')} style={{ width: size, height: size }} role={label ? 'img' : undefined} aria-label={label}>
      <svg viewBox="0 0 200 200" width={size} height={size} aria-hidden>
        {Array.from({ length: count }, (_, i) => {
          const a = (i / count) * Math.PI * 2 - Math.PI / 2
          const base = levels ? levels[i % levels.length] : 0.72 + 0.28 * Math.abs(Math.sin(i * 1.7))
          const len = 14 + base * 32
          const x1 = c + Math.cos(a) * r0
          const y1 = c + Math.sin(a) * r0
          const x2 = c + Math.cos(a) * (r0 + len)
          const y2 = c + Math.sin(a) * (r0 + len)
          const on = i < lit
          const col = on ? `rgb(${mix(SAGE, TAN, i / count).join(',')})` : '#353538'
          return <line key={i} x1={x1} y1={y1} x2={x2} y2={y2} stroke={col} strokeWidth={1.6} strokeLinecap="round" />
        })}
      </svg>
      {children && <div className="absolute inset-0 grid place-items-center text-center">{children}</div>}
    </div>
  )
}

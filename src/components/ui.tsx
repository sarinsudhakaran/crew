import * as React from 'react'
import { ChevronDown, Loader2, Star, Check } from 'lucide-react'
import { cn, initials } from '@/lib/utils'

/* Button — shadcn-style variants */
type BtnVariant = 'primary' | 'outline' | 'ghost' | 'danger' | 'lime' | 'soft'
type BtnSize = 'lg' | 'md' | 'sm' | 'icon'
const btnBase =
  'inline-flex items-center justify-center gap-2 rounded-full font-semibold transition active:scale-[.98] disabled:pointer-events-none disabled:opacity-40 select-none'
const btnVar: Record<BtnVariant, string> = {
  primary: 'bg-ink text-onink hover:bg-ink-soft',
  outline: 'border border-line bg-surface text-ink hover:bg-raised',
  ghost: 'text-ink hover:bg-white/5',
  danger: 'border border-rose/40 bg-transparent text-rose hover:bg-rose/10',
  lime: 'bg-lime text-onink hover:bg-lime-deep',
  soft: 'bg-raised text-ink hover:bg-line',
}
const btnSize: Record<BtnSize, string> = {
  lg: 'h-14 px-6 text-[15px]',
  md: 'h-11 px-5 text-sm',
  sm: 'h-11 min-w-[44px] px-4 text-[13px]',
  icon: 'h-11 w-11',
}
export const Button = React.forwardRef<
  HTMLButtonElement,
  React.ButtonHTMLAttributes<HTMLButtonElement> & { variant?: BtnVariant; size?: BtnSize; loading?: boolean }
>(({ className, variant = 'primary', size = 'md', loading, children, disabled, ...p }, ref) => (
  <button ref={ref} className={cn(btnBase, btnVar[variant], btnSize[size], className)} disabled={disabled || loading} {...p}>
    {loading ? <Loader2 className="h-5 w-5 animate-spin" aria-hidden /> : children}
    {loading && <span className="sr-only">Loading</span>}
  </button>
))
Button.displayName = 'Button'

/* Card */
export const Card = ({ className, ...p }: React.HTMLAttributes<HTMLDivElement>) => (
  <div className={cn('rounded-xl3 border border-line/70 bg-surface p-4 shadow-card', className)} {...p} />
)

/* Badge — always words + optional icon, never colour alone */
type Tone = 'green' | 'amber' | 'blue' | 'red' | 'grey' | 'lime' | 'dark'
const tones: Record<Tone, string> = {
  green: 'bg-sage/15 text-sage',
  amber: 'bg-tan/20 text-[#E2C29E]',
  blue: 'bg-[#6E9BD8]/15 text-[#9EC0EE]',
  red: 'bg-rose/15 text-rose',
  grey: 'bg-raised text-ink-mute',
  lime: 'bg-sage text-onink',
  dark: 'bg-ink text-onink',
}
export const Badge = ({ tone = 'grey', icon: Icon, children, className }: {
  tone?: Tone; icon?: React.ElementType; children: React.ReactNode; className?: string
}) => (
  <span className={cn('inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-full px-2.5 py-1 text-[12px] font-semibold', tones[tone], className)}>
    {Icon && <Icon className="h-3.5 w-3.5" aria-hidden />}
    {children}
  </span>
)

/* Form fields */
export const Label = ({ className, ...p }: React.LabelHTMLAttributes<HTMLLabelElement>) => (
  <label className={cn('mb-1.5 block text-[13px] font-semibold text-ink', className)} {...p} />
)
export const Input = React.forwardRef<HTMLInputElement, React.InputHTMLAttributes<HTMLInputElement> & { icon?: React.ElementType; invalid?: boolean }>(
  ({ className, icon: Icon, invalid, ...p }, ref) => (
    <div className="relative">
      {Icon && <Icon className="pointer-events-none absolute left-4 top-1/2 h-[18px] w-[18px] -translate-y-1/2 text-ink-faint" aria-hidden />}
      <input
        ref={ref}
        aria-invalid={invalid || undefined}
        className={cn(
          'h-12 w-full rounded-2xl border border-line bg-surface px-4 text-[15px] placeholder:text-ink-faint focus:border-ink focus:outline-none focus-visible:outline-none focus:ring-2 focus:ring-ink/10',
          Icon && 'pl-11',
          invalid && 'border-red-400 focus:border-red-500 focus:ring-red-100',
          className,
        )}
        {...p}
      />
    </div>
  ),
)
Input.displayName = 'Input'

export const Select = ({ className, children, ...p }: React.SelectHTMLAttributes<HTMLSelectElement>) => (
  <div className="relative">
    <select
      className={cn('h-12 w-full appearance-none rounded-2xl border border-line bg-surface pl-4 pr-10 text-[15px] focus:border-ink focus:outline-none focus:ring-2 focus:ring-ink/10', className)}
      {...p}
    >
      {children}
    </select>
    <ChevronDown className="pointer-events-none absolute right-4 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-mute" aria-hidden />
  </div>
)

export const Checkbox = ({ checked, onChange, label, className, id }: {
  checked: boolean; onChange: (v: boolean) => void; label: React.ReactNode; className?: string; id?: string
}) => (
  <label htmlFor={id} className={cn('flex min-h-[44px] cursor-pointer items-center gap-3 text-[14px] font-medium', className)}>
    <input id={id} type="checkbox" className="peer sr-only" checked={checked} onChange={(e) => onChange(e.target.checked)} />
    <span
      aria-hidden
      className={cn(
        'grid h-6 w-6 shrink-0 place-items-center rounded-sm border-2 transition peer-focus-visible:ring-2 peer-focus-visible:ring-ink peer-focus-visible:ring-offset-2',
        checked ? 'border-ink bg-ink text-onink' : 'border-line bg-surface',
      )}
    >
      {checked && <Check className="h-4 w-4" strokeWidth={3} />}
    </span>
    <span>{label}</span>
  </label>
)

/* Avatar */
const avatarPalette = ['bg-[#24342A] text-sage', 'bg-[#3A2328] text-rose', 'bg-[#352B21] text-[#E2C29E]', 'bg-[#232A36] text-[#9EC0EE]', 'bg-raised text-ink']
export const Avatar = ({ name, size = 44, className, dark }: { name: string; size?: number; className?: string; dark?: boolean }) => {
  const idx = [...name].reduce((a, c) => a + c.charCodeAt(0), 0) % avatarPalette.length
  return (
    <span
      aria-hidden
      style={{ width: size, height: size, fontSize: Math.max(11, size * 0.34) }}
      className={cn('grid shrink-0 place-items-center rounded-full font-display font-bold', dark ? 'bg-ink text-onink' : avatarPalette[idx], className)}
    >
      {initials(name)}
    </span>
  )
}
export const AvatarStack = ({ names, size = 30 }: { names: string[]; size?: number }) => (
  <div className="flex -space-x-2">
    {names.slice(0, 4).map((n) => (
      <Avatar key={n} name={n} size={size} className="ring-2 ring-paper" />
    ))}
    {names.length > 4 && (
      <span style={{ width: size, height: size }} className="grid place-items-center rounded-full bg-ink text-[11px] font-bold text-onink ring-2 ring-paper">
        +{names.length - 4}
      </span>
    )}
  </div>
)

/* Stars */
export const Stars = ({ value, size = 14 }: { value: number; size?: number }) => (
  <span className="inline-flex items-center gap-0.5" aria-label={`${value} of 5 stars`}>
    {[1, 2, 3, 4, 5].map((i) => (
      <Star key={i} style={{ width: size, height: size }} className={i <= value ? 'fill-amber-400 text-amber-400' : 'text-line'} aria-hidden />
    ))}
  </span>
)

/* Small two-column row */
export const Row = ({ k, v, strong }: { k: React.ReactNode; v: React.ReactNode; strong?: boolean }) => (
  <div className="flex items-start justify-between gap-4 py-3 text-[14px]">
    <span className="shrink-0 text-ink-mute">{k}</span>
    <span className={cn('text-right', strong ? 'font-bold' : 'font-medium')}>{v}</span>
  </div>
)

export const SectionTitle = ({ children, right }: { children: React.ReactNode; right?: React.ReactNode }) => (
  <div className="mb-3 mt-6 flex items-center justify-between first:mt-0">
    <h2 className="text-[17px] font-bold tracking-tight">{children}</h2>
    {right}
  </div>
)

/* Stat tile from the reference: big number left, label and coloured note right */
export const StatTile = ({ value, label, note, tone = 'sage', className }: {
  value: React.ReactNode; label: string; note?: string; tone?: 'sage' | 'rose' | 'tan' | 'mute'; className?: string
}) => {
  const c = { sage: 'text-sage', rose: 'text-rose', tan: 'text-[#E2C29E]', mute: 'text-ink-mute' }[tone]
  return (
    <div className={cn('flex items-center justify-between gap-2 rounded-[22px] bg-raised px-4 py-3.5', className)}>
      <span className="font-display text-[30px] font-bold leading-none tracking-tight">{value}</span>
      <span className="text-right leading-tight">
        <span className="block text-[12px] text-ink-soft">{label}</span>
        {note && <span className={cn('block text-[12px] font-semibold', c)}>{note}</span>}
      </span>
    </div>
  )
}

/* Outlined pill tag */
export const Tag = ({ children, className }: { children: React.ReactNode; className?: string }) => (
  <span className={cn('inline-flex items-center rounded-full border border-ink/25 px-3 py-1 text-[12px] font-medium text-ink-soft', className)}>{children}</span>
)

/* Legend row like "Hybrid 2/5 12%" */
export const LegendRow = ({ color, label, mid, right }: { color: string; label: React.ReactNode; mid?: React.ReactNode; right: React.ReactNode }) => (
  <div className="flex items-center gap-3 py-1.5 text-[14px]">
    <span className="h-3.5 w-3.5 shrink-0 rounded-[4px]" style={{ background: color }} aria-hidden />
    <span className="flex-1">{label}</span>
    {mid && <span className="text-[13px] text-ink-mute">{mid}</span>}
    <span className="w-20 text-right text-[13px] font-semibold">{right}</span>
  </div>
)

import type { LucideIcon } from 'lucide-react'
import { Check, Clock3, Info, TriangleAlert } from 'lucide-react'
import { cn } from '../lib'

export type BadgeStatus = 'success' | 'warning' | 'danger' | 'info' | 'neutral' | 'strong'

export interface BadgeProps {
  /** Meaning, not colour. Each status brings its own icon, so status reads in colour, shape and word. */
  status?: BadgeStatus
  /** The word. Required: a badge is never colour alone (WCAG 1.4.1). */
  children: React.ReactNode
  /** Replace the status icon. Pass null to hide it, only when the word alone is clear. */
  icon?: LucideIcon | null
  className?: string
}

const tones: Record<BadgeStatus, string> = {
  success: 'bg-success-bg text-success',
  warning: 'bg-warning-bg text-warning',
  danger: 'bg-danger-bg text-danger',
  info: 'bg-info-bg text-info',
  neutral: 'bg-raised text-ink-mute',
  strong: 'bg-ink text-onink',
}

const icons: Record<BadgeStatus, LucideIcon | null> = {
  success: Check,
  warning: Clock3,
  danger: TriangleAlert,
  info: Info,
  neutral: null,
  strong: null,
}

export function Badge({ status = 'neutral', children, icon, className }: BadgeProps) {
  const Icon = icon === undefined ? icons[status] : icon
  return (
    <span
      className={cn(
        'inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-pill px-2.5 py-1 text-caption font-semibold',
        tones[status],
        className,
      )}
    >
      {Icon && <Icon className="h-3.5 w-3.5" aria-hidden strokeWidth={2.5} />}
      {children}
    </span>
  )
}

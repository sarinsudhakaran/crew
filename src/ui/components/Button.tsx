import * as React from 'react'
import { LoaderCircle } from 'lucide-react'
import { cn } from '../lib'

export type ButtonVariant = 'primary' | 'lime' | 'outline' | 'soft' | 'ghost' | 'danger'
export type ButtonSize = 'lg' | 'md' | 'sm' | 'icon'

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  /** primary: the one main action. lime: a main action that moves money to someone. danger: loses money or work. */
  variant?: ButtonVariant
  /** lg 56 px (footer main action) · md 44 px · sm 44 px with smaller text · icon 44 × 44 px. */
  size?: ButtonSize
  /** Shows a spinner, sets aria-busy and blocks a second press, so money is never sent twice. */
  loading?: boolean
}

const base =
  'inline-flex select-none items-center justify-center gap-2 rounded-pill font-semibold transition duration-fast active:scale-[.98] disabled:pointer-events-none disabled:opacity-40'

const variants: Record<ButtonVariant, string> = {
  primary: 'bg-ink text-onink hover:bg-ink-soft',
  lime: 'bg-sage text-onink hover:bg-sage-deep',
  outline: 'border border-edge bg-surface text-ink hover:bg-raised',
  soft: 'bg-raised text-ink hover:bg-line',
  ghost: 'text-ink hover:bg-raised',
  danger: 'border border-rose bg-transparent text-rose hover:bg-danger-bg',
}

const sizes: Record<ButtonSize, string> = {
  lg: 'h-button-lg px-6 text-button',
  md: 'h-target px-5 text-body',
  sm: 'h-target min-w-target px-4 text-label',
  icon: 'h-target w-target',
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant = 'primary', size = 'md', loading, disabled, children, type = 'button', ...rest }, ref) => (
    <button
      ref={ref}
      type={type}
      aria-busy={loading || undefined}
      disabled={disabled || loading}
      className={cn(base, variants[variant], sizes[size], className)}
      {...rest}
    >
      {loading ? <LoaderCircle className="h-5 w-5 animate-spin" aria-hidden /> : children}
      {loading && <span className="sr-only">Working</span>}
    </button>
  ),
)
Button.displayName = 'Button'

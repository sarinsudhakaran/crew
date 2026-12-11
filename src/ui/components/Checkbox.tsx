import { Check } from 'lucide-react'
import { cn } from '../lib'

export interface CheckboxProps {
  checked: boolean
  onChange: (checked: boolean) => void
  /** A statement the person agrees to. The whole 44 px row is the hit area. */
  label: React.ReactNode
  disabled?: boolean
  className?: string
}

export function Checkbox({ checked, onChange, label, disabled, className }: CheckboxProps) {
  return (
    <label
      className={cn(
        'flex min-h-target cursor-pointer items-center gap-3 text-body font-medium text-ink',
        disabled && 'cursor-not-allowed opacity-40',
        className,
      )}
    >
      <input
        type="checkbox"
        className="peer sr-only"
        checked={checked}
        disabled={disabled}
        onChange={(e) => onChange(e.target.checked)}
      />
      <span
        aria-hidden
        className={cn(
          'grid h-6 w-6 shrink-0 place-items-center rounded-sm border-2 transition duration-fast peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-focus',
          checked ? 'border-ink bg-ink text-onink' : 'border-edge bg-surface',
        )}
      >
        {checked && <Check className="h-4 w-4" strokeWidth={3} />}
      </span>
      <span>{label}</span>
    </label>
  )
}

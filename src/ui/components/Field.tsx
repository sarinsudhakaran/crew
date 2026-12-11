import * as React from 'react'
import { ChevronDown } from 'lucide-react'
import { cn } from '../lib'

export interface FieldProps {
  /** Visible label above the control. Always present: placeholders vanish while typing. */
  label: React.ReactNode
  /** Short help: the format, or why it is asked. */
  hint?: React.ReactNode
  /** What to fix. Replaces the hint and marks the control invalid. */
  error?: React.ReactNode
  /** The one control. It receives id, aria-describedby and aria-invalid. */
  children: React.ReactElement
  className?: string
}

/** Label, hint and error wired to one control, so screen readers announce all three. */
export function Field({ label, hint, error, children, className }: FieldProps) {
  const id = React.useId()
  const noteId = `${id}-note`
  const note = error ?? hint
  return (
    <div className={cn('flex flex-col gap-1.5', className)}>
      <label htmlFor={id} className="text-label font-semibold text-ink">
        {label}
      </label>
      {React.cloneElement(children, {
        id,
        'aria-describedby': note ? noteId : undefined,
        'aria-invalid': error ? true : undefined,
      })}
      {note && (
        <p id={noteId} className={cn('text-caption', error ? 'text-danger' : 'text-ink-mute')}>
          {note}
        </p>
      )}
    </div>
  )
}

const control =
  'w-full rounded-md border border-edge bg-surface px-4 text-input text-ink placeholder:text-ink-mute transition duration-fast focus:border-ink focus:outline-none aria-[invalid=true]:border-danger'

export interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  /** Decorative icon at the left, such as Search or Phone. */
  icon?: React.ElementType
}

export const Input = React.forwardRef<HTMLInputElement, InputProps>(({ className, icon: Icon, ...rest }, ref) => (
  <div className="relative">
    {Icon && (
      <Icon className="pointer-events-none absolute left-4 top-1/2 h-[18px] w-[18px] -translate-y-1/2 text-ink-mute" aria-hidden />
    )}
    <input ref={ref} className={cn(control, 'h-control', Icon && 'pl-11', className)} {...rest} />
  </div>
))
Input.displayName = 'Input'

export const Textarea = React.forwardRef<HTMLTextAreaElement, React.TextareaHTMLAttributes<HTMLTextAreaElement>>(
  ({ className, rows = 4, ...rest }, ref) => <textarea ref={ref} rows={rows} className={cn(control, 'py-3', className)} {...rest} />,
)
Textarea.displayName = 'Textarea'

export const Select = React.forwardRef<HTMLSelectElement, React.SelectHTMLAttributes<HTMLSelectElement>>(
  ({ className, children, ...rest }, ref) => (
    <div className="relative">
      <select ref={ref} className={cn(control, 'h-control appearance-none pr-10', className)} {...rest}>
        {children}
      </select>
      <ChevronDown className="pointer-events-none absolute right-4 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-mute" aria-hidden />
    </div>
  ),
)
Select.displayName = 'Select'

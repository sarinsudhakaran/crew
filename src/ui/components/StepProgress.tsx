import { cn } from '../lib'

export interface StepProgressProps {
  /** Current step, from 1. */
  step: number
  /** Total steps. Keep flows to 3–5. */
  total?: number
  className?: string
}

/** Where a person is in a linear task, as segments plus "Step N of M". */
export function StepProgress({ step, total = 5, className }: StepProgressProps) {
  return (
    <div
      className={className}
      role="progressbar"
      aria-valuemin={1}
      aria-valuemax={total}
      aria-valuenow={step}
      aria-label={`Step ${step} of ${total}`}
    >
      <div className="flex gap-1.5">
        {Array.from({ length: total }, (_, i) => (
          <span key={i} className={cn('h-1.5 flex-1 rounded-pill', i < step ? 'bg-ink' : 'bg-line')} />
        ))}
      </div>
      <p className="mt-2 text-caption font-semibold text-ink-mute" aria-hidden>
        Step {step} of {total}
      </p>
    </div>
  )
}

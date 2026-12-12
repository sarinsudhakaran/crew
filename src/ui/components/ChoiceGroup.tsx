import * as React from 'react'
import { cn } from '../lib'

export interface ChoiceOption {
  value: string
  /** The choice in a few words: "Pay later, 60 days". */
  title: React.ReactNode
  /** The consequence a person needs to decide: cost, timing. */
  detail?: React.ReactNode
  /** Right-aligned figure, such as the total for this choice. */
  aside?: React.ReactNode
  disabled?: boolean
}

export interface ChoiceGroupProps {
  /** The question, read aloud: "How do you want to pay?" */
  legend: React.ReactNode
  /** 2–4 options. Use Select for longer lists. */
  options: ChoiceOption[]
  value: string
  onChange: (value: string) => void
  /** Hide the legend visually when the screen title already asks the question. */
  hideLegend?: boolean
  className?: string
}

/** One choice from 2–4 radio cards, each showing its consequence. Never preselect the costlier option. */
export function ChoiceGroup({ legend, options, value, onChange, hideLegend, className }: ChoiceGroupProps) {
  const name = React.useId()
  return (
    <fieldset className={cn('flex flex-col gap-3', className)}>
      <legend className={cn('mb-3 font-display text-section font-bold', hideLegend && 'sr-only')}>{legend}</legend>
      {options.map((o) => {
        const on = o.value === value
        return (
          <label
            key={o.value}
            className={cn(
              'flex min-h-target cursor-pointer items-start gap-3 rounded-xl border p-4 transition duration-fast',
              on ? 'border-ink bg-raised' : 'border-edge bg-surface hover:bg-raised',
              o.disabled && 'cursor-not-allowed opacity-40',
            )}
          >
            <input
              type="radio"
              name={name}
              value={o.value}
              checked={on}
              disabled={o.disabled}
              onChange={() => onChange(o.value)}
              className="peer sr-only"
            />
            <span
              aria-hidden
              className={cn(
                'mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-pill border-2 peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-focus',
                on ? 'border-ink' : 'border-edge',
              )}
            >
              {on && <span className="h-2.5 w-2.5 rounded-pill bg-ink" />}
            </span>
            <span className="flex-1">
              <span className="block text-body font-semibold text-ink">{o.title}</span>
              {o.detail && <span className="mt-0.5 block text-body text-ink-mute">{o.detail}</span>}
            </span>
            {o.aside && <span className="tabular text-body font-bold text-ink">{o.aside}</span>}
          </label>
        )
      })}
    </fieldset>
  )
}

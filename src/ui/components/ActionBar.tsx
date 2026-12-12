import { ArrowRight } from 'lucide-react'
import { cn } from '../lib'
import { Button } from './Button'

export interface ActionBarAction {
  label: React.ReactNode
  onClick: () => void
  disabled?: boolean
  loading?: boolean
}

export interface ActionBarProps {
  /** The amount this action commits: { label: 'Total', amount: <Money … /> }. */
  total?: { label: React.ReactNode; amount: React.ReactNode }
  /** The one main action. Put the amount in the label when money moves. */
  primary?: ActionBarAction & { variant?: 'primary' | 'lime'; icon?: React.ElementType | null }
  /** At most one other action. */
  secondary?: ActionBarAction & { danger?: boolean }
  /** Anything that must sit with the action, such as a consent checkbox. */
  extra?: React.ReactNode
  /** Say why the main action is disabled, next to it. */
  note?: React.ReactNode
  className?: string
}

/**
 * The bottom bar of a task screen. Phone: stacked, main action lowest, in thumb reach.
 * Container 672 px and wider: one row, main action at the right end.
 */
export function ActionBar({ total, primary, secondary, extra, note, className }: ActionBarProps) {
  const Icon = primary?.icon === undefined ? ArrowRight : primary.icon
  return (
    <footer className={cn('shrink-0 rounded-t-sheet border-t border-line bg-surface @2xl:rounded-none', className)}>
      <div className="mx-auto w-full max-w-content px-5 pb-6 pt-4 @2xl:flex @2xl:items-center @2xl:gap-6 @2xl:px-10 @2xl:py-4">
        {extra && <div className="mb-3 @2xl:mb-0 @2xl:flex-1">{extra}</div>}
        {total && (
          <div className="mb-3 flex items-baseline justify-between @2xl:mb-0 @2xl:flex-1 @2xl:justify-start @2xl:gap-4">
            <span className="text-body font-medium text-ink-mute">{total.label}</span>
            <span className="font-display text-amount font-extrabold">{total.amount}</span>
          </div>
        )}
        {note && !total && !extra && <p className="mb-3 text-caption text-ink-mute @2xl:mb-0 @2xl:flex-1">{note}</p>}
        <div className={cn('flex flex-col-reverse gap-2.5 @2xl:flex-row @2xl:items-center', !total && !extra && !note && '@2xl:ml-auto')}>
          {secondary && (
            <Button
              variant={secondary.danger ? 'danger' : 'outline'}
              size="lg"
              className="w-full @2xl:w-auto @2xl:min-w-[180px]"
              onClick={secondary.onClick}
              disabled={secondary.disabled}
              loading={secondary.loading}
            >
              {secondary.label}
            </Button>
          )}
          {primary && (
            <Button
              variant={primary.variant ?? 'primary'}
              size="lg"
              className="w-full @2xl:w-auto @2xl:min-w-[260px]"
              onClick={primary.onClick}
              disabled={primary.disabled}
              loading={primary.loading}
            >
              <span className="truncate">{primary.label}</span>
              {Icon && (
                <span className="grid h-7 w-7 shrink-0 place-items-center rounded-pill bg-onink text-ink">
                  <Icon className="h-4 w-4" aria-hidden />
                </span>
              )}
            </Button>
          )}
        </div>
        {note && (total || extra) && <p className="mt-2 text-caption text-ink-mute @2xl:mt-0">{note}</p>}
      </div>
    </footer>
  )
}

import { cn } from '../lib'

export interface EmptyStateProps {
  /** A lucide icon. */
  icon: React.ElementType
  /** What is empty, plainly: "No shoots yet". */
  title: React.ReactNode
  /** Why, and what to do next. One sentence. */
  body?: React.ReactNode
  /** The next step, usually one Button. */
  action?: React.ReactNode
  className?: string
}

/** What a list shows when it is empty. Always offers a next step. */
export function EmptyState({ icon: Icon, title, body, action, className }: EmptyStateProps) {
  return (
    <div className={cn('flex flex-col items-center rounded-xl border border-dashed border-edge bg-surface px-6 py-10 text-center', className)}>
      <span className="grid h-14 w-14 place-items-center rounded-pill bg-raised text-ink-mute">
        <Icon className="h-6 w-6" aria-hidden />
      </span>
      <p className="mt-4 font-display text-section font-bold text-ink">{title}</p>
      {body && <p className="mt-1 max-w-prose text-body text-ink-mute">{body}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  )
}

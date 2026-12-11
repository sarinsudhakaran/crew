import { cn } from '../lib'

export interface TagProps {
  /** One to three words: a skill, a city, a kit item. */
  children: React.ReactNode
  className?: string
}

/** An outlined pill for a fact about something, not its status. Show at most 4, then "+N". */
export function Tag({ children, className }: TagProps) {
  return (
    <span className={cn('inline-flex items-center rounded-pill border border-edge px-3 py-1 text-caption font-medium text-ink-soft', className)}>
      {children}
    </span>
  )
}

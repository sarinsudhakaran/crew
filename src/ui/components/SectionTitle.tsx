import { cn } from '../lib'

export interface SectionTitleProps {
  children: React.ReactNode
  /** A small action at the right, such as a "See all" ghost button. */
  action?: React.ReactNode
  /** Heading level. Screen owns the h1. */
  as?: 'h2' | 'h3'
  className?: string
}

export function SectionTitle({ children, action, as: Tag = 'h2', className }: SectionTitleProps) {
  return (
    <div className={cn('mb-3 flex items-center justify-between gap-3', className)}>
      <Tag className="font-display text-section font-bold text-ink">{children}</Tag>
      {action}
    </div>
  )
}

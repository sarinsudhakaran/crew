import { cn } from '../lib'

export interface CardProps extends React.HTMLAttributes<HTMLElement> {
  /** surface for a card on paper; raised for a card inside another card. */
  tone?: 'surface' | 'raised'
  /** The element to render, for the right document outline. */
  as?: 'div' | 'section' | 'li' | 'article'
}

/** One card holds one thing a person can act on: a supplier, a shoot, a payout. Nest at most two levels. */
export function Card({ className, tone = 'surface', as: Tag = 'div', ...rest }: CardProps) {
  return (
    <Tag
      className={cn('rounded-xl border border-line p-4 shadow-card', tone === 'surface' ? 'bg-surface' : 'bg-raised', className)}
      {...rest}
    />
  )
}

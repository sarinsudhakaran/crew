import { cn, initials } from '../lib'

export interface AvatarProps {
  /** Full name. Gives the initials, the alt text and a stable tint. */
  name: string
  /** Photo URL. Falls back to initials. */
  src?: string
  size?: 32 | 40 | 56
  className?: string
}

const tints = ['bg-tile-lav', 'bg-tile-peach', 'bg-tile-mint', 'bg-tile-sky', 'bg-tile-butter']
const sizes = { 32: 'h-8 w-8 text-caption', 40: 'h-10 w-10 text-label', 56: 'h-14 w-14 text-body' }

/** Same name, same tint, everywhere. */
export function tintFor(name: string) {
  const hash = [...name].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7)
  return tints[hash % tints.length]
}

/** A person or business. The tint carries no meaning. */
export function Avatar({ name, src, size = 40, className }: AvatarProps) {
  if (src) return <img src={src} alt={name} className={cn('shrink-0 rounded-pill object-cover', sizes[size], className)} />
  return (
    <span
      role="img"
      aria-label={name}
      className={cn('grid shrink-0 place-items-center rounded-pill font-bold text-ink', tintFor(name), sizes[size], className)}
    >
      <span aria-hidden>{initials(name)}</span>
    </span>
  )
}

export interface AvatarStackProps {
  names: string[]
  /** Show at most this many, then "+N". Default 4. */
  max?: number
  className?: string
}

export function AvatarStack({ names, max = 4, className }: AvatarStackProps) {
  const shown = names.slice(0, max)
  const rest = names.length - shown.length
  return (
    <div className={cn('flex items-center', className)} role="group" aria-label={`${names.length} people: ${names.join(', ')}`}>
      {shown.map((n) => (
        <Avatar key={n} name={n} size={32} className="-ml-2 ring-2 ring-paper first:ml-0" />
      ))}
      {rest > 0 && (
        <span
          aria-hidden
          className="-ml-2 grid h-8 w-8 place-items-center rounded-pill bg-raised text-caption font-bold text-ink ring-2 ring-paper"
        >
          +{rest}
        </span>
      )}
    </div>
  )
}

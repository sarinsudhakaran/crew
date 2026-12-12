import { cn } from '../lib'

export interface NavItem {
  key: string
  label: string
  icon: React.ElementType
  /** Small count, such as approvals waiting. */
  count?: number
}

export interface AppShellProps {
  /** 3–5 destinations, in the same order on phone and laptop. */
  nav: NavItem[]
  active: string
  onNavigate: (key: string) => void
  /** Top of the laptop sidebar: the account or business name. */
  brand?: React.ReactNode
  /** Usually a Screen. */
  children: React.ReactNode
}

/** The signed-in frame: a bottom tab bar on phones, a 240 px sidebar from 1024 px. */
export function AppShell({ nav, active, onNavigate, brand, children }: AppShellProps) {
  const item = (n: NavItem, kind: 'tab' | 'side') => {
    const on = n.key === active
    const Icon = n.icon
    return (
      <button
        key={n.key}
        onClick={() => onNavigate(n.key)}
        aria-current={on ? 'page' : undefined}
        className={cn(
          'relative flex items-center transition duration-fast',
          kind === 'tab' ? 'h-14 flex-1 flex-col justify-center gap-0.5 text-caption' : 'h-target w-full gap-3 rounded-pill px-4 text-body',
          on ? 'font-semibold text-ink' : 'text-ink-mute hover:text-ink',
          kind === 'side' && on && 'bg-raised',
        )}
      >
        <Icon className="h-5 w-5" aria-hidden strokeWidth={on ? 2.5 : 2} />
        <span>{n.label}</span>
        {n.count ? (
          <span
            className={cn(
              'grid h-5 min-w-5 place-items-center rounded-pill bg-ink px-1.5 text-caption font-bold text-onink',
              kind === 'tab' ? 'absolute right-[calc(50%-22px)] top-1.5' : 'ml-auto',
            )}
          >
            {n.count}
            <span className="sr-only"> new</span>
          </span>
        ) : null}
      </button>
    )
  }
  return (
    <div className="@container h-full">
      <div className="flex h-full flex-col @5xl:flex-row">
        <nav aria-label="Main" className="hidden w-60 shrink-0 flex-col gap-1 border-r border-line bg-surface p-4 @5xl:flex">
          {brand && <div className="mb-4 px-4 py-2">{brand}</div>}
          {nav.map((n) => item(n, 'side'))}
        </nav>
        <div className="min-h-0 flex-1">{children}</div>
        <nav aria-label="Main" className="flex shrink-0 border-t border-line bg-surface pb-2 @5xl:hidden">
          {nav.map((n) => item(n, 'tab'))}
        </nav>
      </div>
    </div>
  )
}

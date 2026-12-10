import * as React from 'react'
import { useNavigate } from 'react-router-dom'
import { ArrowLeft, ArrowRight } from 'lucide-react'
import { Button } from './ui'
import { cn } from '@/lib/utils'

export function PhoneFrame({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-full md:flex md:items-center md:justify-center md:py-8">
      <div className="relative mx-auto h-[100dvh] w-full max-w-[430px] overflow-hidden bg-paper md:h-[844px] md:w-[390px] md:rounded-[48px] md:border-[10px] md:border-[#1d1d1f] md:shadow-2xl">
        {children}
      </div>
    </div>
  )
}

export type FooterProps = {
  total?: { label: React.ReactNode; amount: React.ReactNode }
  secondary?: { label: React.ReactNode; onClick: () => void; danger?: boolean; disabled?: boolean }
  primary?: { label: React.ReactNode; onClick: () => void; disabled?: boolean; loading?: boolean; icon?: React.ElementType | null }
  extra?: React.ReactNode
}

export function Screen({
  label = 'Crew', avatar = 'RK', backTo, step, title, subtitle, children, footer, className,
}: {
  label?: string; avatar?: string; backTo?: string | number; step?: number; title: React.ReactNode; subtitle?: React.ReactNode
  children?: React.ReactNode; footer?: FooterProps; className?: string
}) {
  const nav = useNavigate()
  const PrimaryIcon = footer?.primary?.icon === undefined ? ArrowRight : footer.primary.icon
  const who = avatar === 'SR' ? { name: 'Sameer R.', role: 'Photographer' } : avatar === 'LS' ? { name: 'Neha', role: 'Lumen Skin' } : { name: 'Riya K.', role: 'Frame & Co.' }
  return (
    <div className="@container flex h-full flex-col">
      <header className="mx-auto w-full max-w-[1080px] shrink-0 px-5 pt-5 @2xl:px-10 @2xl:pt-8">
        <div className="flex h-11 items-center justify-between">
          {backTo !== undefined ? (
            <button
              onClick={() => (typeof backTo === 'number' ? nav(backTo) : nav(backTo))}
              className="group flex h-11 items-center gap-2.5 rounded-full pr-2 text-[15px] font-medium"
            >
              <span className="grid h-11 w-11 place-items-center rounded-full bg-raised transition group-hover:bg-line">
                <ArrowLeft className="h-5 w-5" aria-hidden />
              </span>
              Back
            </button>
          ) : (
            <span className="text-[12px] font-semibold uppercase tracking-[.12em] text-ink-mute">{label}</span>
          )}
          <div className="flex items-center gap-2.5" aria-label={`Signed in as ${who.name}, ${who.role}`}>
            <span className="grid h-10 w-10 place-items-center rounded-full bg-gradient-to-br from-[#3a2a1f] to-[#6b4a33] font-display text-[13px] font-bold text-[#F2D9BF] ring-1 ring-white/10" aria-hidden>
              {avatar}
            </span>
            <span className="text-left leading-tight" aria-hidden>
              <span className="block text-[14px] font-semibold">{who.name}</span>
              <span className="block text-[12px] text-ink-mute">{who.role}</span>
            </span>
          </div>
        </div>
        {step !== undefined && (
          <div className="mt-4" role="progressbar" aria-valuemin={1} aria-valuemax={5} aria-valuenow={step} aria-label={`Step ${step} of 5`}>
            <div className="flex gap-1.5">
              {[1, 2, 3, 4, 5].map((i) => (
                <span key={i} className={cn('h-1.5 flex-1 rounded-full', i <= step ? 'bg-ink' : 'bg-line')} />
              ))}
            </div>
            <p className="mt-2 text-[12px] font-semibold text-ink-mute">Step {step} of 5</p>
          </div>
        )}
        <h1 className="mt-4 text-[30px] font-bold leading-[1.08] tracking-tight @2xl:mt-6 @2xl:text-[40px]">{title}</h1>
        {subtitle && <p className="mt-1.5 text-[14px] text-ink-mute @2xl:text-[16px]">{subtitle}</p>}
      </header>

      <main className="no-scrollbar flex-1 overflow-y-auto">
        <div className={cn('mx-auto w-full max-w-[1080px] px-5 pb-6 pt-5 @2xl:px-10 @2xl:pb-10 @2xl:pt-7', className)}>{children}</div>
      </main>

      {footer && (footer.primary || footer.total || footer.secondary || footer.extra) && (
        <footer className="shrink-0 rounded-t-[30px] border-t border-line bg-surface @2xl:rounded-none">
         <div className="mx-auto w-full max-w-[1080px] px-5 pb-6 pt-4 @2xl:flex @2xl:items-center @2xl:gap-6 @2xl:px-10 @2xl:py-4">
          {footer.extra && <div className="@2xl:flex-1">{footer.extra}</div>}
          {footer.total && (
            <div className="mb-3 flex items-baseline justify-between @2xl:mb-0 @2xl:flex-1 @2xl:justify-start @2xl:gap-4">
              <span className="text-[14px] font-medium text-ink-mute">{footer.total.label}</span>
              <span className="font-display text-[20px] font-extrabold">{footer.total.amount}</span>
            </div>
          )}
          <div className={cn('flex flex-col-reverse gap-2.5 @2xl:flex-row @2xl:items-center', !footer.total && !footer.extra && '@2xl:ml-auto')}>
            {footer.secondary && (
              <Button
                variant={footer.secondary.danger ? 'danger' : 'outline'}
                size="lg"
                className="h-12 w-full px-4 @2xl:h-14 @2xl:w-auto @2xl:min-w-[180px] @2xl:px-6"
                onClick={footer.secondary.onClick}
                disabled={footer.secondary.disabled}
              >
                {footer.secondary.label}
              </Button>
            )}
            {footer.primary && (
              <Button
                size="lg"
                className="w-full px-5 @2xl:w-auto @2xl:min-w-[260px]"
                onClick={footer.primary.onClick}
                disabled={footer.primary.disabled}
                loading={footer.primary.loading}
              >
                <span className="truncate">{footer.primary.label}</span>
                {PrimaryIcon && (
                  <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-onink text-ink">
                    <PrimaryIcon className="h-4 w-4" aria-hidden />
                  </span>
                )}
              </Button>
            )}
          </div>
         </div>
        </footer>
      )}
    </div>
  )
}

export function EmptyState({ icon: Icon, title, text }: { icon: React.ElementType; title: string; text?: string }) {
  return (
    <div className="flex flex-col items-center rounded-xl3 border border-dashed border-line bg-white/60 px-6 py-10 text-center">
      <span className="grid h-14 w-14 place-items-center rounded-full bg-raised">
        <Icon className="h-6 w-6" aria-hidden />
      </span>
      <p className="mt-4 font-display text-[16px] font-bold">{title}</p>
      {text && <p className="mt-1 text-[13px] text-ink-mute">{text}</p>}
    </div>
  )
}

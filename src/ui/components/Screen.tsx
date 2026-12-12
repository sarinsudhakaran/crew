import { ArrowLeft } from 'lucide-react'
import { cn } from '../lib'
import { ActionBar, type ActionBarProps } from './ActionBar'
import { StepProgress } from './StepProgress'

export interface ScreenProps {
  /** The screen's one question or task: "Who do you need?". Becomes the page's h1. */
  title: React.ReactNode
  /** One sentence under the title. */
  subtitle?: React.ReactNode
  /** Shows a 44 px Back control. Omit on a top-level screen. */
  onBack?: () => void
  /** Uppercase app label shown when there is no Back control. Default "Crew". */
  label?: string
  /** Who is signed in, top right. */
  account?: React.ReactNode
  /** Step in a linear flow: { step: 2, total: 5 }. */
  progress?: { step: number; total?: number }
  /** The bottom action bar. The main action lives here, never in the body. */
  footer?: ActionBarProps
  children?: React.ReactNode
  className?: string
}

/** One full screen. It follows its container, so it works in a PhoneFrame and full width on a laptop. */
export function Screen({ title, subtitle, onBack, label = 'Crew', account, progress, footer, children, className }: ScreenProps) {
  return (
    <div className="@container flex h-full min-h-0 flex-col bg-paper text-ink">
      <header className="mx-auto w-full max-w-content shrink-0 px-5 pt-5 @2xl:px-10 @2xl:pt-8">
        <div className="flex h-target items-center justify-between">
          {onBack ? (
            <button onClick={onBack} className="group flex h-target items-center gap-2.5 rounded-pill pr-2 text-button font-medium">
              <span className="grid h-target w-target place-items-center rounded-pill bg-raised transition duration-fast group-hover:bg-line">
                <ArrowLeft className="h-5 w-5" aria-hidden />
              </span>
              Back
            </button>
          ) : (
            <span className="text-overline font-semibold uppercase text-ink-mute">{label}</span>
          )}
          {account}
        </div>
        {progress && <StepProgress className="mt-4" step={progress.step} total={progress.total} />}
        <h1 className="mt-4 font-display text-title font-bold @2xl:mt-6 @2xl:text-title-lg">{title}</h1>
        {subtitle && <p className="mt-1.5 max-w-prose text-body text-ink-mute @2xl:text-input">{subtitle}</p>}
      </header>
      <main className="no-scrollbar min-h-0 flex-1 overflow-y-auto">
        <div className={cn('mx-auto w-full max-w-content px-5 pb-6 pt-5 @2xl:px-10 @2xl:pb-10 @2xl:pt-7', className)}>{children}</div>
      </main>
      {footer && <ActionBar {...footer} />}
    </div>
  )
}

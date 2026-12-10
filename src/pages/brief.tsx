import * as React from 'react'
import { useNavigate } from 'react-router-dom'
import {
  Mic, Square, Sparkles, Check, Keyboard, CalendarDays, MapPin, RotateCcw, ChevronDown, Wallet, FileText,
  PlayCircle, Lightbulb, Plus, ArrowUpRight, Repeat, Star, ShieldCheck,
} from 'lucide-react'
import { Screen } from '@/components/Screen'
import { Sunburst } from '@/components/Sunburst'
import { Card, Badge, Button, Input, Label, Select, Avatar, Tag } from '@/components/ui'
import { useDemo, useTimers } from '@/state/DemoContext'
import { parseBrief, buildDreamTeam, useSpeech } from '@/lib/voice'
import { getRecs, type Rec } from '@/lib/recommend'
import { ROLES, ROLE_IDS, type RoleId } from '@/data/mock'
import { inr, cn } from '@/lib/utils'

export const DEMO_SCRIPT =
  "Brief from Lumen Skin just came in. It's a skincare launch lookbook: 4 looks and 20 retouched images, with 6-month social rights. We're shooting on 17 December in Mumbai and the budget is 1.5 lakh. We need a studio, a photographer, makeup and hair, lights and two assistants."
const STEPS = ['Reading the brief and usage rights', 'Spotting the roles you need', 'Matching people free on your date', 'Checking payment scores and budget', 'Writing recommendations']
const N = 72
const WORD_MS = 165

type Stage = 'idle' | 'listening' | 'thinking'
type Mode = 'demo' | 'voice'

export function Brief() {
  const nav = useNavigate()
  const { s, update, team, teamTotal } = useDemo()
  const later = useTimers()
  const speech = useSpeech()
  const [stage, setStage] = React.useState<Stage>('idle')
  const [mode, setMode] = React.useState<Mode>('demo')
  const [typing, setTyping] = React.useState(false)
  const [typed, setTyped] = React.useState('')
  const [step, setStep] = React.useState(0)
  const [shown, setShown] = React.useState('')
  const [levels, setLevels] = React.useState<number[]>(() => Array(N).fill(0.35))
  const [showForm, setShowForm] = React.useState(false)
  const demoTimer = React.useRef<number | null>(null)
  const b = s.brief
  const done = s.voice.done && stage === 'idle'
  const budgetOk = /^\d+$/.test(b.budget) && Number(b.budget) > 0
  const set = (p: Partial<typeof b>) => update((x) => ({ brief: { ...x.brief, ...p } }))

  // tick animation while recording
  React.useEffect(() => {
    if (stage !== 'listening') return
    const id = window.setInterval(() => {
      setLevels((prev) => prev.map((v, i) => {
        const target = 0.25 + Math.random() * 0.75 * (0.6 + 0.4 * Math.sin(Date.now() / 300 + i / 4))
        return v + (target - v) * 0.45
      }))
    }, 90)
    return () => window.clearInterval(id)
  }, [stage])
  React.useEffect(() => () => { if (demoTimer.current) window.clearInterval(demoTimer.current) }, [])

  const think = (text: string) => {
    const t = text.trim()
    if (!t) { setStage('idle'); return }
    setStage('thinking')
    setStep(0)
    STEPS.forEach((_, i) => later(() => setStep(i + 1), 560 * (i + 1)))
    later(() => {
      const p = parseBrief(t)
      const budget = p.budget ?? (Number(s.brief.budget) || undefined)
      const picks = buildDreamTeam(p.need, budget)
      update((x) => ({
        brief: {
          ...x.brief,
          idea: p.idea ?? x.brief.idea,
          date: p.date ?? x.brief.date,
          city: p.city ?? x.brief.city,
          budget: p.budget ? String(p.budget) : x.brief.budget,
          brand: p.brand ?? x.brief.brand,
          looks: p.looks ? String(p.looks) : x.brief.looks,
          images: p.images ? String(p.images) : x.brief.images,
          usage: p.usage ?? x.brief.usage,
        },
        have: Object.fromEntries(ROLE_IDS.map((r) => [r, !p.need[r]])) as Record<RoleId, boolean>,
        picks: { ...x.picks, ...picks },
        voice: { transcript: t, done: true, accepted: [] },
      }))
      setStage('idle')
    }, 560 * STEPS.length + 350)
  }

  const finishDemo = () => {
    if (demoTimer.current) window.clearInterval(demoTimer.current)
    demoTimer.current = null
    setShown(DEMO_SCRIPT)
    think(DEMO_SCRIPT)
  }

  const startDemo = () => {
    const words = DEMO_SCRIPT.split(' ')
    let i = 0
    setShown('')
    setStage('listening')
    demoTimer.current = window.setInterval(() => {
      i++
      setShown(words.slice(0, i).join(' '))
      if (i >= words.length) finishDemo()
    }, WORD_MS)
  }

  const onMic = () => {
    if (stage === 'thinking') return
    if (stage === 'listening') {
      if (mode === 'demo') finishDemo()
      else speech.stop()
      return
    }
    if (mode === 'demo') { startDemo(); return }
    setStage('listening')
    speech.start((t) => think(t))
  }
  React.useEffect(() => { if (stage === 'listening' && mode === 'voice' && !speech.listening && speech.error) setStage('idle') }, [speech.listening, speech.error, stage, mode])

  const reset = () => { update(() => ({ voice: { transcript: '', done: false, accepted: [] } })); speech.setTranscript(''); setTyped(''); setShown('') }
  const live = mode === 'demo' ? shown : speech.transcript

  return (
    <Screen
      backTo="/c" step={1} title={done ? 'Your matched crew' : 'Enter the brief'}
      subtitle={done ? 'Built from the brief, with a few suggestions.' : 'Tap the mic and read out the brand’s brief. Enter it once.'}
      footer={{
        total: done ? { label: `${team.length} people`, amount: inr(teamTotal) } : undefined,
        secondary: done ? { label: 'Start over', onClick: reset } : undefined,
        primary: done
          ? { label: 'Accept this crew', icon: Check, disabled: team.length === 0, onClick: () => nav('/c/team') }
          : { label: 'See what it needs', disabled: !b.idea.trim() || !budgetOk || stage !== 'idle', onClick: () => nav('/c/needs') },
      }}
    >
      {!done && (
        <div className="mx-auto flex max-w-[560px] flex-col items-center">
          {stage === 'idle' && (
            <div className="mb-3 flex rounded-full bg-surface p-1" role="radiogroup" aria-label="Recording source">
              {([['demo', 'Demo recording', PlayCircle], ['voice', 'My voice', Mic]] as const).map(([m, l, I]) => (
                <button
                  key={m} role="radio" aria-checked={mode === m} disabled={m === 'voice' && !speech.supported}
                  onClick={() => setMode(m)}
                  className={cn('flex h-11 items-center gap-2 rounded-full px-4 text-[13px] font-semibold transition disabled:opacity-40', mode === m ? 'bg-ink text-onink' : 'text-ink-soft')}
                >
                  <I className="h-4 w-4" aria-hidden />{l}
                </button>
              ))}
            </div>
          )}

          <Sunburst
            size={260}
            value={stage === 'listening' ? 1 : stage === 'thinking' ? step / STEPS.length : 0.12}
            levels={stage === 'listening' ? levels : undefined}
            className={cn(stage === 'thinking' && 'motion-safe:animate-[spin_6s_linear_infinite]')}
          >
            <button
              onClick={onMic}
              disabled={stage === 'thinking'}
              aria-label={stage === 'listening' ? 'Stop recording' : mode === 'demo' ? 'Play demo recording' : 'Start speaking'}
              aria-pressed={stage === 'listening'}
              className={cn(
                'relative grid h-24 w-24 place-items-center rounded-full transition active:scale-95 disabled:opacity-60',
                stage === 'listening' ? 'bg-rose text-white' : 'bg-ink text-onink',
                stage === 'thinking' && 'motion-safe:animate-[spin_6s_linear_infinite_reverse]',
              )}
            >
              {stage === 'listening' && <span className="absolute inset-0 rounded-full bg-rose/40 motion-safe:animate-ping" aria-hidden />}
              {stage === 'listening' ? <Square className="relative h-7 w-7 fill-current" aria-hidden />
                : stage === 'thinking' ? <Sparkles className="h-8 w-8" aria-hidden />
                  : <Mic className="h-9 w-9" aria-hidden />}
            </button>
          </Sunburst>

          <p className="mt-2 text-center font-display text-[18px] font-bold" aria-live="polite">
            {stage === 'listening' ? (mode === 'demo' ? 'Playing demo recording… tap to skip' : 'Listening… tap to finish')
              : stage === 'thinking' ? 'Building your dream team'
                : mode === 'demo' ? 'Tap to play a demo recording' : 'Tap and speak'}
          </p>
          {stage === 'listening' && mode === 'demo' && (
            <p className="mt-1 flex items-center gap-2 text-[12px] text-ink-mute"><span className="h-2 w-2 rounded-full bg-rose motion-safe:animate-pulse" aria-hidden />Riya · 0:{String(Math.min(59, Math.round((shown.split(' ').length * WORD_MS) / 1000))).padStart(2, '0')}</p>
          )}

          {stage === 'listening' && (
            <p className="mt-3 min-h-[72px] w-full rounded-[22px] bg-surface px-4 py-3 text-[15px] leading-relaxed text-ink-soft">
              {live || <span className="text-ink-faint">Say the brand, looks, images, rights, date, city and budget…</span>}
              <span className="ml-0.5 inline-block h-4 w-0.5 translate-y-0.5 bg-ink motion-safe:animate-pulse" aria-hidden />
            </p>
          )}

          {stage === 'thinking' && (
            <ul className="mt-4 w-full space-y-2.5 rounded-[24px] bg-surface p-4">
              {STEPS.map((t, i) => (
                <li key={t} className={cn('flex items-center gap-3 text-[14px] transition', i < step ? 'text-ink' : 'text-ink-faint')}>
                  <span className={cn('grid h-6 w-6 place-items-center rounded-full', i < step ? 'bg-sage text-onink' : 'bg-raised')}>
                    {i < step ? <Check className="h-3.5 w-3.5" strokeWidth={3} aria-hidden /> : <span className="h-1.5 w-1.5 rounded-full bg-ink-faint" />}
                  </span>
                  {t}
                </li>
              ))}
            </ul>
          )}

          {stage === 'idle' && (
            <>
              {speech.error && mode === 'voice' && <p className="mt-2 text-center text-[13px] text-rose" role="alert">{speech.error}</p>}
              <div className="mt-4 w-full rounded-[24px] bg-surface p-4">
                <p className="text-[12px] font-semibold uppercase tracking-[.1em] text-ink-mute">{mode === 'demo' ? 'In the demo, Riya says' : 'Try saying'}</p>
                <p className="mt-1.5 text-[14px] leading-relaxed text-ink-soft">“{DEMO_SCRIPT}”</p>
              </div>
              {typing ? (
                <form className="mt-3 w-full" onSubmit={(e) => { e.preventDefault(); think(typed) }}>
                  <Label htmlFor="typed">Type your brief</Label>
                  <textarea
                    id="typed" rows={3} value={typed} onChange={(e) => setTyped(e.target.value)}
                    placeholder="e.g. Jewellery catalogue for Tanishq, 3 looks, 30 images, Pune on 8 Jan, budget 90k…"
                    className="w-full resize-none rounded-2xl border border-line bg-surface px-4 py-3 text-[15px] placeholder:text-ink-faint focus:border-ink focus:outline-none"
                  />
                  <Button type="submit" size="sm" className="mt-2" disabled={!typed.trim()}><Sparkles className="h-4 w-4" aria-hidden /> Build my team</Button>
                </form>
              ) : (
                <button onClick={() => setTyping(true)} className="mt-2 flex min-h-[44px] items-center gap-2 text-[14px] font-semibold text-ink-soft">
                  <Keyboard className="h-4 w-4" aria-hidden /> Type instead
                </button>
              )}
            </>
          )}
        </div>
      )}

      {done && <Result onAgain={() => { reset(); later(() => onMic(), 60) }} />}

      {stage === 'idle' && (
        <div className="mx-auto mt-4 max-w-[560px] rounded-[24px] border border-line @2xl:max-w-none">
          <button onClick={() => setShowForm((v) => !v)} aria-expanded={showForm}
            className="flex min-h-[52px] w-full items-center justify-between px-4 text-[14px] font-semibold">
            {done ? 'Edit the details' : 'Or fill in the details'}
            <ChevronDown className={cn('h-4 w-4 transition', showForm && 'rotate-180')} aria-hidden />
          </button>
          {showForm && (
            <div className="grid gap-4 px-4 pb-4 @2xl:grid-cols-2">
              <div className="@2xl:col-span-2">
                <Label htmlFor="idea">What do you want to shoot?</Label>
                <Input id="idea" value={b.idea} onChange={(e) => set({ idea: e.target.value })} invalid={!b.idea.trim()} />
                {!b.idea.trim() && <p className="mt-1.5 text-[12px] text-rose">Tell us what you want to shoot.</p>}
              </div>
              <div><Label htmlFor="date">Shoot date</Label><Input id="date" icon={CalendarDays} value={b.date} onChange={(e) => set({ date: e.target.value })} /></div>
              <div><Label htmlFor="city">City</Label><Input id="city" icon={MapPin} value={b.city} onChange={(e) => set({ city: e.target.value })} /></div>
              <div>
                <Label htmlFor="budget">Budget</Label>
                <div className="relative">
                  <span className="pointer-events-none absolute left-4 top-1/2 z-10 -translate-y-1/2 font-semibold text-ink-mute">₹</span>
                  <Input id="budget" inputMode="numeric" className="pl-9" value={b.budget} invalid={!budgetOk} onChange={(e) => set({ budget: e.target.value.replace(/\s|,/g, '') })} />
                </div>
                {!budgetOk && <p className="mt-1.5 text-[12px] text-rose" role="alert">Enter your budget in digits only, like 120000.</p>}
              </div>
              <div><Label htmlFor="brand">Brand</Label><Input id="brand" value={b.brand} onChange={(e) => set({ brand: e.target.value })} /></div>
              <div><Label htmlFor="usage">Usage rights</Label><Input id="usage" value={b.usage} onChange={(e) => set({ usage: e.target.value })} /></div>
              <div><Label htmlFor="looks">Looks</Label><Input id="looks" inputMode="numeric" value={b.looks} onChange={(e) => set({ looks: e.target.value.replace(/\D/g, '') })} /></div>
              <div><Label htmlFor="images">Final images</Label><Input id="images" inputMode="numeric" value={b.images} onChange={(e) => set({ images: e.target.value.replace(/\D/g, '') })} /></div>
            </div>
          )}
        </div>
      )}
    </Screen>
  )
}

const REC_ICON: Record<Rec['kind'], React.ElementType> = { add: Plus, swap: Repeat, upgrade: ArrowUpRight, tip: Lightbulb }

function Result({ onAgain }: { onAgain: () => void }) {
  const { s, update, team, teamTotal } = useDemo()
  const b = s.brief
  const budget = Number(b.budget) || 0
  const diff = budget - teamTotal
  const recs = getRecs(s, team, teamTotal).filter((r) => !s.voice.accepted.some((a) => a.id === r.id))
  const accept = (r: Rec) => update((x) => ({ ...(r.patch ? r.patch(x) : {}), voice: { ...x.voice, accepted: [...x.voice.accepted, { id: r.id, title: r.title }] } }))

  return (
    <div className="grid gap-3 @2xl:grid-cols-[1fr_1.05fr] @2xl:items-start @2xl:gap-5">
      <div className="space-y-3">
        <Card className="rise p-4 @2xl:p-5">
          <p className="text-[12px] font-semibold uppercase tracking-[.1em] text-ink-mute">What I heard</p>
          <p className="mt-1.5 text-[14px] italic leading-relaxed text-ink-soft">“{s.voice.transcript}”</p>
          <div className="mt-3 flex flex-wrap gap-2">
            <Tag><Sparkles className="mr-1 h-3 w-3" aria-hidden />{b.brand} · {b.idea}</Tag>
            <Tag><CalendarDays className="mr-1 h-3 w-3" aria-hidden />{b.date}</Tag>
            <Tag><MapPin className="mr-1 h-3 w-3" aria-hidden />{b.city}</Tag>
            <Tag><Wallet className="mr-1 h-3 w-3" aria-hidden />{inr(budget)}</Tag>
            <Tag><FileText className="mr-1 h-3 w-3" aria-hidden />{b.looks} looks · {b.images} images</Tag>
            <Tag><ShieldCheck className="mr-1 h-3 w-3" aria-hidden />{b.usage} rights</Tag>
          </div>
        </Card>

        <div className="rise rounded-[28px] bg-surface p-4 @2xl:p-5" style={{ animationDelay: '120ms' }}>
          <div className="flex items-center gap-2">
            <span className="grid h-8 w-8 place-items-center rounded-full bg-sage/15 text-sage"><Lightbulb className="h-4 w-4" aria-hidden /></span>
            <p className="font-display text-[18px] font-bold">Recommendations</p>
          </div>
          <div className="mt-3 space-y-2.5">
            {s.voice.accepted.map((a) => (
              <div key={a.id} className="flex items-center gap-3 rounded-[20px] bg-sage/10 px-3.5 py-3 text-[14px]">
                <Check className="h-4 w-4 text-sage" strokeWidth={3} aria-hidden /><span className="flex-1">{a.title}</span><Badge tone="green">Added</Badge>
              </div>
            ))}
            {recs.map((r, i) => {
              const I = REC_ICON[r.kind]
              return (
                <div key={r.id} className="rise rounded-[20px] bg-raised p-3.5" style={{ animationDelay: `${200 + i * 110}ms` }}>
                  <div className="flex gap-3">
                    <span className={cn('grid h-8 w-8 shrink-0 place-items-center rounded-full', r.kind === 'tip' ? 'bg-tan/20 text-[#E2C29E]' : 'bg-sage/15 text-sage')}><I className="h-4 w-4" aria-hidden /></span>
                    <div className="min-w-0 flex-1">
                      <p className="text-[14px] font-semibold">{r.title}</p>
                      <p className="mt-0.5 text-[13px] leading-snug text-ink-mute">{r.body}</p>
                      {r.cta && <Button size="sm" variant="primary" className="mt-2.5" onClick={() => accept(r)}>{r.cta}</Button>}
                    </div>
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      </div>

      <div className="rise rounded-[28px] bg-surface p-4 @2xl:sticky @2xl:top-0 @2xl:p-5" style={{ animationDelay: '300ms' }}>
        <div className="flex items-center gap-4">
          <Sunburst size={112} count={52} value={budget ? Math.min(1, teamTotal / budget) : 0} label={`${inr(teamTotal)} of ${inr(budget)} budget`}>
            <div><p className="font-display text-[18px] font-bold leading-none">{budget ? Math.round((teamTotal / budget) * 100) : 0}%</p><p className="text-[10px] text-ink-mute">budget</p></div>
          </Sunburst>
          <div className="min-w-0 flex-1">
            <p className="text-[12px] font-semibold uppercase tracking-[.1em] text-ink-mute">Your matched crew</p>
            <p className="font-display text-[24px] font-bold leading-tight">{team.length} people · {inr(teamTotal)}</p>
            <Badge tone={diff >= 0 ? 'green' : 'red'} className="mt-1">{inr(Math.abs(diff))} {diff >= 0 ? 'under budget' : 'over budget'}</Badge>
          </div>
        </div>
        <div className="mt-3 divide-y divide-line">
          {team.map(({ role, creative: c }, i) => (
            <div key={role + c.id} className="rise flex items-center gap-3 py-3" style={{ animationDelay: `${420 + i * 140}ms` }}>
              <Avatar name={c.name} size={42} />
              <div className="min-w-0 flex-1">
                <p className="text-[12px] font-semibold uppercase tracking-wide text-ink-mute">{ROLES[role].label}</p>
                <p className="text-[15px] font-semibold">{c.name}</p>
                <p className="flex items-center gap-1 text-[12px] text-ink-mute"><Star className="h-3 w-3 fill-amber-400 text-amber-400" aria-hidden />{c.rating} · payment score {c.payScore}% · free {b.date.split(' ').slice(0, 2).join(' ')}</p>
              </div>
              <p className="text-[15px] font-semibold">{inr(c.fee)}</p>
            </div>
          ))}
        </div>
        {ROLE_IDS.some((r) => s.have[r]) && (
          <p className="mt-1 text-[12px] text-ink-mute">Not needed or already covered: {ROLE_IDS.filter((r) => s.have[r]).map((r) => ROLES[r].label.toLowerCase()).join(', ')}.</p>
        )}
        <button onClick={onAgain} className="mt-2 flex min-h-[44px] items-center gap-2 text-[14px] font-semibold text-ink-soft">
          <RotateCcw className="h-4 w-4" aria-hidden /> Record again
        </button>
      </div>
    </div>
  )
}

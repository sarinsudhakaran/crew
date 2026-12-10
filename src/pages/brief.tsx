import * as React from 'react'
import { useNavigate } from 'react-router-dom'
import { Mic, Square, Sparkles, Check, Keyboard, CalendarDays, MapPin, RotateCcw, Wand2, ChevronDown, Wallet, FileText } from 'lucide-react'
import { Screen } from '@/components/Screen'
import { Sunburst } from '@/components/Sunburst'
import { Card, Badge, Button, Input, Label, Select, Avatar, Tag } from '@/components/ui'
import { useDemo, useTimers } from '@/state/DemoContext'
import { parseBrief, buildDreamTeam, useSpeech } from '@/lib/voice'
import { ROLES, ROLE_IDS, type RoleId } from '@/data/mock'
import { inr, cn } from '@/lib/utils'

const EXAMPLE =
  'Music video for my new single on 17 December in Mumbai. Budget is 1.2 lakh. I already have a production manager, the script is a rough draft, and I need drone shots for the chorus.'
const STEPS = ['Understanding your idea', 'Spotting the roles you need', 'Matching people free on your date', 'Fitting it to your budget']
const N = 72

type Stage = 'idle' | 'listening' | 'thinking'

export function Brief() {
  const nav = useNavigate()
  const { s, update, team, teamTotal } = useDemo()
  const later = useTimers()
  const speech = useSpeech()
  const [stage, setStage] = React.useState<Stage>('idle')
  const [typing, setTyping] = React.useState(!speech.supported)
  const [typed, setTyped] = React.useState('')
  const [step, setStep] = React.useState(0)
  const [levels, setLevels] = React.useState<number[]>(() => Array(N).fill(0.35))
  const [showForm, setShowForm] = React.useState(false)
  const b = s.brief
  const done = s.voice.done && stage === 'idle'
  const budgetOk = /^\d+$/.test(b.budget) && Number(b.budget) > 0
  const set = (p: Partial<typeof b>) => update((x) => ({ brief: { ...x.brief, ...p } }))

  // animate ticks while listening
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

  const think = (text: string) => {
    const t = text.trim()
    if (!t) { setStage('idle'); return }
    setStage('thinking')
    setStep(0)
    STEPS.forEach((_, i) => later(() => setStep(i + 1), 650 * (i + 1)))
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
          script: p.script ?? (p.need.copy ? 'draft' : 'yes'),
        },
        have: Object.fromEntries(ROLE_IDS.map((r) => [r, !p.need[r]])) as Record<RoleId, boolean>,
        picks: { ...x.picks, ...picks },
        voice: { transcript: t, done: true },
      }))
      setStage('idle')
    }, 650 * STEPS.length + 400)
  }

  const onMic = () => {
    if (stage === 'listening') { speech.stop(); return }
    if (stage === 'thinking') return
    setStage('listening')
    speech.start((t) => think(t))
  }
  // speech ended with nothing heard
  React.useEffect(() => { if (stage === 'listening' && !speech.listening && speech.error) setStage('idle') }, [speech.listening, speech.error, stage])

  const reset = () => { update(() => ({ voice: { transcript: '', done: false } })); speech.setTranscript(''); setTyped('') }
  const budget = Number(b.budget) || 0
  const diff = budget - teamTotal

  return (
    <Screen
      backTo="/c" step={1} title={done ? 'Your dream team' : 'Describe your shoot'}
      subtitle={done ? 'Built from what you told us.' : 'Tap the mic and say what you want to make.'}
      footer={{
        secondary: done ? { label: 'Start over', onClick: reset } : undefined,
        primary: done
          ? { label: 'See my dream team', icon: Sparkles, disabled: team.length === 0, onClick: () => nav('/c/team') }
          : { label: 'See what it needs', disabled: !b.idea.trim() || !budgetOk || stage !== 'idle', onClick: () => nav('/c/needs') },
      }}
    >
      {!done && (
        <div className="flex flex-col items-center">
          <Sunburst
            size={250}
            value={stage === 'listening' ? 1 : stage === 'thinking' ? step / STEPS.length : 0.12}
            levels={stage === 'listening' ? levels : undefined}
            className={cn(stage === 'thinking' && 'motion-safe:animate-[spin_6s_linear_infinite]')}
          >
            <button
              onClick={onMic}
              disabled={stage === 'thinking' || (!speech.supported && stage === 'idle')}
              aria-label={stage === 'listening' ? 'Stop listening' : 'Start speaking'}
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

          <p className="mt-2 font-display text-[18px] font-bold" aria-live="polite">
            {stage === 'listening' ? 'Listening… tap to finish' : stage === 'thinking' ? 'Building your dream team' : speech.supported ? 'Tap to speak' : 'Voice isn’t available in this browser'}
          </p>

          {stage === 'listening' && (
            <p className="mt-3 min-h-[48px] w-full rounded-2xl bg-surface px-4 py-3 text-center text-[15px] text-ink-soft">
              {speech.transcript || <span className="text-ink-faint">Say the idea, date, city, budget and who you need…</span>}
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
              {speech.error && <p className="mt-2 text-center text-[13px] text-rose" role="alert">{speech.error}</p>}
              <div className="mt-4 w-full rounded-[24px] bg-surface p-4">
                <p className="text-[12px] font-semibold uppercase tracking-[.1em] text-ink-mute">Try saying</p>
                <p className="mt-1.5 text-[14px] leading-relaxed text-ink-soft">“{EXAMPLE}”</p>
                <Button size="sm" variant="soft" className="mt-3" onClick={() => think(EXAMPLE)}>
                  <Wand2 className="h-4 w-4" aria-hidden /> Use this example
                </Button>
              </div>
              {typing ? (
                <form className="mt-3 w-full" onSubmit={(e) => { e.preventDefault(); think(typed) }}>
                  <Label htmlFor="typed">Type your brief</Label>
                  <textarea
                    id="typed" rows={3} value={typed} onChange={(e) => setTyped(e.target.value)}
                    placeholder="e.g. Brand reel in Pune on 5 Jan, budget 60k, script is written…"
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

      {done && (
        <div className="space-y-3">
          <Card className="p-4">
            <p className="text-[12px] font-semibold uppercase tracking-[.1em] text-ink-mute">What I heard</p>
            <p className="mt-1.5 text-[14px] italic leading-relaxed text-ink-soft">“{s.voice.transcript}”</p>
            <div className="mt-3 flex flex-wrap gap-2">
              <Tag><Sparkles className="mr-1 h-3 w-3" aria-hidden />{b.idea}</Tag>
              <Tag><CalendarDays className="mr-1 h-3 w-3" aria-hidden />{b.date}</Tag>
              <Tag><MapPin className="mr-1 h-3 w-3" aria-hidden />{b.city}</Tag>
              <Tag><Wallet className="mr-1 h-3 w-3" aria-hidden />{inr(budget)}</Tag>
              <Tag><FileText className="mr-1 h-3 w-3" aria-hidden />Script: {b.script === 'yes' ? 'written' : b.script === 'draft' ? 'rough draft' : 'not yet'}</Tag>
            </div>
          </Card>

          <Card className="p-4">
            <div className="flex items-center justify-between">
              <p className="font-display text-[20px] font-bold">{team.length} people · {inr(teamTotal)}</p>
              <Badge tone={diff >= 0 ? 'green' : 'red'}>{inr(Math.abs(diff))} {diff >= 0 ? 'under' : 'over'}</Badge>
            </div>
            <div className="mt-3 divide-y divide-line">
              {team.map(({ role, creative: c }) => (
                <div key={role} className="flex items-center gap-3 py-2.5">
                  <Avatar name={c.name} size={38} />
                  <div className="min-w-0 flex-1">
                    <p className="text-[14px] font-semibold">{c.name}</p>
                    <p className="text-[12px] text-ink-mute">{ROLES[role].label} · ★ {c.rating}</p>
                  </div>
                  <p className="text-[14px] font-semibold">{inr(c.fee)}</p>
                </div>
              ))}
            </div>
            {ROLE_IDS.some((r) => s.have[r]) && (
              <p className="mt-2 text-[12px] text-ink-mute">
                Not needed or already covered: {ROLE_IDS.filter((r) => s.have[r]).map((r) => ROLES[r].label.toLowerCase()).join(', ')}.
              </p>
            )}
          </Card>
          <button onClick={() => { reset(); later(() => onMic(), 50) }} className="flex min-h-[44px] items-center gap-2 text-[14px] font-semibold text-ink-soft">
            <RotateCcw className="h-4 w-4" aria-hidden /> Say it again
          </button>
        </div>
      )}

      {stage === 'idle' && (
        <div className="mt-4 rounded-[24px] border border-line">
          <button onClick={() => setShowForm((v) => !v)} aria-expanded={showForm}
            className="flex min-h-[52px] w-full items-center justify-between px-4 text-[14px] font-semibold">
            {done ? 'Edit the details' : 'Or fill in the details'}
            <ChevronDown className={cn('h-4 w-4 transition', showForm && 'rotate-180')} aria-hidden />
          </button>
          {showForm && (
            <div className="space-y-4 px-4 pb-4">
              <div>
                <Label htmlFor="idea">What do you want to shoot?</Label>
                <Input id="idea" value={b.idea} onChange={(e) => set({ idea: e.target.value })} invalid={!b.idea.trim()} />
                {!b.idea.trim() && <p className="mt-1.5 text-[12px] text-rose">Tell us what you want to shoot.</p>}
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div><Label htmlFor="date">Shoot date</Label><Input id="date" icon={CalendarDays} value={b.date} onChange={(e) => set({ date: e.target.value })} /></div>
                <div><Label htmlFor="city">City</Label><Input id="city" icon={MapPin} value={b.city} onChange={(e) => set({ city: e.target.value })} /></div>
              </div>
              <div>
                <Label htmlFor="budget">Budget</Label>
                <div className="relative">
                  <span className="pointer-events-none absolute left-4 top-1/2 z-10 -translate-y-1/2 font-semibold text-ink-mute">₹</span>
                  <Input id="budget" inputMode="numeric" className="pl-9" value={b.budget} invalid={!budgetOk} onChange={(e) => set({ budget: e.target.value.replace(/\s|,/g, '') })} />
                </div>
                {!budgetOk && <p className="mt-1.5 text-[12px] text-rose" role="alert">Enter your budget in digits only, like 120000.</p>}
              </div>
              <div>
                <Label htmlFor="script">Is the script written?</Label>
                <Select id="script" value={b.script} onChange={(e) => {
                  const v = e.target.value as typeof b.script
                  update((x) => ({ brief: { ...x.brief, script: v }, have: { ...x.have, copy: v === 'yes' } }))
                }}>
                  <option value="yes">Yes</option>
                  <option value="draft">Rough draft</option>
                  <option value="no">Not yet</option>
                </Select>
                <p className="mt-1.5 text-[12px] text-ink-mute">If not, we add a copywriter to your crew.</p>
              </div>
            </div>
          )}
        </div>
      )}
    </Screen>
  )
}


import * as React from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import {
  Clock, CircleCheck, FileText, Lock, MessageCircle, Play, Send, AlertTriangle, CheckCircle2, Star, ShieldCheck, Hourglass, PartyPopper,
} from 'lucide-react'
import { Screen } from '@/components/Screen'
import { Card, Badge, Button, Input, Label, Select, Avatar, Row, SectionTitle, LegendRow } from '@/components/ui'
import { Sunburst } from '@/components/Sunburst'
import { useDemo, useTimers, type WorkStatus } from '@/state/DemoContext'
import { ROLES, REVIEW_NOTES, type RoleId } from '@/data/mock'
import { inr, firstName, cn } from '@/lib/utils'

/* 7. Offers */
export function Offers() {
  const nav = useNavigate()
  const { s, update, team, teamTotal, allSigned } = useDemo()
  const later = useTimers()
  React.useEffect(() => {
    const pending = team.filter((m) => s.offers[m.role] === 'sent').map((m) => m.role)
    pending.forEach((r, i) => later(() => update((x) => ({ offers: { ...x.offers, [r]: 'accepted' } })), 900 * (i + 1)))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
  const signed = team.filter((m) => s.offers[m.role] === 'accepted').length
  return (
    <Screen
      backTo="/c" step={4} title={allSigned ? 'Everyone has signed' : 'Offers sent'}
      subtitle={`${signed} of ${team.length} signed`}
      footer={{ total: { label: 'Team total', amount: inr(teamTotal) }, primary: { label: 'Continue to payment', disabled: !allSigned, onClick: () => nav('/c/pay') } }}
    >
      <div className="mb-4 h-2 overflow-hidden rounded-full bg-line" aria-hidden>
        <div className="h-full rounded-full bg-lime-deep transition-all duration-500" style={{ width: `${team.length ? (signed / team.length) * 100 : 0}%` }} />
      </div>
      <div className="grid gap-3 @2xl:grid-cols-2">
        {team.map(({ role, creative: c }) => {
          const ok = s.offers[role] === 'accepted'
          return (
            <Card key={role} className="p-4">
              <div className="flex items-center gap-3">
                <Avatar name={c.name} />
                <div className="min-w-0 flex-1">
                  <p className="font-semibold">{c.name}</p>
                  <p className="text-[13px] text-ink-mute">{ROLES[role].label} · {inr(c.fee)}</p>
                </div>
                {ok ? <Badge tone="green" icon={CircleCheck}>Signed</Badge> : <Badge tone="blue" icon={Clock}>Waiting</Badge>}
              </div>
              <button onClick={() => nav(`/c/contract/${role}`)} className="mt-2 flex min-h-[44px] items-center gap-1.5 text-[13px] font-semibold underline-offset-4 hover:underline">
                <FileText className="h-4 w-4" aria-hidden /> View contract
              </button>
            </Card>
          )
        })}
      </div>
      <p className="mt-4 flex items-center gap-2 text-[13px] text-ink-mute" aria-live="polite">
        {allSigned ? <><CircleCheck className="h-4 w-4 text-sage" aria-hidden />All contracts are signed.</> : <><Hourglass className="h-4 w-4" aria-hidden />Waiting for replies. You can pay once everyone signs.</>}
      </p>
    </Screen>
  )
}

/* 8. Contract */
export function Contract() {
  const { roleId } = useParams()
  const { s, team } = useDemo()
  const m = team.find((x) => x.role === roleId) ?? team[0]
  if (!m) return <Screen backTo="/c/offers" title="Contract" subtitle="No one is on this role." />
  const ok = s.offers[m.role] === 'accepted'
  return (
    <Screen backTo={-1} label="Contract" title={m.creative.name} subtitle={ROLES[m.role].label}>
      <div className="mb-4 flex items-center gap-3">
        <Avatar name={m.creative.name} size={56} />
        {ok ? <Badge tone="green" icon={CircleCheck}>Signed</Badge> : <Badge tone="blue" icon={Clock}>Waiting</Badge>}
      </div>
      <Card className="divide-y divide-line py-1">
        <Row k="Shoot" v={s.brief.idea} />
        <Row k="Date and place" v={`${s.brief.date} · ${s.brief.city}`} />
        <Row k="Deliverable" v={ROLES[m.role].deliverable} />
        <Row k="Due" v={ROLES[m.role].due} />
        <Row k="Fee" v={inr(m.creative.fee)} strong />
        <Row k="Payment" v="Paid in full into escrow when everyone signs" />
        <Row k="Release" v="When you approve the deliverable" />
        <Row k="If you disagree" v="Fee stays held and these terms decide" />
        <Row k="Cancellation" v="Free until 72 hours before the shoot" />
      </Card>
    </Screen>
  )
}

/* 9. Pay */
export function Pay() {
  const nav = useNavigate()
  const { s, update, team, serviceFee, grandTotal } = useDemo()
  const later = useTimers()
  const [method, setMethod] = React.useState('upi')
  const pay = () => {
    update(() => ({ paying: true }))
    const done = () => {
      update((x) => ({ paying: false, funded: true, status: Object.fromEntries(team.map((m) => [m.role, 'working'])) as typeof x.status }))
      nav('/c/project')
    }
    later(done, 1200)
  }
  return (
    <Screen
      backTo="/c/offers" step={5} title="Pay once" subtitle="One payment covers the whole crew."
      footer={{ primary: { label: `Pay ${inr(grandTotal)}`, loading: s.paying, icon: Lock, onClick: pay } }}
    >
      <Card className="py-2">
        {team.map(({ role, creative: c }) => (
          <div key={role} className="flex items-center gap-3 border-b border-line py-3 last:border-0">
            <Avatar name={c.name} size={36} />
            <div className="min-w-0 flex-1">
              <p className="text-[14px] font-semibold">{c.name}</p>
              <p className="text-[12px] text-ink-mute">{ROLES[role].label}</p>
            </div>
            <p className="font-semibold">{inr(c.fee)}</p>
          </div>
        ))}
        <div className="flex justify-between border-t border-dashed border-line py-3 text-[14px]">
          <span className="text-ink-mute">Service fee (5%)</span><span className="font-semibold">{inr(serviceFee)}</span>
        </div>
        <div className="flex items-baseline justify-between border-t border-line py-3">
          <span className="font-display text-[16px] font-bold">Total today</span>
          <span className="font-display text-[22px] font-extrabold">{inr(grandTotal)}</span>
        </div>
      </Card>
      <div className="mt-4">
        <Label htmlFor="method">Pay with</Label>
        <Select id="method" value={method} onChange={(e) => setMethod(e.target.value)}>
          <option value="upi">UPI</option>
          <option value="card">Credit or debit card</option>
          <option value="net">Net banking</option>
        </Select>
      </div>
      <div className="mt-4 flex gap-3 rounded-xl3 border border-sage/25 bg-sage/10 p-4">
        <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-ink text-onink"><Lock className="h-4 w-4" aria-hidden /></span>
        <p className="text-[14px]"><b>Held in escrow.</b> Nobody is paid until you approve their work.</p>
      </div>
    </Screen>
  )
}

/* 10. Project */
const STATUS: Record<WorkStatus, { label: string; tone: 'grey' | 'amber' | 'green' | 'red'; icon: React.ElementType }> = {
  working: { label: 'In progress', tone: 'grey', icon: Hourglass },
  delivered: { label: 'Ready to review', tone: 'amber', icon: Clock },
  paid: { label: 'Paid', tone: 'green', icon: CircleCheck },
  issue: { label: 'Issue raised', tone: 'red', icon: AlertTriangle },
}
export function Project() {
  const nav = useNavigate()
  const { s, update, team, teamTotal, paidOut, held, allPaid, serviceFee } = useDemo()
  const paidN = team.filter((m) => s.status[m.role] === 'paid').length
  const later = useTimers()
  React.useEffect(() => {
    const working = team.filter((m) => s.status[m.role] === 'working').map((m) => m.role)
    working.forEach((r, i) =>
      later(() => update((x) => (x.status[r] === 'working' ? { status: { ...x.status, [r]: 'delivered' } } : {})), 2200 * (i + 1)),
    )
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
  const pct = teamTotal ? (paidOut / teamTotal) * 100 : 0
  return (
    <Screen
      backTo="/c" title={s.brief.idea} subtitle={`${s.brief.date} · ${s.brief.city}`}
      footer={{ primary: { label: allPaid ? 'Rate your team' : 'Approve all work to finish', disabled: !allPaid, icon: Star, onClick: () => nav('/c/rate') } }}
    >
      <div className="flex flex-col items-center">
        <Sunburst size={232} value={teamTotal ? held / teamTotal : 0} label={`${inr(held)} held in escrow, ${inr(paidOut)} paid out of ${inr(teamTotal)}`}>
          <div>
            <p className="font-display text-[30px] font-bold leading-none">{inr(held)}</p>
            <p className="mt-1 text-[13px] text-ink-mute">Held in escrow</p>
          </div>
        </Sunburst>
      </div>
      <div className="mt-2 rounded-[28px] bg-surface p-5">
        <div className="flex items-center justify-between">
          <p className="font-display text-[20px] font-bold">{paidN} of {team.length} paid</p>
          <Badge tone="green" icon={ShieldCheck}>Funded</Badge>
        </div>
        <div className="mt-3">
          <LegendRow color="#7FC897" label="Paid out" mid={`${paidN}/${team.length}`} right={inr(paidOut)} />
          <LegendRow color="#F5F5F4" label="Held for the crew" mid={`${team.length - paidN}/${team.length}`} right={inr(held)} />
          <LegendRow color="#A88A6E" label="Service fee" mid="5%" right={inr(serviceFee)} />
        </div>
        <div className="mt-3 h-2 overflow-hidden rounded-full bg-raised" role="progressbar" aria-valuenow={Math.round(pct)} aria-valuemin={0} aria-valuemax={100} aria-label="Share paid out">
          <div className="h-full rounded-full bg-gradient-to-r from-sage-soft to-tan transition-all duration-500" style={{ width: `${pct}%` }} />
        </div>
        <p className="mt-2 text-[13px] text-ink-mute">{inr(paidOut)} paid out of {inr(teamTotal)}</p>
      </div>

      <Button variant="outline" size="lg" className="mt-3 w-full" onClick={() => nav('/c/chat')}>
        <MessageCircle className="h-4 w-4" aria-hidden /> Team chat · {s.messages.length} messages
      </Button>

      <SectionTitle>Deliveries</SectionTitle>
      <div className="grid gap-3 @2xl:grid-cols-2">
        {team.map(({ role, creative: c }) => {
          const st = STATUS[s.status[role] ?? 'working']
          return (
            <Card key={role} className="p-4">
              <div className="flex items-start gap-3">
                <Avatar name={c.name} size={40} />
                <div className="min-w-0 flex-1">
                  <p className="font-semibold">{c.name} · {inr(c.fee)}</p>
                  <p className="text-[13px] text-ink-mute">{ROLES[role].deliverable}</p>
                </div>
                <Badge tone={st.tone} icon={st.icon}>{st.label}</Badge>
              </div>
              {s.status[role] === 'delivered' && (
                <Button size="sm" className="mt-3 w-full" onClick={() => nav(`/c/review/${role}`)}>Review</Button>
              )}
              {s.status[role] === 'issue' && (
                <Button size="sm" variant="outline" className="mt-3 w-full" onClick={() => update((x) => ({ status: { ...x.status, [role]: 'delivered' } }))}>Mark resolved</Button>
              )}
            </Card>
          )
        })}
      </div>
    </Screen>
  )
}

/* 11. Chat */
export function Chat() {
  const { s, update } = useDemo()
  const later = useTimers()
  const [text, setText] = React.useState('')
  const end = React.useRef<HTMLDivElement>(null)
  React.useEffect(() => { end.current?.scrollIntoView({ block: 'end' }) }, [s.messages.length])
  const send = () => {
    const t = text.trim()
    if (!t) return
    update((x) => ({ messages: [...x.messages, { id: 'u' + Date.now(), from: 'You', text: t, mine: true }] }))
    setText('')
    later(() => update((x) => ({ messages: [...x.messages, { id: 'r' + Date.now(), from: 'Ritika Shah', text: 'Noted, will share with everyone.' }] })), 1200)
  }
  return (
    <Screen
      backTo="/c/project" label="Team chat" title="Team chat" subtitle={s.brief.idea}
      footer={{
        extra: (
          <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); send() }}>
            <div className="flex-1"><Input placeholder="Message the team" value={text} onChange={(e) => setText(e.target.value)} aria-label="Message" /></div>
            <Button type="submit" size="icon" className="h-12 w-12" disabled={!text.trim()} aria-label="Send message"><Send className="h-5 w-5" aria-hidden /></Button>
          </form>
        ),
      }}
    >
      <div className="space-y-3" aria-live="polite">
        {s.messages.map((m) => (
          <div key={m.id} className={cn('flex flex-col', m.mine ? 'items-end' : 'items-start')}>
            <span className="mb-1 px-1 text-[12px] font-semibold text-ink-mute">{m.mine ? 'You' : m.from}</span>
            <p className={cn('max-w-[80%] rounded-[20px] px-4 py-2.5 text-[14px] leading-snug', m.mine ? 'rounded-br-md bg-ink text-onink' : 'rounded-bl-md border border-line bg-surface')}>{m.text}</p>
          </div>
        ))}
        <div ref={end} />
      </div>
    </Screen>
  )
}

/* 12. Review */
const REASONS = ['Quality is not what we agreed', 'Something is missing', 'Delivered late']
export function ReviewWork() {
  const nav = useNavigate()
  const { roleId } = useParams()
  const { team, update } = useDemo()
  const m = team.find((x) => x.role === roleId) ?? team[0]
  const [issue, setIssue] = React.useState(false)
  const [reason, setReason] = React.useState(REASONS[0])
  const [details, setDetails] = React.useState('')
  if (!m) return <Screen backTo="/c/project" title="Review" />
  const { role, creative: c } = m
  const fn = firstName(c.name)
  const setStatus = (st: WorkStatus) => { update((x) => ({ status: { ...x.status, [role]: st } })); nav('/c/project') }
  return (
    <Screen
      backTo="/c/project" label="Review" title={ROLES[role].deliverable} subtitle={`From ${c.name}`}
      footer={{
        secondary: issue ? { label: 'Cancel', onClick: () => setIssue(false) } : { label: 'Raise an issue', danger: true, onClick: () => setIssue(true) },
        primary: issue
          ? { label: `Send issue to ${fn}`, icon: Send, disabled: !details.trim(), onClick: () => setStatus('issue') }
          : { label: `Approve and pay ${inr(c.fee)}`, icon: CheckCircle2, onClick: () => setStatus('paid') },
      }}
    >
      <div className="relative grid aspect-[16/10] place-items-center overflow-hidden rounded-xl3 border border-line bg-raised" role="img" aria-label="Video preview">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_30%_20%,rgba(212,243,107,.25),transparent_60%)]" />
        <span className="grid h-14 w-14 place-items-center rounded-full bg-ink"><Play className="ml-0.5 h-6 w-6 fill-onink text-onink" aria-hidden /></span>
        <p className="absolute bottom-3 left-4 text-[12px] font-medium text-white/80">{role}_delivery_v1.mp4</p>
      </div>
      <Card className="mt-4 flex items-center gap-3 p-4">
        <Avatar name={c.name} />
        <div className="min-w-0 flex-1">
          <p className="font-semibold">{c.name}</p>
          <p className="text-[13px] text-ink-mute">{ROLES[role].deliverable}</p>
        </div>
        <p className="font-display font-extrabold">{inr(c.fee)}</p>
      </Card>
      <div className="mt-3 rounded-xl3 bg-lav p-4">
        <p className="text-[13px] font-bold">Note from {fn}</p>
        <p className="mt-1 text-[14px]">{REVIEW_NOTES[role as RoleId]}</p>
      </div>
      {issue && (
        <Card className="mt-4 space-y-3 border-rose/40">
          <div>
            <Label htmlFor="reason">What went wrong?</Label>
            <Select id="reason" value={reason} onChange={(e) => setReason(e.target.value)}>
              {REASONS.map((r) => <option key={r}>{r}</option>)}
            </Select>
          </div>
          <div>
            <Label htmlFor="details">Details</Label>
            <Input id="details" placeholder="Tell them what to fix" value={details} onChange={(e) => setDetails(e.target.value)} />
          </div>
          <p className="flex gap-2 text-[13px] text-ink-mute"><Lock className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />The fee stays in escrow. {fn} can fix it, or the contract terms decide.</p>
        </Card>
      )}
    </Screen>
  )
}

/* 13. Rate */
export function Rate() {
  const nav = useNavigate()
  const { s, update, team, allRated } = useDemo()
  const [review, setReview] = React.useState('')
  return (
    <Screen
      backTo="/c/project" title="Rate your team" subtitle="How did each person do?"
      footer={{ primary: { label: allRated ? 'Finish' : 'Rate everyone to finish', disabled: !allRated, onClick: () => { update(() => ({ finished: true })); nav('/c/done') } } }}
    >
      <div className="grid gap-3 @2xl:grid-cols-2">
        {team.map(({ role, creative: c }) => (
          <Card key={role} className="p-4">
            <div className="flex items-center gap-3">
              <Avatar name={c.name} size={40} />
              <div><p className="font-semibold">{c.name}</p><p className="text-[12px] text-ink-mute">{ROLES[role].label}</p></div>
            </div>
            <div className="mt-2 flex gap-1" role="radiogroup" aria-label={`Rate ${c.name}`}>
              {[1, 2, 3, 4, 5].map((n) => {
                const on = (s.stars[role] ?? 0) >= n
                return (
                  <button key={n} role="radio" aria-checked={s.stars[role] === n} aria-label={`${n} star${n > 1 ? 's' : ''}`}
                    onClick={() => update((x) => ({ stars: { ...x.stars, [role]: n } }))}
                    className="grid h-11 w-11 place-items-center rounded-full transition hover:bg-raised">
                    <Star className={cn('h-7 w-7', on ? 'fill-amber-400 text-amber-400' : 'text-line')} aria-hidden />
                  </button>
                )
              })}
            </div>
          </Card>
        ))}
      </div>
      <div className="mt-4">
        <Label htmlFor="review">Review (optional)</Label>
        <Input id="review" placeholder="What stood out?" value={review} onChange={(e) => setReview(e.target.value)} />
      </div>
      <p className="mt-3 text-[13px] text-ink-mute">Ratings show on each profile and shape who we recommend next.</p>
    </Screen>
  )
}

/* 14. Done */
export function Done() {
  const nav = useNavigate()
  const { s, team, teamTotal } = useDemo()
  const rated = team.map((m) => s.stars[m.role] ?? 0)
  const avg = rated.length ? rated.reduce((a, b) => a + b, 0) / rated.length : 0
  return (
    <Screen title="All done" subtitle={s.brief.idea} footer={{ primary: { label: 'Back to your shoots', onClick: () => nav('/c') } }}>
      <div className="flex flex-col items-center rounded-xl3 border border-line bg-surface p-6 text-center">
        <span className="grid h-20 w-20 place-items-center rounded-full bg-ink text-onink"><PartyPopper className="h-9 w-9" aria-hidden /></span>
        <p className="mt-4 font-display text-[26px] font-extrabold">{inr(teamTotal)} paid to {team.length} people</p>
        <p className="mt-1 text-[14px] text-ink/70">Average rating {avg.toFixed(1)} of 5. Your reviews are now on their profiles.</p>
      </div>
      <Card className="mt-4 py-1">
        {team.map(({ role, creative: c }) => (
          <div key={role} className="flex items-center gap-3 border-b border-line py-3 last:border-0">
            <Avatar name={c.name} size={36} />
            <div className="min-w-0 flex-1">
              <p className="text-[14px] font-semibold">{c.name}</p>
              <p className="flex items-center gap-1 text-[12px] text-ink-mute"><Star className="h-3 w-3 fill-amber-400 text-amber-400" aria-hidden />{s.stars[role] ?? 0} of 5</p>
            </div>
            <Badge tone="green" icon={CircleCheck}>{inr(c.fee)}</Badge>
          </div>
        ))}
      </Card>
    </Screen>
  )
}

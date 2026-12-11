import * as React from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import {
  Clock, CircleCheck, FileText, Lock, MessageCircle, Send, Star, ShieldCheck, Hourglass, PartyPopper, MapPin,
  Link2, Building2, Image, Plus, X, Repeat, Timer, Wallet, ExternalLink, FastForward,
} from 'lucide-react'
import { Screen } from '@/components/Screen'
import { Card, Badge, Button, Input, Label, Avatar, Row, SectionTitle, LegendRow, StatTile } from '@/components/ui'
import { Sunburst } from '@/components/Sunburst'
import { useDemo, useTimers } from '@/state/DemoContext'
import { ROLES, PEOPLE, PAST_SHOOT, type RoleId } from '@/data/mock'
import { TAX, EXTRA_LOOK } from '@/lib/money'
import { inr, firstName, cn, shortDate } from '@/lib/utils'

const AUTO_DAYS = 3
const addDays = (date: string, n: number) => {
  const d = new Date(date)
  if (isNaN(+d)) return `${n} days after delivery`
  d.setDate(d.getDate() + n)
  return d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })
}

/* Tax table used by the contract and the brand */
export function TaxTable({ compact }: { compact?: boolean }) {
  const { team, money } = useDemo()
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[320px] text-[13px]">
        <thead>
          <tr className="text-left text-[11px] uppercase tracking-wide text-ink-mute">
            <th className="py-2 font-semibold">Supplier</th>
            <th className="py-2 text-right font-semibold">Fee</th>
            <th className="py-2 text-right font-semibold">GST</th>
            {!compact && <th className="py-2 text-right font-semibold">TDS</th>}
            <th className="py-2 text-right font-semibold">{compact ? 'Total' : 'Payout'}</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-line">
          {team.map(({ role, creative: c, line: l }) => (
            <tr key={role}>
              <td className="py-2.5 pr-2"><p className="font-semibold">{firstName(c.name)}</p><p className="text-[11px] text-ink-mute">{ROLES[role].short}</p></td>
              <td className="py-2.5 text-right">{inr(l.fee)}</td>
              <td className="py-2.5 text-right text-ink-soft">{l.gst ? inr(l.gst) : '—'}</td>
              {!compact && <td className="py-2.5 text-right text-ink-soft">−{inr(l.tds)}<span className="block text-[10px] text-ink-faint">{TAX[role].sec} · {TAX[role].tds * 100}%</span></td>}
              <td className="py-2.5 text-right font-semibold">{inr(compact ? l.gross : l.net)}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <div className="mt-2 space-y-1 border-t border-line pt-3 text-[13px]">
        <div className="flex justify-between"><span className="text-ink-mute">Crew fees + GST</span><span>{inr(money.crew)}</span></div>
        <div className="flex justify-between"><span className="text-ink-mute">Platform fee (5%) + GST</span><span>{inr(money.platform + money.platformGst)}</span></div>
        {!compact && <div className="flex justify-between"><span className="text-ink-mute">TDS held back and filed for you</span><span>{inr(money.tds)}</span></div>}
        <div className="flex justify-between pt-1 font-display text-[16px] font-bold"><span>Brand pays into escrow</span><span>{inr(money.brand)}</span></div>
      </div>
      <p className="mt-2 text-[11px] text-ink-faint">Sample GST and TDS rates for the prototype. Real rates depend on each supplier’s registration.</p>
    </div>
  )
}

/* 7. One contract + signatures */
export function Offers() {
  const nav = useNavigate()
  const { s, update, team, money, allSigned } = useDemo()
  const later = useTimers()
  React.useEffect(() => {
    const pending = team.filter((m) => s.offers[m.role] === 'sent').map((m) => m.role)
    pending.forEach((r, i) => later(() => update((x) => ({ offers: { ...x.offers, [r]: 'signed' } })), 800 * (i + 1)))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
  const signed = team.filter((m) => s.offers[m.role] === 'signed').length
  const b = s.brief
  return (
    <Screen
      backTo="/c" step={4} title={allSigned ? 'Everyone has signed' : 'One contract, sent'}
      subtitle={`${signed} of ${team.length} suppliers signed · ${b.brand} · ${b.date}`}
      footer={{ total: { label: 'Brand pays', amount: inr(money.brand) }, primary: { label: `Request advance from ${b.brand}`, disabled: !allSigned, onClick: () => nav('/c/pay') } }}
    >
      <div className="grid gap-4 @2xl:grid-cols-2 @2xl:items-start">
        <div className="space-y-4">
          <div className="rounded-[28px] bg-surface p-4">
            <p className="mb-2 font-display text-[17px] font-bold">Signatures</p>
            <div className="mb-3 h-2 overflow-hidden rounded-full bg-raised" aria-hidden>
              <div className="h-full rounded-full bg-gradient-to-r from-sage-soft to-sage transition-all duration-500" style={{ width: `${team.length ? (signed / team.length) * 100 : 0}%` }} />
            </div>
            <div className="divide-y divide-line">
              <div className="flex items-center gap-3 py-2.5">
                <Avatar name="Frame Co" size={36} />
                <div className="min-w-0 flex-1"><p className="text-[14px] font-semibold">{PEOPLE.buyer.agency} (you)</p><p className="text-[12px] text-ink-mute">Producer</p></div>
                <Badge tone="green" icon={CircleCheck}>Signed</Badge>
              </div>
              {team.map(({ role, creative: c }) => {
                const ok = s.offers[role] === 'signed'
                return (
                  <button key={role} onClick={() => nav(`/c/contract/${role}`)} className="flex w-full items-center gap-3 py-2.5 text-left">
                    <Avatar name={c.name} size={36} />
                    <div className="min-w-0 flex-1"><p className="text-[14px] font-semibold">{c.name}</p><p className="text-[12px] text-ink-mute">{ROLES[role].label} · view terms</p></div>
                    {ok ? <Badge tone="green" icon={CircleCheck}>Signed</Badge> : <Badge tone="blue" icon={Clock}>Waiting</Badge>}
                  </button>
                )
              })}
            </div>
          </div>

          <div className="rounded-[28px] bg-surface p-4">
            <p className="font-display text-[17px] font-bold">Payment stages</p>
            <ol className="mt-3 space-y-3">
              {[
                { t: 'Advance', d: `${b.brand} pays ${inr(money.brand)} into escrow once everyone signs. You pay nothing.`, I: Wallet },
                { t: 'Shoot day', d: 'Studio, gear, makeup and assistants are paid automatically at wrap.', I: MapPin },
                { t: 'Delivery', d: `The photographer is paid when ${b.brand} approves the images, or automatically ${AUTO_DAYS} days after delivery.`, I: Image },
              ].map(({ t, d, I }, i) => (
                <li key={t} className="flex gap-3">
                  <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-raised text-[13px] font-bold">{i + 1}</span>
                  <div><p className="flex items-center gap-1.5 text-[14px] font-semibold"><I className="h-3.5 w-3.5 text-ink-mute" aria-hidden />{t}</p><p className="text-[13px] text-ink-mute">{d}</p></div>
                </li>
              ))}
            </ol>
          </div>
        </div>

        <div className="space-y-4">
          <Card className="divide-y divide-line py-1">
            <Row k="Shoot" v={`${b.brand} · ${b.idea}`} />
            <Row k="Scope" v={`${b.looks} looks · ${b.images} retouched images`} />
            <Row k="Usage rights" v={`${b.usage}, granted to ${b.brand}`} />
            <Row k="Changes" v="Extra looks are approved in the app and added to escrow" />
            <Row k="Cancellation" v="Free until 72 hours before. Inside 72 hours, 50% of each fee is paid from escrow." />
            <Row k="Disputes" v="Money stays in escrow and these terms decide" />
          </Card>
          <div className="rounded-[28px] bg-surface p-4">
            <p className="mb-1 font-display text-[17px] font-bold">Tax, worked out</p>
            <TaxTable />
          </div>
        </div>
      </div>
    </Screen>
  )
}

/* 8. One supplier's terms */
export function Contract() {
  const { roleId } = useParams()
  const { s, team } = useDemo()
  const m = team.find((x) => x.role === roleId) ?? team[0]
  if (!m) return <Screen backTo="/c/offers" title="Contract" subtitle="No one is on this role." />
  const ok = s.offers[m.role] === 'signed'
  const l = m.line
  const t = TAX[m.role]
  return (
    <Screen backTo={-1} label="Contract" title={m.creative.name} subtitle={`${ROLES[m.role].label} · part of one contract`}>
      <div className="mb-4 flex items-center gap-3">
        <Avatar name={m.creative.name} size={56} />
        {ok ? <Badge tone="green" icon={CircleCheck}>Signed</Badge> : <Badge tone="blue" icon={Clock}>Waiting</Badge>}
        <Badge tone="grey">Pay score {m.creative.payScore}%</Badge>
      </div>
      <Card className="divide-y divide-line py-1 @2xl:max-w-[720px]">
        <Row k="Deliverable" v={ROLES[m.role].deliverable} />
        <Row k="Due" v={ROLES[m.role].due} />
        <Row k="Paid at" v={ROLES[m.role].stage === 'shoot' ? 'Wrap on shoot day' : `Brand approval, or auto after ${AUTO_DAYS} days`} />
        <Row k="Fee" v={inr(l.fee)} strong />
        <Row k="GST" v={t.gst ? `${inr(l.gst)} (18%)` : 'Not registered'} />
        <Row k={`TDS (${t.sec})`} v={`−${inr(l.tds)} (${t.tds * 100}%), filed by the platform`} />
        <Row k="Payout" v={inr(l.net)} strong />
        <Row k="Cancellation" v="Free until 72 hours before. Inside 72 hours, 50% of the fee is paid." />
        <Row k="Extra time" v="Approved in the app and paid with the stage" />
      </Card>
    </Screen>
  )
}

/* 9. Advance from the brand */
export function Pay() {
  const nav = useNavigate()
  const { s, update, money, team } = useDemo()
  const b = s.brief
  return (
    <Screen
      backTo="/c/offers" step={5} title={s.funded ? `${b.brand} funded the shoot` : `Get the advance from ${b.brand}`}
      subtitle={s.funded ? 'The money is in escrow. You paid nothing.' : 'They pay into escrow. Nobody, including you, fronts cash.'}
      footer={{
        primary: s.funded
          ? { label: 'Go to the shoot', onClick: () => nav('/c/project') }
          : s.linkSent
            ? { label: `Open ${b.brand}’s view`, icon: ExternalLink, onClick: () => nav('/b/fund') }
            : { label: `Send payment link to ${b.brand}`, icon: Send, onClick: () => update(() => ({ linkSent: true })) },
      }}
    >
      <div className="grid gap-4 @2xl:grid-cols-2 @2xl:items-start">
        <div className="space-y-3">
          <div className="grid grid-cols-2 gap-2.5">
            <StatTile value={inr(0)} label="You pay" note="₹0 fronted" />
            <StatTile value={`${team.length}`} label="Suppliers" note="all signed" tone="tan" />
          </div>
          {s.funded ? (
            <div className="flex gap-3 rounded-[24px] border border-sage/25 bg-sage/10 p-4">
              <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-sage" aria-hidden />
              <p className="text-[14px]"><b>{inr(money.brand)} received from {b.brand}.</b> Every supplier now sees “your share is secured”.</p>
            </div>
          ) : s.linkSent ? (
            <div className="rounded-[24px] bg-surface p-4">
              <p className="flex items-center gap-2 text-[14px] font-semibold"><Link2 className="h-4 w-4" aria-hidden />Link sent to neha@lumenskin.in</p>
              <p className="mt-1 flex items-center gap-2 text-[13px] text-ink-mute"><Hourglass className="h-4 w-4" aria-hidden />Waiting for {b.brand} to pay. Open their view to see what they see.</p>
            </div>
          ) : (
            <div className="flex gap-3 rounded-[24px] bg-surface p-4">
              <Lock className="mt-0.5 h-5 w-5 shrink-0" aria-hidden />
              <p className="text-[14px]">{b.brand} pays one advance into escrow. Suppliers are paid from it at each stage, and you never touch the money.</p>
            </div>
          )}
        </div>
        <div className="rounded-[28px] bg-surface p-4">
          <p className="mb-1 font-display text-[17px] font-bold">What {b.brand} pays</p>
          <TaxTable compact />
        </div>
      </div>
    </Screen>
  )
}

/* 10. Shoot hub: shoot day, change request, delivery, payout */
const STAGE_ROLES = (r: RoleId) => ROLES[r].stage === 'shoot'
export function Project() {
  const nav = useNavigate()
  const { s, update, setShoot, team, money, paidOut, held, allPaid, frozen } = useDemo()
  const later = useTimers()
  const b = s.brief
  const st = s.shoot
  const allIn = team.every((m) => st.checkins[m.role])
  const extraTotal = team.reduce((a, m) => a + (EXTRA_LOOK[m.role] ?? 0), 0)

  const startDay = () => setShoot({ stage: 'live' })
  const wrap = () => update((x) => ({
    shoot: { ...x.shoot, stage: 'wrapped' },
    status: { ...x.status, ...Object.fromEntries(team.filter((m) => STAGE_ROLES(m.role)).map((m) => [m.role, 'paid'])) },
  }))
  // Each automatic step is driven by the current state, so it resumes after leaving the screen or reloading.
  const nextIn = team.find((m) => !st.checkins[m.role])
  React.useEffect(() => {
    if (frozen) return
    let id: number | undefined
    if (st.stage === 'live' && nextIn) {
      const i = team.indexOf(nextIn)
      id = window.setTimeout(() => update((x) => ({
        shoot: { ...x.shoot, checkins: { ...x.shoot.checkins, [nextIn.role]: `07:${String(38 + i * 4).padStart(2, '0')}` } },
        status: { ...x.status, [nextIn.role]: 'in' },
      })), 650)
    } else if (st.stage === 'live' && st.change === 'none') {
      id = window.setTimeout(() => update((x) => (x.shoot.change === 'none' ? { shoot: { ...x.shoot, change: 'pending' } } : {})), 900)
    } else if (st.stage === 'wrapped') {
      id = window.setTimeout(() => setShoot({ stage: 'delivered' }), 1800)
    }
    return () => window.clearTimeout(id)
  }, [frozen, st.stage, st.change, nextIn?.role]) // eslint-disable-line react-hooks/exhaustive-deps
  const approveChange = () => update((x) => ({ shoot: { ...x.shoot, change: 'approved' }, brief: { ...x.brief, looks: String(+x.brief.looks + 1), images: String(+x.brief.images + 5) } }))
  const autoApprove = () => update((x) => ({ shoot: { ...x.shoot, stage: 'approved', approvedBy: 'auto' }, status: { ...x.status, photo: 'paid' } }))

  const footer = allPaid
    ? { label: 'Rate your crew', icon: Star, onClick: () => nav('/c/rate') }
    : st.stage === 'ready' ? { label: 'Start shoot day', icon: MapPin, onClick: startDay }
      : st.stage === 'live' ? (st.change === 'pending'
        ? { label: `Approve extra look · +${inr(extraTotal)}`, icon: Plus, onClick: approveChange }
        : { label: allIn ? 'Wrap the shoot' : 'Checking in…', disabled: !allIn, onClick: wrap })
        : st.stage === 'wrapped' ? { label: 'Waiting for the images', disabled: true, onClick: () => {} }
          : { label: `Open ${b.brand}’s review`, icon: ExternalLink, onClick: () => nav('/b/review') }

  return (
    <Screen backTo="/c" title={`${b.brand} · ${b.idea}`} subtitle={`${b.date} · ${b.city} · funded by ${b.brand}`} footer={{ primary: footer }}>
      <div className="grid gap-4 @2xl:grid-cols-[0.9fr_1.1fr] @2xl:items-start">
        <div className="space-y-3 @2xl:sticky @2xl:top-0">
          <div className="flex flex-col items-center">
            <Sunburst size={220} value={money.crew ? held / money.crew : 0} label={`${inr(held)} held in escrow`}>
              <div><p className="font-display text-[24px] font-bold leading-none">{inr(held)}</p><p className="mt-1 text-[13px] text-ink-mute">Held in escrow</p></div>
            </Sunburst>
          </div>
          <div className="rounded-[28px] bg-surface p-4">
            <div className="flex items-center justify-between">
              <p className="font-display text-[18px] font-bold">Escrow</p>
              <Badge tone="green" icon={ShieldCheck}>Funded by {b.brand}</Badge>
            </div>
            <div className="mt-2">
              <LegendRow color="#7FC897" label="Paid out" right={inr(paidOut)} />
              <LegendRow color="#F5F5F4" label="Held for the crew" right={inr(held)} />
              <LegendRow color="#A88A6E" label="You fronted" right={inr(0)} />
            </div>
            {st.change === 'approved' && <p className="mt-2 text-[12px] text-sage">Escrow topped up by {b.brand} for the extra look.</p>}
          </div>
          <Button variant="outline" size="lg" className="w-full" onClick={() => nav('/c/chat')}>
            <MessageCircle className="h-4 w-4" aria-hidden /> Crew chat · {s.messages.length} messages
          </Button>
        </div>

        <div className="space-y-3">
          {/* Stage 1 */}
          <StageCard n={1} title="Advance" state="done" note={`${b.brand} paid ${inr(money.brand)} into escrow. You paid nothing.`} />

          {/* Stage 2 */}
          <StageCard n={2} title="Shoot day" state={st.stage === 'ready' ? 'next' : st.stage === 'live' ? 'now' : 'done'}
            note={st.stage === 'ready' ? 'Start the day and the crew checks in from the studio.' : st.stage === 'live' ? 'The crew is checking in.' : 'Wrapped. Shoot-day suppliers were paid automatically.'}>
            {st.stage !== 'ready' && (
              <div className="mt-3 divide-y divide-line">
                {team.map(({ role, creative: c, line: l }) => (
                  <div key={role} className="flex items-center gap-3 py-2">
                    <Avatar name={c.name} size={32} />
                    <div className="min-w-0 flex-1">
                      <p className="text-[13px] font-semibold">{c.name}</p>
                      <p className="text-[12px] text-ink-mute">{st.checkins[role] ? `Checked in ${st.checkins[role]}` : 'Not checked in yet'}</p>
                    </div>
                    {s.status[role] === 'paid' ? <Badge tone="green" icon={CircleCheck}>Paid {inr(l.net)}</Badge>
                      : st.checkins[role] ? <Badge tone="blue" icon={MapPin}>On set</Badge> : <Badge tone="grey" icon={Clock}>Due 08:00</Badge>}
                  </div>
                ))}
              </div>
            )}
            {st.change === 'pending' && (
              <div className="mt-3 rounded-[20px] border border-tan/40 bg-tan/10 p-3.5" role="alert">
                <p className="text-[14px] font-semibold">{b.brand} asked for an extra look</p>
                <p className="mt-0.5 text-[13px] text-ink-mute">Night-cream close-ups, about 90 minutes more. 5 extra images.</p>
                <div className="mt-2 space-y-1 text-[13px]">
                  {team.filter((m) => EXTRA_LOOK[m.role]).map((m) => (
                    <div key={m.role} className="flex justify-between"><span>{firstName(m.creative.name)} · overtime</span><span>+{inr(EXTRA_LOOK[m.role]!)}</span></div>
                  ))}
                  <div className="flex justify-between border-t border-line pt-1 font-semibold"><span>{b.brand} tops up escrow (plus GST)</span><span>+{inr(extraTotal)}</span></div>
                </div>
                <div className="mt-3 flex gap-2">
                  <Button size="sm" onClick={approveChange}><Plus className="h-4 w-4" aria-hidden />Approve change</Button>
                  <Button size="sm" variant="soft" onClick={() => setShoot({ change: 'declined' })}><X className="h-4 w-4" aria-hidden />Decline</Button>
                </div>
              </div>
            )}
            {st.change === 'approved' && <p className="mt-2 flex items-center gap-2 text-[13px] text-sage"><CircleCheck className="h-4 w-4" aria-hidden />Extra look approved. Overtime is in escrow and in everyone’s contract.</p>}
          </StageCard>

          {/* Stage 3 */}
          <StageCard n={3} title="Delivery" state={st.stage === 'delivered' ? 'now' : st.stage === 'approved' ? 'done' : 'next'}
            note={st.stage === 'wrapped' ? `${firstName(team.find((m) => m.role === 'photo')?.creative.name ?? 'The photographer')} is uploading the images…`
              : st.stage === 'delivered' ? `${b.images} images delivered and sent to ${b.brand}.`
                : st.stage === 'approved' ? (st.approvedBy === 'auto' ? `Auto-approved after ${AUTO_DAYS} days. The photographer was paid.` : `Approved by ${b.brand}. The photographer was paid.`)
                  : `${b.brand} approves, or it happens automatically ${AUTO_DAYS} days after delivery.`}>
            {st.stage === 'delivered' && (
              <div className="mt-3 rounded-[20px] bg-raised p-3.5">
                <div className="grid grid-cols-5 gap-1.5" aria-hidden>
                  {Array.from({ length: 10 }, (_, i) => <span key={i} className={cn('aspect-square rounded-lg', ['bg-lav', 'bg-peach', 'bg-mint', 'bg-sky', 'bg-butter'][i % 5])} />)}
                </div>
                <p className="mt-3 flex items-center gap-2 text-[13px] text-ink-mute"><Timer className="h-4 w-4" aria-hidden />Auto-approves on {addDays(b.date, 7 + AUTO_DAYS)} if {b.brand} doesn’t respond.</p>
                <div className="mt-2 flex flex-wrap gap-2">
                  <Button size="sm" onClick={() => nav('/b/review')}><ExternalLink className="h-4 w-4" aria-hidden />Open {b.brand}’s review</Button>
                  <Button size="sm" variant="soft" onClick={autoApprove}><FastForward className="h-4 w-4" aria-hidden />Skip {AUTO_DAYS} days (demo)</Button>
                </div>
              </div>
            )}
          </StageCard>

          {/* Stage 4 */}
          <StageCard n={4} title="Payout" state={allPaid ? 'done' : 'next'} note={allPaid ? 'Everyone is paid. You sent no reminders.' : 'Each supplier is paid automatically at their stage.'} />
        </div>
      </div>
    </Screen>
  )
}

function StageCard({ n, title, state, note, children }: { n: number; title: string; state: 'done' | 'now' | 'next'; note: string; children?: React.ReactNode }) {
  return (
    <div className={cn('rounded-[24px] p-4', state === 'now' ? 'border border-ink/20 bg-surface' : 'bg-surface')}>
      <div className="flex items-center gap-3">
        <span className={cn('grid h-8 w-8 shrink-0 place-items-center rounded-full text-[13px] font-bold', state === 'done' ? 'bg-sage text-onink' : state === 'now' ? 'bg-ink text-onink' : 'bg-raised text-ink-mute')}>
          {state === 'done' ? <CircleCheck className="h-4 w-4" aria-hidden /> : n}
        </span>
        <p className="flex-1 font-display text-[17px] font-bold">{title}</p>
        <Badge tone={state === 'done' ? 'green' : state === 'now' ? 'blue' : 'grey'}>{state === 'done' ? 'Done' : state === 'now' ? 'Now' : 'Next'}</Badge>
      </div>
      <p className="mt-1.5 pl-11 text-[13px] text-ink-mute">{note}</p>
      {children && <div className="pl-0 @2xl:pl-11">{children}</div>}
    </div>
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
    later(() => update((x) => ({ messages: [...x.messages, { id: 'r' + Date.now(), from: 'Sameer Rao', text: 'Noted, will share with everyone.' }] })), 1200)
  }
  return (
    <Screen
      backTo="/c/project" label="Crew chat" title="Crew chat" subtitle={`${s.brief.brand} · ${s.brief.idea}`}
      footer={{
        extra: (
          <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); send() }}>
            <div className="flex-1"><Input placeholder="Message the crew" value={text} onChange={(e) => setText(e.target.value)} aria-label="Message" /></div>
            <Button type="submit" size="icon" className="h-12 w-12" disabled={!text.trim()} aria-label="Send message"><Send className="h-5 w-5" aria-hidden /></Button>
          </form>
        ),
      }}
    >
      <div className="mx-auto max-w-[720px] space-y-3" aria-live="polite">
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

/* 12. Delivery preview (Riya's view of the photographer's upload) */
export function ReviewWork() {
  const nav = useNavigate()
  const { s, team } = useDemo()
  const p = team.find((m) => m.role === 'photo')
  return (
    <Screen backTo="/c/project" label="Delivery" title={`${s.brief.images} images delivered`} subtitle={p ? `From ${p.creative.name}` : ''}
      footer={{ secondary: { label: 'Back to the shoot', onClick: () => nav('/c/project') }, primary: { label: `Open ${s.brief.brand}’s review`, icon: ExternalLink, onClick: () => nav('/b/review') } }}>
      <div className="grid grid-cols-3 gap-2 @2xl:grid-cols-6">
        {Array.from({ length: +s.brief.images || 20 }, (_, i) => (
          <div key={i} className={cn('grid aspect-[4/5] place-items-center rounded-[16px] text-[11px] text-ink-mute', ['bg-lav', 'bg-peach', 'bg-mint', 'bg-sky', 'bg-butter'][i % 5])}>IMG_{String(i + 1).padStart(2, '0')}</div>
        ))}
      </div>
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
      backTo="/c/project" title="Rate your crew" subtitle="Ratings build each supplier’s profile."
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
      <div className="mt-4 @2xl:max-w-[560px]">
        <Label htmlFor="review">Review (optional)</Label>
        <Input id="review" placeholder="What stood out?" value={review} onChange={(e) => setReview(e.target.value)} />
      </div>
    </Screen>
  )
}

/* 14. Done */
export function Done() {
  const nav = useNavigate()
  const { s, team, money, resetShoot, update } = useDemo()
  const rated = team.map((m) => s.stars[m.role] ?? 0)
  const avg = rated.length ? rated.reduce((a, b) => a + b, 0) / rated.length : 0
  const rebook = () => {
    const crew = Object.fromEntries(team.map((m) => [m.role, m.creative.id]))
    resetShoot()
    update((x) => ({ picks: { ...x.picks, ...crew }, rebooked: true }))
    nav('/c/team')
  }
  return (
    <Screen title="Shoot complete" subtitle={`${s.brief.brand} · ${s.brief.idea}`}
      footer={{ secondary: { label: 'Back to your shoots', onClick: () => nav('/c') }, primary: { label: 'Rebook this crew', icon: Repeat, onClick: rebook } }}>
      <div className="grid gap-4 @2xl:grid-cols-2 @2xl:items-start">
        <div className="flex flex-col items-center rounded-xl3 border border-line bg-surface p-6 text-center">
          <span className="grid h-20 w-20 place-items-center rounded-full bg-ink text-onink"><PartyPopper className="h-9 w-9" aria-hidden /></span>
          <p className="mt-4 font-display text-[26px] font-extrabold">{inr(money.crew)} paid to {team.length} suppliers</p>
          <p className="mt-1 text-[14px] text-ink-mute">You fronted ₹0, sent no payment reminders, and had no disputes. Average rating {avg.toFixed(1)} of 5.</p>
          <p className="mt-4 rounded-full bg-raised px-4 py-2 text-[13px] italic">“I ran a shoot without fronting cash, chasing anyone or arguing about anything.”</p>
        </div>
        <Card className="py-1">
          {team.map(({ role, creative: c, line: l }) => (
            <div key={role} className="flex items-center gap-3 border-b border-line py-3 last:border-0">
              <Avatar name={c.name} size={36} />
              <div className="min-w-0 flex-1">
                <p className="text-[14px] font-semibold">{c.name}</p>
                <p className="flex items-center gap-1 text-[12px] text-ink-mute"><Star className="h-3 w-3 fill-amber-400 text-amber-400" aria-hidden />{s.stars[role] ?? 0} of 5 · {ROLES[role].short}</p>
              </div>
              <Badge tone="green" icon={CircleCheck}>{inr(l.net)}</Badge>
            </div>
          ))}
          <p className="py-3 text-[12px] text-ink-mute">Next month? “Rebook this crew” sends the same people a new contract in one tap. Last booked: {PAST_SHOOT.idea}.</p>
        </Card>
      </div>
    </Screen>
  )
}


import * as React from 'react'
import { useNavigate } from 'react-router-dom'
import {
  ShieldCheck, Search, Star, Link2, Clock, CircleCheck, XCircle, MapPin, CalendarDays, Users, Loader2, BadgeIndianRupee,
  Send, Upload, BadgeCheck, Zap, Wallet, Plus, Image, Eye,
} from 'lucide-react'
import { Screen } from '@/components/Screen'
import { Card, Badge, Button, Input, Label, Select, Checkbox, Row, SectionTitle, AvatarStack, Stars, StatTile } from '@/components/ui'
import { useDemo, useTimers, type CrewOffer } from '@/state/DemoContext'
import { ROLES, ROLE_IDS, PEOPLE, type RoleId } from '@/data/mock'
import { line, EXTRA_LOOK } from '@/lib/money'
import { inr, firstName, cn } from '@/lib/utils'

const K = { label: 'Crew · for suppliers', avatar: 'SR' }
const BASE = 48000
const INSTANT = 0.02
const useShare = () => {
  const { s } = useDemo()
  const extra = s.crew.extra ? EXTRA_LOOK.photo ?? 0 : 0
  return { ...line('photo', BASE + extra), extra }
}
const A = PEOPLE.buyer

/* 1. Join */
export function Join() {
  const nav = useNavigate()
  const { s, setCrew } = useDemo()
  const c = s.crew
  const perks = [
    { I: ShieldCheck, t: 'Your share is secured', d: 'Every job is funded into escrow before the shoot day.', bg: 'bg-sage/15 text-sage' },
    { I: Search, t: 'Good agencies find you', d: 'See each agency’s payment score before you say yes.', bg: 'bg-rose/15 text-rose' },
    { I: Star, t: 'Reviews that travel', d: 'Ratings from each job build your profile.', bg: 'bg-tan/20 text-[#E2C29E]' },
  ]
  return (
    <Screen {...K} title="Get booked by agencies" subtitle="Set up your profile in a minute."
      footer={{ primary: { label: 'Create my profile', disabled: !c.name.trim() || !c.rate.trim(), onClick: () => nav('/k/inbox') } }}>
      <div className="grid gap-4 @2xl:grid-cols-2 @2xl:items-start">
        <div className="space-y-2.5">
          {perks.map(({ I, t, d, bg }) => (
            <div key={t} className="flex gap-3.5 rounded-[22px] bg-surface p-3.5">
              <span className={cn('grid h-11 w-11 shrink-0 place-items-center rounded-2xl', bg)}><I className="h-5 w-5" aria-hidden /></span>
              <div><p className="font-semibold">{t}</p><p className="text-[13px] text-ink-mute">{d}</p></div>
            </div>
          ))}
        </div>
        <div className="space-y-4">
          <div><Label htmlFor="kname">Full name</Label><Input id="kname" value={c.name} onChange={(e) => setCrew({ name: e.target.value })} invalid={!c.name.trim()} /></div>
          <div>
            <Label htmlFor="kskill">What do you do?</Label>
            <Select id="kskill" value={c.skill} onChange={(e) => setCrew({ skill: e.target.value as RoleId })}>
              {ROLE_IDS.map((r) => <option key={r} value={r}>{ROLES[r].label}</option>)}
            </Select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label htmlFor="krate">Day rate</Label>
              <div className="relative">
                <span className="pointer-events-none absolute left-4 top-1/2 z-10 -translate-y-1/2 font-semibold text-ink-mute">₹</span>
                <Input id="krate" inputMode="numeric" className="pl-9" value={c.rate} onChange={(e) => setCrew({ rate: e.target.value.replace(/\D/g, '') })} invalid={!c.rate.trim()} />
              </div>
            </div>
            <div><Label htmlFor="kcity">City</Label><Input id="kcity" icon={MapPin} value={c.city} onChange={(e) => setCrew({ city: e.target.value })} /></div>
          </div>
          <Checkbox id="kkit" checked={c.kit} onChange={(v) => setCrew({ kit: v })} label="I’m GST registered" />
        </div>
      </div>
    </Screen>
  )
}

/* 2. Inbox */
const OFFER_BADGE: Record<CrewOffer, { label: string; tone: 'blue' | 'green' | 'red' | 'lime'; icon: React.ElementType }> = {
  new: { label: 'New request', tone: 'lime', icon: Clock },
  accepted: { label: 'Booked', tone: 'blue', icon: CalendarDays },
  declined: { label: 'Declined', tone: 'red', icon: XCircle },
  done: { label: 'Paid', tone: 'green', icon: CircleCheck },
}
export function Inbox() {
  const nav = useNavigate()
  const { s } = useDemo()
  const o = s.crew.offer
  const paid = o === 'done'
  const b = OFFER_BADGE[o]
  const action = o === 'new' ? { l: 'View request', to: '/k/offer' } : o === 'accepted' ? { l: 'Open', to: s.crew.checkedIn ? '/k/shoot' : '/k/booked' } : o === 'done' ? { l: 'Open', to: '/k/paid' } : null
  return (
    <Screen {...K} backTo="/k" title={`Hi ${firstName(s.crew.name || 'there')}`} subtitle="Booking requests from agencies.">
      <div className="grid grid-cols-2 gap-2.5 @2xl:grid-cols-4">
        <StatTile value={paid ? 73 : 72} label="Jobs" note={paid ? '★ 4.9 ↑' : '★ 4.9'} />
        <StatTile value={paid ? '6.7L' : '6.1L'} label="Paid ₹" note="this year" tone="tan" />
        <StatTile value="0" label="Chasing" note="payments" tone="rose" className="hidden @2xl:flex" />
        <StatTile value="99%" label="Pay score" note="you" className="hidden @2xl:flex" />
      </div>
      <SectionTitle>Requests</SectionTitle>
      <div className="grid gap-3 @2xl:grid-cols-2">
        <div className="rounded-xl3 border border-line bg-surface p-5">
          <div className="flex items-start justify-between gap-2">
            <div>
              <p className="font-display text-[18px] font-bold">{s.brief.brand} · {s.brief.idea}</p>
              <p className="mt-0.5 text-[13px] text-ink-mute">From {A.agency} ({A.name}) · 17 Dec · Mumbai</p>
            </div>
            <Badge tone={b.tone} icon={b.icon}>{b.label}</Badge>
          </div>
          <div className="mt-3 flex flex-wrap gap-1.5">
            <Badge tone="green" icon={BadgeCheck}>Agency pay score {A.payScore}%</Badge>
            <Badge tone="grey">Pays {A.payDays} days after approval</Badge>
          </div>
          <div className="mt-4 flex items-end justify-between">
            <div>
              <p className="text-[12px] text-ink-mute">Photographer · 4 looks, 20 images</p>
              <p className="font-display text-[24px] font-extrabold">{inr(BASE)}</p>
            </div>
            {action && <Button variant="lime" size="sm" onClick={() => nav(action.to)}>{action.l}</Button>}
          </div>
        </div>
        <Card className="flex items-center gap-3.5">
          <span className="grid h-12 w-12 place-items-center rounded-2xl bg-peach"><Image className="h-5 w-5" aria-hidden /></span>
          <div className="flex-1"><p className="font-semibold">Lumen Skin · Diwali gifting lookbook</p><p className="text-[13px] text-ink-mute">Oct 2026 · {inr(42000)} · paid in 2 days</p></div>
          <Badge tone="green" icon={CircleCheck}>Paid</Badge>
        </Card>
      </div>
    </Screen>
  )
}

/* 3. Offer / contract */
export function Offer() {
  const nav = useNavigate()
  const { s, setCrew } = useDemo()
  const l = line('photo', BASE)
  return (
    <Screen {...K} backTo="/k/inbox" title="Booking request" subtitle="Know your scope, your pay and what happens if it’s cancelled."
      footer={{
        secondary: { label: 'Decline', danger: true, onClick: () => { setCrew({ offer: 'declined' }); nav('/k/inbox') } },
        primary: { label: 'Accept and sign', disabled: !s.crew.agreed, onClick: () => { setCrew({ offer: 'accepted' }); nav('/k/booked') } },
      }}>
      <div className="grid gap-4 @2xl:grid-cols-2 @2xl:items-start">
        <Card className="divide-y divide-line py-1">
          <Row k="Agency" v={<span className="inline-flex items-center gap-1">{A.agency} <BadgeCheck className="h-3.5 w-3.5 text-sage" aria-hidden /> pay score {A.payScore}%</span>} />
          <Row k="Brand" v={s.brief.brand} />
          <Row k="Shoot" v={s.brief.idea} />
          <Row k="Date and place" v="17 Dec 2026 · Lightbox Studios, Andheri West" />
          <Row k="Your scope" v="4 looks, 20 retouched images within 7 days" />
          <Row k="Usage rights" v={`${s.brief.usage}, for ${s.brief.brand}`} />
        </Card>
        <div className="space-y-4">
          <Card className="divide-y divide-line py-1">
            <Row k="Fee" v={inr(l.fee)} strong />
            <Row k="GST (18%)" v={`+${inr(l.gst)}`} />
            <Row k="TDS (194J, 10%)" v={`−${inr(l.tds)}, filed for you`} />
            <Row k="You receive" v={inr(l.net)} strong />
            <Row k="Payment" v="Funded into escrow by the brand before the shoot" />
            <Row k="Paid when" v="The brand approves, or automatically 3 days after delivery" />
            <Row k="Cancellation" v="Free until 72 hours before. Inside 72 hours you get 50% of your fee." />
            <Row k="Extra time" v="Approved in the app and added to your share" />
          </Card>
          <Checkbox id="agree" checked={s.crew.agreed} onChange={(v) => setCrew({ agreed: v })} label="I agree to these terms" />
        </div>
      </div>
    </Screen>
  )
}

/* 4. Booked: share secured */
export function Booked() {
  const nav = useNavigate()
  const { s, setCrew } = useDemo()
  const later = useTimers()
  const sh = useShare()
  React.useEffect(() => { if (!s.crew.funded) later(() => setCrew({ funded: true }), 1800) }, []) // eslint-disable-line
  const f = s.crew.funded
  return (
    <Screen {...K} backTo="/k/inbox" title="You are booked" subtitle={`${s.brief.brand} · ${s.brief.idea} · via ${A.agency}`}
      footer={{ primary: { label: 'Go to shoot day', icon: MapPin, disabled: !f, onClick: () => nav('/k/shoot') } }}>
      <div className="grid gap-4 @2xl:grid-cols-2 @2xl:items-start">
        <div className={cn('rounded-xl3 border p-5 transition', f ? 'border-sage/30 bg-sage/10' : 'border-line bg-surface')}>
          <div className="flex items-center justify-between">
            <p className="text-[13px] font-semibold text-ink-mute">Your share</p>
            <span aria-live="polite">{f ? <Badge tone="lime" icon={ShieldCheck}>Secured</Badge> : <Badge tone="amber" icon={Clock}>Waiting for funding</Badge>}</span>
          </div>
          <p className="mt-2 font-display text-[40px] font-extrabold leading-none">{inr(sh.net)}</p>
          <p className="mt-3 text-[15px] font-semibold">{f ? 'Your share is secured.' : `${s.brief.brand} funds escrow once everyone signs.`}</p>
          <p className="mt-1 text-[13px] text-ink-mute">{f ? `${s.brief.brand} paid into escrow. It’s released to you when they approve your images, or automatically 3 days after delivery.` : 'You’ll see it here the moment the money lands.'}</p>
        </div>
        <div>
          <SectionTitle>Shoot day</SectionTitle>
          <Card className="space-y-3.5">
            {[
              { I: Clock, t: 'Call time 7:45', d: '17 Dec 2026' },
              { I: MapPin, t: 'Lightbox Studios, Andheri West', d: 'Back gate, parking for 3 cars' },
              { I: Users, t: 'Crew', d: 'Riya (producer), Priya, ShutterBox, Rahul & Tina' },
            ].map(({ I, t, d }) => (
              <div key={t} className="flex items-center gap-3">
                <span className="grid h-10 w-10 place-items-center rounded-full bg-raised"><I className="h-4 w-4" aria-hidden /></span>
                <div><p className="font-semibold">{t}</p><p className="text-[13px] text-ink-mute">{d}</p></div>
              </div>
            ))}
            <div className="border-t border-line pt-3"><AvatarStack names={['Riya Kapoor', 'Priya Menon', 'ShutterBox Rentals', 'Rahul Tina']} /></div>
          </Card>
        </div>
      </div>
    </Screen>
  )
}

/* 5. Shoot day: check in, extra time */
export function ShootDay() {
  const nav = useNavigate()
  const { s, setCrew } = useDemo()
  const later = useTimers()
  const sh = useShare()
  const c = s.crew
  const checkIn = () => setCrew({ checkedIn: true })
  React.useEffect(() => {
    if (!c.checkedIn || c.extra) return
    later(() => setCrew({ extra: true }), 1600)
  }, [c.checkedIn, c.extra]) // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <Screen {...K} backTo="/k/booked" title="Shoot day" subtitle="Lightbox Studios, Andheri West · 17 Dec"
      footer={{ primary: { label: 'Wrap and upload images', icon: Upload, disabled: !c.checkedIn, onClick: () => nav('/k/submit') } }}>
      <div className="grid gap-4 @2xl:grid-cols-2 @2xl:items-start">
        <div className="rounded-[28px] bg-surface p-5 text-center">
          {c.checkedIn ? (
            <>
              <span className="mx-auto grid h-20 w-20 place-items-center rounded-full bg-sage text-onink"><CircleCheck className="h-9 w-9" aria-hidden /></span>
              <p className="mt-3 font-display text-[22px] font-bold">Checked in 07:42</p>
              <p className="text-[13px] text-ink-mute">Riya can see you’re on set.</p>
            </>
          ) : (
            <>
              <button onClick={checkIn} className="mx-auto grid h-28 w-28 place-items-center rounded-full bg-ink text-onink transition active:scale-95" aria-label="Check in at the studio">
                <MapPin className="h-10 w-10" aria-hidden />
              </button>
              <p className="mt-3 font-display text-[22px] font-bold">Tap to check in</p>
              <p className="text-[13px] text-ink-mute">You’re 40 m from Lightbox Studios.</p>
            </>
          )}
        </div>
        <div className="space-y-3">
          {c.extra && (
            <div className="rise rounded-[24px] border border-sage/25 bg-sage/10 p-4" role="status">
              <p className="flex items-center gap-2 font-semibold"><Plus className="h-4 w-4 text-sage" aria-hidden />Extra time approved and paid</p>
              <p className="mt-1 text-[13px] text-ink-mute">{s.brief.brand} asked for a 5th look. Riya approved it in the app: +{inr(sh.extra)} overtime is added to your share and already in escrow. 5 more images to deliver.</p>
            </div>
          )}
          <div className="rounded-[24px] bg-surface p-4">
            <div className="flex items-center justify-between">
              <p className="text-[13px] font-semibold text-ink-mute">Your share</p>
              <Badge tone="lime" icon={ShieldCheck}>Secured</Badge>
            </div>
            <p className="mt-1 font-display text-[32px] font-extrabold">{inr(sh.net)}</p>
            <p className="text-[12px] text-ink-mute">Fee {inr(sh.fee)}{sh.extra ? ` (incl. ${inr(sh.extra)} overtime)` : ''} + GST {inr(sh.gst)} − TDS {inr(sh.tds)}</p>
          </div>
        </div>
      </div>
    </Screen>
  )
}

/* 6. Submit */
export function Submit() {
  const nav = useNavigate()
  const { s, setCrew } = useDemo()
  const later = useTimers()
  const send = () => setCrew({ waiting: true })
  React.useEffect(() => {
    if (!s.crew.waiting) return
    later(() => { setCrew({ waiting: false }); nav('/k/paid') }, 2200)
  }, [s.crew.waiting]) // eslint-disable-line react-hooks/exhaustive-deps
  const n = s.crew.extra ? 25 : 20
  return (
    <Screen {...K} backTo="/k/shoot" title="Deliver your images" subtitle={`${n} retouched images for ${s.brief.brand}.`}
      footer={{
        extra: s.crew.waiting ? (
          <div className="mb-3 flex items-center gap-3 rounded-2xl border border-sage/25 bg-sage/10 p-3.5 text-[14px] font-medium" role="status">
            <Loader2 className="h-5 w-5 animate-spin" aria-hidden /> Sent. {s.brief.brand} is reviewing…
          </div>
        ) : undefined,
        primary: { label: `Send to ${s.brief.brand}`, icon: Send, disabled: !s.crew.link.trim() || s.crew.waiting, onClick: send },
      }}>
      <div className="space-y-4 @2xl:max-w-[640px]">
        <div>
          <Label htmlFor="link">Link to your files</Label>
          <Input id="link" icon={Link2} placeholder="https://drive.google.com/…" value={s.crew.link} onChange={(e) => setCrew({ link: e.target.value })} />
        </div>
        <div>
          <Label htmlFor="note">Note for the brand</Label>
          <Input id="note" placeholder="Anything they should know?" value={s.crew.note} onChange={(e) => setCrew({ note: e.target.value })} />
        </div>
        <Card className="flex gap-3 bg-sky">
          <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0" aria-hidden />
          <p className="text-[13px]">Your money is already in escrow. If {s.brief.brand} doesn’t respond within 3 days, the images are approved automatically and you’re paid.</p>
        </Card>
      </div>
    </Screen>
  )
}

/* 7. Paid: choose payout speed */
export function Paid() {
  const nav = useNavigate()
  const { s, setCrew } = useDemo()
  const sh = useShare()
  const [choice, setChoice] = React.useState<'standard' | 'instant'>(s.crew.payout ?? 'standard')
  const fee = Math.round(sh.net * INSTANT)
  const done = s.crew.payout !== null
  const amount = s.crew.payout === 'instant' ? sh.net - fee : sh.net
  return (
    <Screen {...K} title={done ? 'Paid and rated' : 'Images approved'} subtitle={`${s.brief.brand} · ${s.brief.idea}`}
      footer={done
        ? { primary: { label: 'Back to requests', onClick: () => { setCrew({ offer: 'done' }); nav('/k/inbox') } } }
        : { primary: { label: choice === 'instant' ? `Get ${inr(sh.net - fee)} today` : `Get ${inr(sh.net)} in 2 days`, icon: Wallet, onClick: () => setCrew({ payout: choice }) } }}>
      {!done ? (
        <div className="space-y-3 @2xl:max-w-[720px]">
          <div className="flex gap-3 rounded-[24px] border border-sage/25 bg-sage/10 p-4">
            <CircleCheck className="mt-0.5 h-5 w-5 shrink-0 text-sage" aria-hidden />
            <p className="text-[14px]">{s.brief.brand} approved your images. Your share is released from escrow. Choose how fast you want it.</p>
          </div>
          <div className="grid gap-3 @2xl:grid-cols-2" role="radiogroup" aria-label="Payout speed">
            {([
              { id: 'standard', t: 'Standard', d: 'In your bank within 2 days', amt: sh.net, note: 'Free', I: Wallet },
              { id: 'instant', t: 'Same day', d: 'In your bank today', amt: sh.net - fee, note: `2% fee (${inr(fee)})`, I: Zap },
            ] as const).map((o) => (
              <button key={o.id} role="radio" aria-checked={choice === o.id} onClick={() => setChoice(o.id)}
                className={cn('rounded-[24px] border p-4 text-left transition', choice === o.id ? 'border-ink bg-surface' : 'border-line bg-surface/60')}>
                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-2 font-semibold"><o.I className="h-4 w-4" aria-hidden />{o.t}</span>
                  <span className={cn('grid h-5 w-5 place-items-center rounded-full border-2', choice === o.id ? 'border-ink bg-ink' : 'border-line')} aria-hidden>{choice === o.id && <span className="h-2 w-2 rounded-full bg-onink" />}</span>
                </div>
                <p className="mt-2 font-display text-[26px] font-bold">{inr(o.amt)}</p>
                <p className="text-[13px] text-ink-mute">{o.d} · {o.note}</p>
              </button>
            ))}
          </div>
        </div>
      ) : (
        <div className="grid gap-4 @2xl:grid-cols-2 @2xl:items-start">
          <div className="flex flex-col items-center rounded-xl3 border border-line bg-surface p-6 text-center">
            <span className="grid h-20 w-20 place-items-center rounded-full bg-ink text-onink"><BadgeIndianRupee className="h-9 w-9" aria-hidden /></span>
            <p className="mt-4 font-display text-[26px] font-extrabold">{inr(amount)} {s.crew.payout === 'instant' ? 'sent today' : 'on its way'}</p>
            <p className="mt-1 text-[14px] text-ink-mute">{s.crew.payout === 'instant' ? 'Same-day payout, 2% fee.' : 'Lands within 2 days.'} TDS of {inr(sh.tds)} was filed in your name.</p>
            <p className="mt-4 rounded-full bg-raised px-4 py-2 text-[13px] italic">“I just do the work. The money takes care of itself.”</p>
          </div>
          <div className="space-y-3">
            <Card>
              <div className="flex items-center justify-between">
                <p className="font-display text-[16px] font-bold">{A.agency} rated you</p>
                <Stars value={5} size={18} />
              </div>
              <p className="mt-2 text-[14px] text-ink-mute">“Sameer handled a surprise extra look without missing a beat. Lumen approved every image.”</p>
            </Card>
            <Card className="flex items-center gap-3">
              <Eye className="h-5 w-5 text-sage" aria-hidden />
              <p className="text-[13px]">Your rating is now <b>4.9 from 73 jobs</b>. 3 agencies with pay scores above 95% viewed your profile this week.</p>
            </Card>
          </div>
        </div>
      )}
    </Screen>
  )
}

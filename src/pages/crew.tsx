import * as React from 'react'
import { useNavigate } from 'react-router-dom'
import {
  ShieldCheck, Search, Star, Wallet, Link2, Clock, CircleCheck, XCircle, MapPin, CalendarDays, Users, Loader2, BadgeIndianRupee, Coffee, Send, Upload,
} from 'lucide-react'
import { Screen } from '@/components/Screen'
import { Card, Badge, Button, Input, Label, Select, Checkbox, Row, SectionTitle, AvatarStack, Stars, StatTile } from '@/components/ui'
import { useDemo, useTimers, type CrewOffer } from '@/state/DemoContext'
import { ROLES, ROLE_IDS, type RoleId } from '@/data/mock'
import { inr, firstName, cn } from '@/lib/utils'

const K = { label: 'Crew · for creatives', avatar: 'KD' }
const FEE = 22000

/* 1. Join */
export function Join() {
  const nav = useNavigate()
  const { s, setCrew } = useDemo()
  const c = s.crew
  const perks = [
    { I: ShieldCheck, t: 'Paid before you shoot', d: 'Every job is funded into escrow before the shoot day.', bg: 'bg-sage/15 text-sage' },
    { I: Search, t: 'Creators find you', d: 'Show up when creators near you plan a shoot.', bg: 'bg-rose/15 text-rose' },
    { I: Star, t: 'Reviews that travel', d: 'Ratings from each job build your profile.', bg: 'bg-tan/20 text-[#E2C29E]' },
  ]
  return (
    <Screen {...K} title="Get booked by creators" subtitle="Set up your profile in a minute."
      footer={{ primary: { label: 'Create my profile', disabled: !c.name.trim() || !c.rate.trim(), onClick: () => nav('/k/inbox') } }}>
      <div className="space-y-2.5">
        {perks.map(({ I, t, d, bg }) => (
          <div key={t} className="flex gap-3.5 rounded-[22px] bg-surface p-3.5 shadow-card">
            <span className={cn('grid h-11 w-11 shrink-0 place-items-center rounded-2xl', bg)}><I className="h-5 w-5" aria-hidden /></span>
            <div><p className="font-semibold">{t}</p><p className="text-[13px] text-ink-mute">{d}</p></div>
          </div>
        ))}
      </div>
      <div className="mt-6 space-y-4">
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
        <Checkbox id="kkit" checked={c.kit} onChange={(v) => setCrew({ kit: v })} label="I have my own camera kit and lights" />
      </div>
    </Screen>
  )
}

/* 2. Inbox */
const OFFER_BADGE: Record<CrewOffer, { label: string; tone: 'blue' | 'green' | 'red' | 'lime'; icon: React.ElementType }> = {
  new: { label: 'New', tone: 'lime', icon: Clock },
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
  const action = o === 'new' ? { l: 'View offer', to: '/k/offer' } : o === 'accepted' ? { l: 'Open', to: '/k/booked' } : o === 'done' ? { l: 'Open', to: '/k/paid' } : null
  return (
    <Screen {...K} backTo="/k" title={`Hi ${firstName(s.crew.name || 'there')}`} subtitle="Here’s what creators have sent you.">
      <div className="grid grid-cols-2 gap-2.5">
        <StatTile value={paid ? 62 : 61} label="Shoots" note="★ 4.9" />
        <StatTile value={paid ? '4.6L' : '4.4L'} label="Paid ₹" note={paid ? '+5%' : 'this year'} tone="tan" />
      </div>

      <SectionTitle>Offers</SectionTitle>
      <div className="rounded-xl3 border border-line bg-surface p-5 text-white">
        <div className="flex items-start justify-between gap-2">
          <div>
            <p className="font-display text-[18px] font-bold">Song and music video</p>
            <p className="mt-0.5 text-[13px] text-white/60">From Aditi K. · 17 Dec · Mumbai</p>
          </div>
          <Badge tone={b.tone} icon={b.icon}>{b.label}</Badge>
        </div>
        <div className="mt-4 flex items-end justify-between">
          <div>
            <p className="text-[12px] text-white/60">Camera operator</p>
            <p className="font-display text-[24px] font-extrabold">{inr(FEE)}</p>
          </div>
          {action && <Button variant="lime" size="sm" onClick={() => nav(action.to)}>{action.l}</Button>}
        </div>
      </div>
      <Card className="mt-3 flex items-center gap-3.5">
        <span className="grid h-12 w-12 place-items-center rounded-2xl bg-peach"><Coffee className="h-5 w-5" aria-hidden /></span>
        <div className="flex-1"><p className="font-semibold">Café opening reel</p><p className="text-[13px] text-ink-mute">Nov 2026 · {inr(18000)}</p></div>
        <Badge tone="green" icon={CircleCheck}>Paid</Badge>
      </Card>
    </Screen>
  )
}

/* 3. Offer */
export function Offer() {
  const nav = useNavigate()
  const { s, setCrew } = useDemo()
  return (
    <Screen {...K} backTo="/k/inbox" title="Your offer" subtitle="Read the terms, then sign."
      footer={{
        secondary: { label: 'Decline', danger: true, onClick: () => { setCrew({ offer: 'declined' }); nav('/k/inbox') } },
        primary: { label: 'Accept and sign', disabled: !s.crew.agreed, onClick: () => { setCrew({ offer: 'accepted', funded: false }); nav('/k/booked') } },
      }}>
      <Card className="divide-y divide-line py-1">
        <Row k="Creator" v={<span className="inline-flex items-center gap-1">Aditi K. · <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" aria-hidden />4.7 from 12 crews</span>} />
        <Row k="Shoot" v="Song and music video" />
        <Row k="Date and place" v="17 Dec 2026 · Bandra, Mumbai" />
        <Row k="Your role" v="Camera operator" />
        <Row k="Deliverable" v="Raw footage in 4K, same day" />
        <Row k="Fee" v={inr(FEE)} strong />
        <Row k="Payment" v="Held in escrow before the shoot" />
        <Row k="Release" v="When the creator approves your work" />
        <Row k="If there is a dispute" v="Fee stays held and these terms decide" />
      </Card>
      <Checkbox id="agree" className="mt-3" checked={s.crew.agreed} onChange={(v) => setCrew({ agreed: v })} label="I agree to these terms" />
    </Screen>
  )
}

/* 4. Booked */
export function Booked() {
  const nav = useNavigate()
  const { s, setCrew } = useDemo()
  const later = useTimers()
  React.useEffect(() => { if (!s.crew.funded) later(() => setCrew({ funded: true }), 1800) }, []) // eslint-disable-line
  const f = s.crew.funded
  return (
    <Screen {...K} backTo="/k/inbox" title="You are booked" subtitle="Song and music video for Aditi K."
      footer={{ primary: { label: 'Submit my work', icon: Upload, disabled: !f, onClick: () => nav('/k/submit') } }}>
      <div className="rounded-xl3 border border-line bg-surface p-5 text-white">
        <div className="flex items-center justify-between">
          <p className="text-[13px] font-semibold text-white/60">Your fee</p>
          <span aria-live="polite">{f ? <Badge tone="lime" icon={ShieldCheck}>Funded</Badge> : <Badge tone="amber" icon={Clock}>Waiting for funding</Badge>}</span>
        </div>
        <p className="mt-2 font-display text-[40px] font-extrabold leading-none">{inr(FEE)}</p>
        <p className="mt-3 text-[14px] text-white/70">{f ? 'Held for you in escrow. Paid when Aditi approves your footage.' : 'Aditi pays once every crew member has signed.'}</p>
      </div>
      <SectionTitle>Shoot day</SectionTitle>
      <Card className="space-y-3.5">
        {[
          { I: Clock, t: 'Call time 7:00', d: '17 Dec 2026' },
          { I: MapPin, t: 'Rooftop, Bandra West', d: 'Lift access from Gate 2' },
          { I: Users, t: 'Team', d: 'Aditi, Imran, Tara, Meera' },
        ].map(({ I, t, d }) => (
          <div key={t} className="flex items-center gap-3">
            <span className="grid h-10 w-10 place-items-center rounded-full bg-raised"><I className="h-4 w-4" aria-hidden /></span>
            <div><p className="font-semibold">{t}</p><p className="text-[13px] text-ink-mute">{d}</p></div>
          </div>
        ))}
        <div className="border-t border-line pt-3"><AvatarStack names={['Aditi K', 'Imran Khan', 'Tara Varma', 'Meera Joshi']} /></div>
      </Card>
    </Screen>
  )
}

/* 5. Submit */
export function Submit() {
  const nav = useNavigate()
  const { s, setCrew } = useDemo()
  const later = useTimers()
  const send = () => { setCrew({ waiting: true }); later(() => { setCrew({ waiting: false }); nav('/k/paid') }, 2000) }
  return (
    <Screen {...K} backTo="/k/booked" title="Submit your work" subtitle="Share a link to your footage."
      footer={{
        extra: s.crew.waiting ? (
          <div className="mb-3 flex items-center gap-3 rounded-2xl border border-sage/25 bg-sage/10 p-3.5 text-[14px] font-medium" role="status">
            <Loader2 className="h-5 w-5 animate-spin" aria-hidden /> Sent. Waiting for Aditi to approve.
          </div>
        ) : undefined,
        primary: { label: 'Send to Aditi', icon: Send, disabled: !s.crew.link.trim() || s.crew.waiting, onClick: send },
      }}>
      <div className="space-y-4">
        <div>
          <Label htmlFor="link">Link to your files</Label>
          <Input id="link" icon={Link2} placeholder="https://drive.google.com/…" value={s.crew.link} onChange={(e) => setCrew({ link: e.target.value })} />
        </div>
        <div>
          <Label htmlFor="note">Note for Aditi</Label>
          <Input id="note" placeholder="Anything she should know?" value={s.crew.note} onChange={(e) => setCrew({ note: e.target.value })} />
        </div>
        <Card className="flex gap-3 bg-sky/60">
          <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0" aria-hidden />
          <p className="text-[13px]">Your {inr(FEE)} is already in escrow. It is released when Aditi approves.</p>
        </Card>
      </div>
    </Screen>
  )
}

/* 6. Paid */
export function Paid() {
  const nav = useNavigate()
  const { setCrew } = useDemo()
  return (
    <Screen {...K} title="Paid and rated" subtitle="Song and music video"
      footer={{ primary: { label: 'Back to offers', onClick: () => { setCrew({ offer: 'done' }); nav('/k/inbox') } } }}>
      <div className="flex flex-col items-center rounded-xl3 border border-line bg-surface p-6 text-center">
        <span className="grid h-20 w-20 place-items-center rounded-full bg-ink text-onink"><BadgeIndianRupee className="h-9 w-9" aria-hidden /></span>
        <p className="mt-4 font-display text-[26px] font-extrabold">{inr(FEE)} sent to your account</p>
        <p className="mt-1 text-[14px] text-ink/70">Released from escrow when Aditi approved your footage.</p>
      </div>
      <Card className="mt-4">
        <div className="flex items-center justify-between">
          <p className="font-display text-[16px] font-bold">Aditi rated you</p>
          <Stars value={5} size={18} />
        </div>
        <p className="mt-2 text-[14px] text-ink-mute">“Kabir made the rooftop look like a film set. Footage was in my inbox before sunset.”</p>
      </Card>
      <p className="mt-4 text-[13px] text-ink-mute">This review is now on your profile and helps you show up in more searches.</p>
    </Screen>
  )
}

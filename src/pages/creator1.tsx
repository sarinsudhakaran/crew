import * as React from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import {
  Users, Sparkles, ShieldCheck, Clapperboard, Search, Camera, Image, Play,
  Star, Clock, RefreshCw, UserRound, X, Plus, Check, SearchX, Package, CircleCheck, ListChecks, Repeat, BadgeCheck,
} from 'lucide-react'
import { Screen, EmptyState } from '@/components/Screen'
import { Card, Badge, Button, Input, Checkbox, Avatar, AvatarStack, SectionTitle, StatTile, Tag } from '@/components/ui'
import { Sunburst } from '@/components/Sunburst'
import { useDemo } from '@/state/DemoContext'
import { ROLES, ROLE_IDS, CREATIVES, PAST_SHOOT, ranked, byId, type RoleId } from '@/data/mock'
import { inr, shortDate, cn } from '@/lib/utils'

const PayScore = ({ v }: { v: number }) => <Badge tone="green" icon={BadgeCheck}>Pay score {v}%</Badge>

/* 1. Your shoots */
export function Shoots() {
  const nav = useNavigate()
  const { s, team, allPaid, allSigned, resetShoot, update } = useDemo()
  const status = s.finished || allPaid ? 'Paid' : s.funded ? 'Brand funded' : s.shootLive ? 'Signing' : 'Planning'
  const tone = status === 'Paid' ? 'green' : status === 'Brand funded' ? 'blue' : 'amber'
  const pastCrew = ROLE_IDS.map((r) => byId(PAST_SHOOT.crew[r])!.name)
  const rebook = () => {
    resetShoot()
    update((x) => ({ picks: { ...x.picks, ...PAST_SHOOT.crew }, rebooked: true }))
    nav('/c/team')
  }
  return (
    <Screen
      title="Your shoots"
      subtitle="Frame & Co. · run shoots without fronting cash."
      footer={{ primary: { label: 'Enter a new brief', icon: Plus, onClick: () => { resetShoot(); nav('/c/brief') } } }}
    >
      <div className="grid grid-cols-2 gap-2.5 @2xl:grid-cols-4">
        <StatTile value={s.shootLive ? 13 : 12} label="Shoots" note="₹0 fronted" />
        <StatTile value={0} label="Reminders sent" note="this year" tone="tan" />
        <StatTile value="98%" label="Your pay score" note="crew see this" className="hidden @2xl:flex" />
        <StatTile value="2d" label="Avg payout" note="after approval" tone="rose" className="hidden @2xl:flex" />
      </div>

      <div className="grid gap-x-5 @2xl:grid-cols-2">
        <div>
          <SectionTitle>Live</SectionTitle>
          {s.shootLive ? (
            <div className="rounded-xl3 border border-line bg-surface p-5">
              <div className="flex items-start justify-between gap-3">
                <span className="grid h-11 w-11 place-items-center rounded-2xl bg-lime text-onink"><Clapperboard className="h-5 w-5" aria-hidden /></span>
                <Badge tone={tone as 'green'}>{status}</Badge>
              </div>
              <h3 className="mt-4 text-[19px] font-bold leading-snug">{s.brief.brand} · {s.brief.idea}</h3>
              <p className="mt-1 text-[13px] text-ink-mute">{s.brief.date} · {s.brief.city} · {team.length} suppliers</p>
              <div className="mt-4 flex items-center justify-between">
                <AvatarStack names={team.map((m) => m.creative.name)} />
                <Button variant="lime" size="sm" onClick={() => nav(s.funded ? '/c/project' : allSigned ? '/c/pay' : '/c/offers')}>Open shoot</Button>
              </div>
            </div>
          ) : (
            <EmptyState icon={Clapperboard} title="No shoot in progress" text="Enter a brand’s brief and we’ll match a crew." />
          )}
        </div>
        <div>
          <SectionTitle>Past</SectionTitle>
          <Card className="p-4">
            <div className="flex items-center gap-3.5">
              <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-peach"><Image className="h-5 w-5" aria-hidden /></span>
              <div className="min-w-0 flex-1">
                <p className="truncate font-semibold">{PAST_SHOOT.brand} · {PAST_SHOOT.idea}</p>
                <p className="text-[13px] text-ink-mute">{PAST_SHOOT.date} · {PAST_SHOOT.city} · 5 suppliers</p>
              </div>
              <Badge tone="green" icon={Check}>Paid</Badge>
            </div>
            <div className="mt-3 flex items-center justify-between gap-2 border-t border-line pt-3">
              <AvatarStack names={pastCrew} size={28} />
              <Button size="sm" onClick={rebook}><Repeat className="h-4 w-4" aria-hidden />Rebook this crew</Button>
            </div>
          </Card>
        </div>
      </div>

      <div className="mt-6 rounded-xl3 border border-line bg-surface p-5">
        <h3 className="flex items-center gap-2 text-[16px] font-bold"><Sparkles className="h-4 w-4" aria-hidden /> How it works</h3>
        <ol className="mt-3 grid gap-2.5 text-[14px] @2xl:grid-cols-2">
          {['Enter the brand’s brief once.', 'Accept a matched crew with strong payment scores.', 'One contract with stages, tax and cancellation. Everyone signs.', 'The brand funds escrow. You pay nothing.', 'Check in, approve changes in the app, deliver.', 'Everyone is paid automatically. Rebook in one tap.'].map((t, i) => (
            <li key={t} className="flex gap-3"><span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-ink text-[12px] font-bold text-onink">{i + 1}</span>{t}</li>
          ))}
        </ol>
      </div>
    </Screen>
  )
}

/* 3. Needs */
export function Needs() {
  const nav = useNavigate()
  const { s, update } = useDemo()
  const n = ROLE_IDS.filter((r) => !s.have[r]).length
  return (
    <Screen
      backTo="/c/brief" step={2} title="What it needs" subtitle="Tick anyone you already have. We’ll match the rest."
      footer={{
        total: { label: `${n} ${n === 1 ? 'role' : 'roles'} to fill`, amount: `Budget ${inr(Number(s.brief.budget) || 0)}` },
        primary: { label: 'Match my crew', disabled: n === 0, onClick: () => nav('/c/team') },
      }}
    >
      <div className="grid gap-3 @2xl:grid-cols-2">
        {ROLE_IDS.map((r) => {
          const role = ROLES[r]
          const Icon = role.icon
          return (
            <Card key={r} className={cn('p-4 transition', s.have[r] && 'opacity-60')}>
              <div className="flex gap-3.5">
                <span className={cn('grid h-12 w-12 shrink-0 place-items-center rounded-2xl', role.tint)}><Icon className="h-5 w-5" aria-hidden /></span>
                <div className="min-w-0 flex-1">
                  <p className="font-display text-[16px] font-bold">{role.label}</p>
                  <p className="text-[13px] text-ink-mute">{role.need}</p>
                  <p className="mt-1 text-[12px] font-semibold">Typical fee {inr(role.feeMin)}–{role.feeMax.toLocaleString('en-IN')}</p>
                </div>
              </div>
              <Checkbox
                id={`have-${r}`} className="mt-2 border-t border-line pt-2 text-[13px]"
                checked={s.have[r]} onChange={(v) => update((x) => ({ have: { ...x.have, [r]: v } }))}
                label="I already have this"
              />
            </Card>
          )
        })}
        <Card className="flex gap-3.5 bg-sky">
          <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-surface"><Package className="h-5 w-5" aria-hidden /></span>
          <div>
            <p className="font-display text-[16px] font-bold">The brief</p>
            <p className="text-[13px] text-ink-mute">{s.brief.brand} · {s.brief.looks} looks · {s.brief.images} images · {s.brief.usage} rights · {s.brief.date}, {s.brief.city}</p>
          </div>
        </Card>
      </div>
      {n === 0 && <div className="mt-3"><EmptyState icon={ListChecks} title="No roles to fill" text="Untick a role you need help with." /></div>}
    </Screen>
  )
}

/* 4. Team */
export function Team() {
  const nav = useNavigate()
  const { s, update, team, teamTotal } = useDemo()
  const budget = Number(s.brief.budget) || 0
  const diff = budget - teamTotal
  const swap = (r: RoleId) => {
    const list = ranked(r)
    const i = list.findIndex((x) => x.id === s.picks[r])
    update((x) => ({ picks: { ...x.picks, [r]: list[(i + 1) % list.length].id } }))
  }
  return (
    <Screen
      backTo={s.rebooked ? '/c' : '/c/needs'} step={3} title={s.rebooked ? 'Same crew, new shoot' : 'Your matched crew'}
      subtitle={s.rebooked ? `Rebooked from your ${PAST_SHOOT.idea.toLowerCase()}. All free on ${shortDate(s.brief.date)}.` : `Free on ${shortDate(s.brief.date)} in ${s.brief.city}.`}
      footer={{
        total: { label: 'Crew fees', amount: inr(teamTotal) },
        primary: {
          label: `Send one contract to ${team.length}`, disabled: team.length === 0,
          onClick: () => {
            update((x) => ({ offers: Object.fromEntries(team.map((m) => [m.role, 'sent'])), shootLive: true }))
            nav('/c/offers')
          },
        },
      }}
    >
      <div className="mb-4 flex items-center gap-4 rounded-[28px] bg-surface p-4">
        <Sunburst size={124} count={56} value={budget ? Math.min(1, teamTotal / budget) : 0} label={`${inr(teamTotal)} of ${inr(budget)} budget used`}>
          <div>
            <p className="font-display text-[20px] font-bold leading-none">{budget ? Math.round((teamTotal / budget) * 100) : 0}%</p>
            <p className="text-[11px] text-ink-mute">of budget</p>
          </div>
        </Sunburst>
        <div className="min-w-0 flex-1">
          <Badge tone={diff >= 0 ? 'green' : 'red'}>{inr(Math.abs(diff))} {diff >= 0 ? 'under' : 'over'} budget</Badge>
          <p className="mt-2 text-[12px] leading-snug text-ink-mute">Ranked by availability, payment score, price and reviews. Every supplier here has a payment score above 95%.</p>
        </div>
      </div>
      {team.length === 0 && <EmptyState icon={Users} title="No roles to fill" text="Go back and choose the roles you need." />}
      <div className="grid gap-3 @2xl:grid-cols-2">
        {team.map(({ role, creative: c }) => (
          <Card key={role}>
            <div className="flex items-start gap-3">
              <Avatar name={c.name} size={48} />
              <div className="min-w-0 flex-1">
                <p className="text-[12px] font-semibold uppercase tracking-wide text-ink-mute">{ROLES[role].label}</p>
                <p className="font-display text-[17px] font-bold">{c.name}</p>
                <p className="mt-0.5 flex items-center gap-1 text-[13px] text-ink-mute">
                  <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" aria-hidden />{c.rating} · {c.jobs} jobs
                </p>
              </div>
              <p className="font-display text-[17px] font-extrabold">{inr(c.fee)}</p>
            </div>
            <div className="ml-[60px] mt-2 flex flex-wrap gap-1.5">
              <PayScore v={c.payScore} />
              <Badge tone="grey" icon={CircleCheck}>Free {shortDate(s.brief.date)}</Badge>
            </div>
            <div className="mt-3 grid grid-cols-3 gap-1.5 border-t border-line pt-3">
              <Button size="sm" variant="soft" className="px-2" onClick={() => nav(`/c/profile/${c.id}`)}><UserRound className="h-4 w-4" aria-hidden />Profile</Button>
              <Button size="sm" variant="soft" className="px-2" onClick={() => swap(role)}><RefreshCw className="h-4 w-4" aria-hidden />Swap</Button>
              <Button size="sm" variant="soft" className="px-2" onClick={() => update((x) => ({ have: { ...x.have, [role]: true } }))}><X className="h-4 w-4" aria-hidden />Remove</Button>
            </div>
          </Card>
        ))}
      </div>
      <Button variant="outline" size="lg" className="mt-4 w-full" onClick={() => nav('/c/search')}>
        <Search className="h-4 w-4" aria-hidden /> Search for someone else
      </Button>
    </Screen>
  )
}

/* 5. Search */
const FILTERS: { label: string; role?: RoleId }[] = [{ label: 'All' }, ...ROLE_IDS.map((r) => ({ label: ROLES[r].short, role: r }))]
export function SearchPage() {
  const nav = useNavigate()
  const { s, update } = useDemo()
  const [q, setQ] = React.useState('')
  const [f, setF] = React.useState<RoleId | undefined>()
  const results = CREATIVES.filter((c) => (!f || c.role === f) && (c.name + ' ' + ROLES[c.role].label).toLowerCase().includes(q.toLowerCase().trim()))
  return (
    <Screen backTo="/c/team" title="Find suppliers" subtitle={`Available around ${shortDate(s.brief.date)} in ${s.brief.city}.`}>
      <Input icon={Search} placeholder="Search by name or skill" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search by name or skill" />
      <div className="no-scrollbar -mx-5 mt-3 flex gap-2 overflow-x-auto px-5" role="radiogroup" aria-label="Filter by role">
        {FILTERS.map((x) => {
          const on = f === x.role
          return (
            <button key={x.label} role="radio" aria-checked={on} onClick={() => setF(x.role)}
              className={cn('h-11 shrink-0 rounded-full px-4 text-[13px] font-semibold transition', on ? 'bg-ink text-onink' : 'border border-line bg-surface')}>
              {x.label}
            </button>
          )
        })}
      </div>
      <p className="mb-3 mt-4 text-[13px] font-semibold text-ink-mute">{results.length} suppliers</p>
      {results.length === 0 && <EmptyState icon={SearchX} title="No one matches." text="Try another role." />}
      <div className="grid gap-3 @2xl:grid-cols-2">
        {results.map((c) => {
          const inTeam = s.picks[c.role] === c.id && !s.have[c.role]
          return (
            <Card key={c.id} className="p-3.5">
              <div className="flex items-center gap-3">
                <Avatar name={c.name} />
                <div className="min-w-0 flex-1">
                  <p className="truncate font-semibold">{c.name}</p>
                  <p className="flex items-center gap-1 text-[12px] text-ink-mute">{ROLES[c.role].label} · <Star className="h-3 w-3 fill-amber-400 text-amber-400" aria-hidden />{c.rating} · pay {c.payScore}%</p>
                </div>
                <p className="font-display font-extrabold">{inr(c.fee)}</p>
              </div>
              <div className="mt-2.5 flex items-center justify-between gap-2">
                {c.freeOnShootDate ? <Badge tone="green" icon={CircleCheck}>Free {shortDate(s.brief.date)}</Badge> : <Badge tone="amber" icon={Clock}>Booked that day</Badge>}
                <div className="flex gap-1.5">
                  <Button size="sm" variant="soft" onClick={() => nav(`/c/profile/${c.id}`)}>View</Button>
                  <Button size="sm" variant={inTeam ? 'soft' : 'primary'} disabled={inTeam || !c.freeOnShootDate}
                    onClick={() => { update((x) => ({ picks: { ...x.picks, [c.role]: c.id }, have: { ...x.have, [c.role]: false } })); nav('/c/team') }}>
                    {inTeam ? <><Check className="h-4 w-4" aria-hidden />In crew</> : <><Plus className="h-4 w-4" aria-hidden />Add</>}
                  </Button>
                </div>
              </div>
            </Card>
          )
        })}
      </div>
    </Screen>
  )
}

/* 6. Profile */
const SKILLS: Record<RoleId, string[]> = {
  studio: ['Cyc wall', 'Daylight', 'Makeup room', 'Power backup', 'Parking'],
  photo: ['Beauty', 'Skincare', 'Tethered', 'Retouching', 'Brand colour'],
  mua: ['Beauty', 'Skin prep', 'Hair', 'Quick changes', 'Editorial'],
  gear: ['Profoto', 'Modifiers', 'Tethering', 'Technician', 'Delivery'],
  assist: ['Lighting', 'Wardrobe', 'Set', 'Tether', 'Runner'],
}
export function Profile() {
  const nav = useNavigate()
  const { id } = useParams()
  const { s, update } = useDemo()
  const c = byId(id) ?? CREATIVES[3]
  const role = ROLES[c.role]
  const inTeam = s.picks[c.role] === c.id && !s.have[c.role]
  const label = inTeam ? 'In your crew' : !c.freeOnShootDate ? 'Booked on your date' : `Choose for ${role.label.toLowerCase()}`
  const tiles = [{ I: Image, bg: 'bg-lav' }, { I: Camera, bg: 'bg-peach' }, { I: Play, bg: 'bg-mint' }]
  return (
    <Screen
      backTo={-1} label="Profile" title="Supplier profile" subtitle={`${role.label} · ${s.brief.city}`}
      footer={{
        primary: {
          label, disabled: inTeam || !c.freeOnShootDate, icon: inTeam ? Check : undefined,
          onClick: () => { update((x) => ({ picks: { ...x.picks, [c.role]: c.id }, have: { ...x.have, [c.role]: false } })); nav('/c/team') },
        },
      }}
    >
      <div className="relative -mx-5 -mt-5 h-[220px] overflow-hidden bg-[radial-gradient(circle_at_50%_35%,#6b4a33_0%,#2a1d15_45%,#0A0A0A_75%)] @2xl:mx-0 @2xl:mt-0 @2xl:h-[280px] @2xl:rounded-[28px]" role="img" aria-label={`Portrait placeholder for ${c.name}`}>
        <span className="absolute left-1/2 top-[42%] -translate-x-1/2 -translate-y-1/2 font-display text-[96px] font-bold tracking-tight text-[#F2D9BF]/90">{c.name.split(/\s|&/).filter(Boolean).map((p) => p[0]).slice(0, 2).join('')}</span>
      </div>
      <div className="relative -mt-12 rounded-[28px] bg-surface p-4 @2xl:mx-6 @2xl:p-6">
        <div className="flex items-start justify-between gap-2">
          <div>
            <p className="font-display text-[22px] font-bold">{c.name}</p>
            <p className="text-[13px] text-ink-mute">{role.label} · {inr(c.fee)} per day</p>
          </div>
          {c.freeOnShootDate ? <Badge tone="green" icon={CircleCheck}>Free {shortDate(s.brief.date)}</Badge> : <Badge tone="amber" icon={Clock}>Booked</Badge>}
        </div>
        <div className="mt-3 grid grid-cols-2 gap-2.5 @2xl:grid-cols-3">
          <StatTile value={`${c.payScore}%`} label="Payment score" note="no disputes" />
          <StatTile value={c.rating} label="Rating" note={`${c.jobs} jobs`} tone="rose" />
          <StatTile value={c.turnaround === 'Same day' ? '0d' : c.turnaround.split(' ')[0] + 'd'} label="Delivery" note={c.turnaround} tone="tan" className="hidden @2xl:flex" />
        </div>
        <div className="mt-3 flex flex-wrap gap-1.5">
          {SKILLS[c.role].map((t) => <Tag key={t}>{t}</Tag>)}
        </div>
      </div>
      <p className="mt-5 text-[15px] leading-relaxed">{c.bio}</p>
      <p className="mt-2 flex items-center gap-2 text-[12px] text-ink-mute"><ShieldCheck className="h-4 w-4" aria-hidden />Payment score: share of past jobs finished and paid without a dispute.</p>
      <SectionTitle>Recent work</SectionTitle>
      <div className="grid grid-cols-3 gap-2.5">
        {tiles.map(({ I, bg }, i) => (
          <div key={i} className={cn('grid aspect-[3/4] place-items-center rounded-[20px]', bg)} role="img" aria-label={`Recent work sample ${i + 1}`}>
            <span className="grid h-10 w-10 place-items-center rounded-full bg-surface/80"><I className="h-4 w-4" aria-hidden /></span>
          </div>
        ))}
      </div>
      <SectionTitle>Reviews from agencies</SectionTitle>
      <div className="grid gap-3 @2xl:grid-cols-2">
        {c.reviews.map((r) => (
          <Card key={r.by} className="p-4">
            <div className="flex items-center justify-between">
              <p className="font-semibold">{r.by}</p>
              <span className="flex items-center gap-1 text-[13px] font-semibold"><Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" aria-hidden />{r.stars}.0</span>
            </div>
            <p className="mt-1.5 text-[14px] text-ink-mute">“{r.text}”</p>
          </Card>
        ))}
      </div>
    </Screen>
  )
}

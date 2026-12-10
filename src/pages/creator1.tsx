import * as React from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import {
  CalendarDays, MapPin, Users, Sparkles, ShieldCheck, Wallet, Clapperboard, Search, Camera, Film, Play,
  Star, Clock, Briefcase, RefreshCw, UserRound, X, Plus, Check, SearchX, Package, CircleCheck, ListChecks,
} from 'lucide-react'
import { Screen, EmptyState } from '@/components/Screen'
import { Card, Badge, Button, Input, Checkbox, Avatar, AvatarStack, SectionTitle, StatTile, Tag, LegendRow } from '@/components/ui'
import { Sunburst } from '@/components/Sunburst'
import { useDemo } from '@/state/DemoContext'
import { ROLES, ROLE_IDS, CREATIVES, PAST_SHOOT, ranked, byId, type RoleId } from '@/data/mock'
import { inr, shortDate, cn } from '@/lib/utils'

/* 1. Your shoots */
export function Shoots() {
  const nav = useNavigate()
  const { s, team, allPaid, resetShoot } = useDemo()
  const status = s.finished || allPaid ? 'Paid' : s.funded ? 'In progress' : 'Planning'
  const tone = status === 'Paid' ? 'green' : status === 'In progress' ? 'blue' : 'amber'
  return (
    <Screen
      title="Your shoots"
      subtitle="Plan a shoot, book a crew, pay once."
      footer={{ primary: { label: 'Plan a new shoot', icon: Plus, onClick: () => { resetShoot(); nav('/c/brief') } } }}
    >
      <div className="grid grid-cols-2 gap-2.5">
        <StatTile value={s.shootLive ? 2 : 1} label="Shoots" note={s.funded ? 'On track' : '100%'} />
        <StatTile value={3 + (s.funded ? team.length : 0)} label="Crew hired" note="★ 4.7" tone="tan" />
      </div>

      <SectionTitle>Live</SectionTitle>
      {s.shootLive ? (
        <div className="rounded-xl3 border border-line bg-surface p-5 text-white">
          <div className="flex items-start justify-between gap-3">
            <span className="grid h-11 w-11 place-items-center rounded-2xl bg-lime text-onink"><Clapperboard className="h-5 w-5" aria-hidden /></span>
            <Badge tone={tone as 'green'}>{status}</Badge>
          </div>
          <h3 className="mt-4 text-[19px] font-bold leading-snug">{s.brief.idea}</h3>
          <p className="mt-1 text-[13px] text-white/60">{s.brief.date} · {s.brief.city} · {team.length} people</p>
          <div className="mt-4 flex items-center justify-between">
            <AvatarStack names={team.map((m) => m.creative.name)} />
            <Button variant="lime" size="sm" onClick={() => nav(s.funded ? '/c/project' : '/c/offers')}>Open shoot</Button>
          </div>
        </div>
      ) : (
        <EmptyState icon={Clapperboard} title="No shoots in progress yet" text="Plan one and we’ll suggest a crew for it." />
      )}

      <SectionTitle>Past</SectionTitle>
      <Card className="flex items-center gap-3.5">
        <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-peach"><Film className="h-5 w-5" aria-hidden /></span>
        <div className="min-w-0 flex-1">
          <p className="truncate font-semibold">{PAST_SHOOT.idea}</p>
          <p className="text-[13px] text-ink-mute">{PAST_SHOOT.date} · {PAST_SHOOT.city} · {PAST_SHOOT.people} people</p>
        </div>
        <Badge tone="green" icon={Check}>Paid</Badge>
      </Card>

      <div className="mt-6 rounded-xl3 border border-line bg-surface p-5">
        <h3 className="flex items-center gap-2 text-[16px] font-bold"><Sparkles className="h-4 w-4" aria-hidden /> How it works</h3>
        <ol className="mt-3 space-y-2.5 text-[14px]">
          {['Tell us what you want to shoot.', 'We suggest a crew that is free on your date.', 'Pay the whole crew once into escrow.', 'Release each share when you approve the work.'].map((t, i) => (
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
      backTo="/c/brief" step={2} title="What it needs" subtitle="Tick anyone you already have. We’ll find the rest."
      footer={{
        total: { label: `${n} ${n === 1 ? 'role' : 'roles'} to fill`, amount: `Budget ${inr(Number(s.brief.budget) || 0)}` },
        primary: { label: 'Find my team', disabled: n === 0, onClick: () => nav('/c/team') },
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
                label="I already have this person"
              />
            </Card>
          )
        })}
        {n === 0 && <EmptyState icon={ListChecks} title="No roles to fill" text="Untick a role you need help with to find a team." />}
        <Card className="flex gap-3.5 bg-sky/60">
          <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-surface"><Package className="h-5 w-5" aria-hidden /></span>
          <div>
            <p className="font-display text-[16px] font-bold">Gear and place</p>
            <p className="text-[13px] text-ink/70">Camera kit and lights come with the camera operator. Shoot at your location in {s.brief.city}.</p>
          </div>
        </Card>
      </div>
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
      backTo="/c/needs" step={3} title="Your suggested crew" subtitle={`Free on ${shortDate(s.brief.date)} in ${s.brief.city}.`}
      footer={{
        total: { label: 'Team total', amount: inr(teamTotal) },
        primary: {
          label: `Send offers to ${team.length}`, disabled: team.length === 0,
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
          <p className="mt-2 text-[12px] leading-snug text-ink-mute">Ranked by availability, time, price and reviews</p>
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
                  <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" aria-hidden />{c.rating} · {c.jobs} shoots · {c.turnaround}
                </p>
              </div>
              <p className="font-display text-[17px] font-extrabold">{inr(c.fee)}</p>
            </div>
            <Badge tone="green" icon={CircleCheck} className="ml-[60px] mt-2">Free {shortDate(s.brief.date)}</Badge>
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
const FILTERS: { label: string; role?: RoleId }[] = [
  { label: 'All' }, ...ROLE_IDS.map((r) => ({ label: ROLES[r].chip, role: r })),
]
export function SearchPage() {
  const nav = useNavigate()
  const { s, update } = useDemo()
  const [q, setQ] = React.useState('')
  const [f, setF] = React.useState<RoleId | undefined>()
  const results = CREATIVES.filter((c) => (!f || c.role === f) && (c.name + ' ' + ROLES[c.role].label).toLowerCase().includes(q.toLowerCase().trim()))
  return (
    <Screen backTo="/c/team" title="Find creatives" subtitle={`Available around ${shortDate(s.brief.date)} in ${s.brief.city}.`}>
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
      <p className="mb-3 mt-4 text-[13px] font-semibold text-ink-mute">{results.length} creatives</p>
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
                  <p className="flex items-center gap-1 text-[12px] text-ink-mute">{ROLES[c.role].label} · <Star className="h-3 w-3 fill-amber-400 text-amber-400" aria-hidden />{c.rating}</p>
                </div>
                <p className="font-display font-extrabold">{inr(c.fee)}</p>
              </div>
              <div className="mt-2.5 flex items-center justify-between gap-2">
                {c.freeOnShootDate ? <Badge tone="green" icon={CircleCheck}>Free {shortDate(s.brief.date)}</Badge> : <Badge tone="amber" icon={Clock}>Booked that day</Badge>}
                <div className="flex gap-1.5">
                  <Button size="sm" variant="soft" onClick={() => nav(`/c/profile/${c.id}`)}>View</Button>
                  <Button size="sm" variant={inTeam ? 'soft' : 'primary'} disabled={inTeam || !c.freeOnShootDate}
                    onClick={() => { update((x) => ({ picks: { ...x.picks, [c.role]: c.id }, have: { ...x.have, [c.role]: false } })); nav('/c/team') }}>
                    {inTeam ? <><Check className="h-4 w-4" aria-hidden />In team</> : <><Plus className="h-4 w-4" aria-hidden />Add</>}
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
  manager: ['Call sheets', 'Locations', 'Permits', 'Scheduling', 'Budgets'],
  camera: ['Music videos', 'Sony FX3', 'Lighting', 'Handheld', 'Colour'],
  drone: ['Aerials', 'FPV', 'DGCA licence', 'Golden hour', 'Permits'],
  editor: ['Premiere', 'DaVinci', 'Colour grade', 'Titles', 'Beat cuts'],
  copy: ['Scripts', 'Captions', 'Launch posts', 'Brand voice', 'Hooks'],
}
export function Profile() {
  const nav = useNavigate()
  const { id } = useParams()
  const { s, update } = useDemo()
  const c = byId(id) ?? CREATIVES[3]
  const role = ROLES[c.role]
  const inTeam = s.picks[c.role] === c.id && !s.have[c.role]
  const label = inTeam ? 'In your team' : !c.freeOnShootDate ? 'Booked on your date' : `Choose for ${role.label.toLowerCase()}`
  const tiles = [{ I: Play, bg: 'bg-lav' }, { I: Camera, bg: 'bg-peach' }, { I: Film, bg: 'bg-mint' }]
  return (
    <Screen
      backTo={-1} label="Profile" title="Creative profile" subtitle={`${role.label} · ${s.brief.city}`}
      footer={{
        primary: {
          label, disabled: inTeam || !c.freeOnShootDate, icon: inTeam ? Check : undefined,
          onClick: () => { update((x) => ({ picks: { ...x.picks, [c.role]: c.id }, have: { ...x.have, [c.role]: false } })); nav('/c/team') },
        },
      }}
    >
      <div className="relative -mx-5 -mt-5 h-[220px] overflow-hidden @2xl:mx-0 @2xl:mt-0 @2xl:h-[280px] @2xl:rounded-[28px] bg-[radial-gradient(circle_at_50%_35%,#6b4a33_0%,#2a1d15_45%,#0A0A0A_75%)]" role="img" aria-label={`Portrait placeholder for ${c.name}`}>
        <span className="absolute left-1/2 top-[42%] -translate-x-1/2 -translate-y-1/2 font-display text-[96px] font-bold tracking-tight text-[#F2D9BF]/90">{c.name.split(' ').map((p) => p[0]).join('')}</span>
      </div>
      <div className="relative -mt-12 rounded-[28px] bg-surface p-4 @2xl:mx-6 @2xl:p-6">
        <div className="flex items-start justify-between gap-2">
          <div>
            <p className="font-display text-[22px] font-bold">{c.name}</p>
            <p className="text-[13px] text-ink-mute">{role.label} · {inr(c.fee)} per shoot</p>
          </div>
          {c.freeOnShootDate ? <Badge tone="green" icon={CircleCheck}>Free {shortDate(s.brief.date)}</Badge> : <Badge tone="amber" icon={Clock}>Booked</Badge>}
        </div>
        <div className="mt-3 grid grid-cols-2 gap-2.5">
          <StatTile value={c.jobs} label="Shoots" note={c.turnaround} />
          <StatTile value={c.rating} label="Rating" note={`${c.reviews.length} reviews`} tone="rose" />
        </div>
        <div className="mt-3 flex flex-wrap gap-1.5">
          {SKILLS[c.role].map((t) => <Tag key={t}>{t}</Tag>)}
        </div>
      </div>
      <p className="mt-5 text-[15px] leading-relaxed">{c.bio}</p>
      <SectionTitle>Recent work</SectionTitle>
      <div className="grid grid-cols-3 gap-2.5">
        {tiles.map(({ I, bg }, i) => (
          <div key={i} className={cn('grid aspect-[3/4] place-items-center rounded-[20px]', bg)} role="img" aria-label={`Recent work sample ${i + 1}`}>
            <span className="grid h-10 w-10 place-items-center rounded-full bg-white/80"><I className="h-4 w-4" aria-hidden /></span>
          </div>
        ))}
      </div>
      <SectionTitle>Reviews from creators</SectionTitle>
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
      <div className="mt-5 flex items-center gap-2 text-[12px] text-ink-mute"><ShieldCheck className="h-4 w-4" aria-hidden /> ID verified · Paid through escrow <Wallet className="ml-1 h-4 w-4" aria-hidden /></div>
    </Screen>
  )
}

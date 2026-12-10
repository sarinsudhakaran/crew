import * as React from 'react'
import { ROLE_IDS, ranked, byId, SEED_MESSAGES, type RoleId, type Creative, type Message } from '@/data/mock'
import { line, totals, EXTRA_LOOK, type Line } from '@/lib/money'

export type SignState = 'sent' | 'signed'
export type WorkStatus = 'booked' | 'in' | 'paid'
export type CrewOffer = 'new' | 'accepted' | 'declined' | 'done'
export type ShootStage = 'ready' | 'live' | 'wrapped' | 'delivered' | 'approved'

export type DemoState = {
  brief: { brand: string; idea: string; looks: string; images: string; usage: string; date: string; budget: string; city: string }
  have: Record<RoleId, boolean>
  picks: Record<RoleId, string>
  offers: Partial<Record<RoleId, SignState>>
  linkSent: boolean
  funded: boolean
  paying: boolean
  status: Partial<Record<RoleId, WorkStatus>>
  shoot: { stage: ShootStage; change: 'none' | 'pending' | 'approved' | 'declined'; checkins: Partial<Record<RoleId, string>>; approvedBy: 'brand' | 'auto' | null }
  stars: Partial<Record<RoleId, number>>
  messages: Message[]
  shootLive: boolean
  finished: boolean
  rebooked: boolean
  voice: { transcript: string; done: boolean; accepted: { id: string; title: string }[] }
  crew: {
    name: string; skill: RoleId; rate: string; city: string; kit: boolean
    offer: CrewOffer; agreed: boolean; funded: boolean; checkedIn: boolean; extra: boolean
    link: string; note: string; waiting: boolean; payout: 'standard' | 'instant' | null
  }
}

const defaultPicks = () =>
  Object.fromEntries(ROLE_IDS.map((r) => [r, ranked(r)[0]?.id ?? ''])) as Record<RoleId, string>

export const shootDefaults = (): Omit<DemoState, 'crew'> => ({
  brief: { brand: 'Lumen Skin', idea: 'Skincare launch lookbook', looks: '4', images: '20', usage: '6-month social', date: '17 Dec 2026', budget: '150000', city: 'Mumbai' },
  have: { studio: false, photo: false, mua: false, gear: false, assist: false },
  picks: defaultPicks(),
  offers: {},
  linkSent: false,
  funded: false,
  paying: false,
  status: {},
  shoot: { stage: 'ready', change: 'none', checkins: {}, approvedBy: null },
  stars: {},
  messages: SEED_MESSAGES,
  shootLive: false,
  finished: false,
  rebooked: false,
  voice: { transcript: '', done: false, accepted: [] },
})

export const initialState = (): DemoState => ({
  ...shootDefaults(),
  crew: {
    name: 'Sameer Rao', skill: 'photo', rate: '48000', city: 'Mumbai', kit: true,
    offer: 'new', agreed: false, funded: false, checkedIn: false, extra: false, link: '', note: '', waiting: false, payout: null,
  },
})

export type TeamMember = { role: RoleId; creative: Creative; line: Line; extra: number }

type Ctx = {
  s: DemoState
  update: (fn: (s: DemoState) => Partial<DemoState>) => void
  setCrew: (p: Partial<DemoState['crew']>) => void
  setShoot: (p: Partial<DemoState['shoot']>) => void
  resetDemo: () => void
  resetShoot: () => void
  frozen: boolean
  team: TeamMember[]
  teamTotal: number
  money: ReturnType<typeof totals>
  paidOut: number
  held: number
  allSigned: boolean
  allPaid: boolean
  allRated: boolean
}

const DemoCtx = React.createContext<Ctx | null>(null)
const KEY = 'crew-demo-v4'

function load(): DemoState {
  try {
    const raw = localStorage.getItem(KEY)
    if (raw) return { ...initialState(), ...JSON.parse(raw) }
  } catch { /* ignore */ }
  return initialState()
}

export function DemoProvider({ children, initial, persist = true, frozen = false }: {
  children: React.ReactNode; initial?: DemoState; persist?: boolean; frozen?: boolean
}) {
  const [s, setS] = React.useState<DemoState>(() => initial ?? (persist ? load() : initialState()))

  React.useEffect(() => {
    if (!persist) return
    try { localStorage.setItem(KEY, JSON.stringify(s)) } catch { /* ignore */ }
  }, [s, persist])

  const update = React.useCallback((fn: (s: DemoState) => Partial<DemoState>) => setS((p) => ({ ...p, ...fn(p) })), [])
  const setCrew = React.useCallback((c: Partial<DemoState['crew']>) => setS((p) => ({ ...p, crew: { ...p.crew, ...c } })), [])
  const setShoot = React.useCallback((c: Partial<DemoState['shoot']>) => setS((p) => ({ ...p, shoot: { ...p.shoot, ...c } })), [])
  const resetDemo = React.useCallback(() => {
    try { localStorage.removeItem(KEY) } catch { /* ignore */ }
    setS(initialState())
  }, [])
  const resetShoot = React.useCallback(() => setS((p) => ({ ...p, ...shootDefaults() })), [])

  const derived = React.useMemo(() => {
    const extraOn = s.shoot.change === 'approved'
    const team: TeamMember[] = ROLE_IDS.filter((r) => !s.have[r])
      .map((r) => {
        const creative = byId(s.picks[r])!
        const extra = extraOn ? EXTRA_LOOK[r] ?? 0 : 0
        return creative && { role: r, creative, extra, line: line(r, creative.fee + extra) }
      })
      .filter(Boolean) as TeamMember[]
    const money = totals(team.map((m) => m.line))
    const paidOut = team.filter((m) => s.status[m.role] === 'paid').reduce((a, m) => a + m.line.gross, 0)
    return {
      team, money, teamTotal: money.fees, paidOut,
      held: s.funded ? money.crew - paidOut : 0,
      allSigned: team.length > 0 && team.every((m) => s.offers[m.role] === 'signed'),
      allPaid: team.length > 0 && team.every((m) => s.status[m.role] === 'paid'),
      allRated: team.length > 0 && team.every((m) => (s.stars[m.role] ?? 0) > 0),
    }
  }, [s])

  const value: Ctx = { s, update, setCrew, setShoot, resetDemo, resetShoot, frozen, ...derived }
  return <DemoCtx.Provider value={value}>{children}</DemoCtx.Provider>
}

export function useDemo() {
  const c = React.useContext(DemoCtx)
  if (!c) throw new Error('useDemo outside DemoProvider')
  return c
}

/** setTimeout helper that is cleared on unmount and skipped in the frozen gallery */
export function useTimers() {
  const { frozen } = useDemo()
  const ids = React.useRef<number[]>([])
  React.useEffect(() => () => ids.current.forEach(clearTimeout), [])
  return React.useCallback(
    (fn: () => void, ms: number) => {
      if (frozen) return
      ids.current.push(window.setTimeout(fn, ms))
    },
    [frozen],
  )
}

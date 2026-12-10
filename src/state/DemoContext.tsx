import * as React from 'react'
import { ROLE_IDS, ranked, byId, SEED_MESSAGES, type RoleId, type Creative, type Message } from '@/data/mock'

export type OfferState = 'sent' | 'accepted'
export type WorkStatus = 'working' | 'delivered' | 'paid' | 'issue'
export type CrewOffer = 'new' | 'accepted' | 'declined' | 'done'

export type DemoState = {
  brief: { idea: string; date: string; budget: string; city: string; script: 'yes' | 'draft' | 'no' }
  have: Record<RoleId, boolean>
  picks: Record<RoleId, string>
  offers: Partial<Record<RoleId, OfferState>>
  funded: boolean
  paying: boolean
  status: Partial<Record<RoleId, WorkStatus>>
  stars: Partial<Record<RoleId, number>>
  messages: Message[]
  shootLive: boolean
  finished: boolean
  voice: { transcript: string; done: boolean; accepted: { id: string; title: string }[] }
  crew: {
    name: string; skill: RoleId; rate: string; city: string; kit: boolean
    offer: CrewOffer; agreed: boolean; funded: boolean; link: string; note: string; waiting: boolean
  }
}

const defaultPicks = () =>
  Object.fromEntries(ROLE_IDS.map((r) => [r, ranked(r)[0]?.id ?? ''])) as Record<RoleId, string>

export const shootDefaults = (): Omit<DemoState, 'crew'> => ({
  brief: { idea: 'Song and music video for my new single', date: '17 Dec 2026', budget: '120000', city: 'Mumbai', script: 'draft' },
  have: { manager: true, camera: false, drone: false, editor: false, copy: false },
  picks: defaultPicks(),
  offers: {},
  funded: false,
  paying: false,
  status: {},
  stars: {},
  messages: SEED_MESSAGES,
  shootLive: false,
  finished: false,
  voice: { transcript: '', done: false, accepted: [] },
})

export const initialState = (): DemoState => ({
  ...shootDefaults(),
  crew: { name: 'Kabir Desai', skill: 'camera', rate: '22000', city: 'Mumbai', kit: true, offer: 'new', agreed: false, funded: false, link: '', note: '', waiting: false },
})

export type TeamMember = { role: RoleId; creative: Creative }

type Ctx = {
  s: DemoState
  update: (fn: (s: DemoState) => Partial<DemoState>) => void
  setCrew: (p: Partial<DemoState['crew']>) => void
  resetDemo: () => void
  resetShoot: () => void
  frozen: boolean
  team: TeamMember[]
  teamTotal: number
  serviceFee: number
  grandTotal: number
  paidOut: number
  held: number
  allSigned: boolean
  allPaid: boolean
  allRated: boolean
}

const DemoCtx = React.createContext<Ctx | null>(null)
const KEY = 'crew-demo-v3'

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
  const resetDemo = React.useCallback(() => {
    try { localStorage.removeItem(KEY) } catch { /* ignore */ }
    setS(initialState())
  }, [])
  const resetShoot = React.useCallback(() => setS((p) => ({ ...p, ...shootDefaults() })), [])

  const derived = React.useMemo(() => {
    const team: TeamMember[] = ROLE_IDS.filter((r) => !s.have[r])
      .map((r) => ({ role: r, creative: byId(s.picks[r])! }))
      .filter((m) => m.creative)
    const teamTotal = team.reduce((a, m) => a + m.creative.fee, 0)
    const serviceFee = Math.round(teamTotal * 0.05)
    const paidOut = team.filter((m) => s.status[m.role] === 'paid').reduce((a, m) => a + m.creative.fee, 0)
    return {
      team, teamTotal, serviceFee, grandTotal: teamTotal + serviceFee, paidOut,
      held: s.funded ? teamTotal - paidOut : 0,
      allSigned: team.length > 0 && team.every((m) => s.offers[m.role] === 'accepted'),
      allPaid: team.length > 0 && team.every((m) => s.status[m.role] === 'paid'),
      allRated: team.length > 0 && team.every((m) => (s.stars[m.role] ?? 0) > 0),
    }
  }, [s])

  const value: Ctx = { s, update, setCrew, resetDemo, resetShoot, frozen, ...derived }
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

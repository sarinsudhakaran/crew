import { MemoryRouter } from 'react-router-dom'
import { ArrowLeft } from 'lucide-react'
import { DemoProvider, initialState, type DemoState } from '@/state/DemoContext'
import { AppRoutes } from '@/App'
import { SEED_MESSAGES } from '@/data/mock'
import { parseBrief, buildDreamTeam } from '@/lib/voice'
import { DEMO_SCRIPT } from '@/pages/brief'

const SAID = DEMO_SCRIPT
const voiced = (s: DemoState): DemoState => {
  const p = parseBrief(SAID)
  return {
    ...s,
    brief: { ...s.brief, idea: p.idea ?? s.brief.idea, budget: String(p.budget ?? s.brief.budget), script: 'draft' },
    have: Object.fromEntries(Object.entries(p.need).map(([k, v]) => [k, !v])) as DemoState['have'],
    picks: { ...s.picks, ...buildDreamTeam(p.need, p.budget) },
    voice: { transcript: SAID, done: true, accepted: [] },
  }
}

type Seed = (s: DemoState) => DemoState
const team = ['camera', 'drone', 'editor', 'copy'] as const
const all = <T,>(v: T) => Object.fromEntries(team.map((r) => [r, v]))

const live: Seed = (s) => ({ ...s, shootLive: true, offers: all('accepted') })
const funded: Seed = (s) => ({ ...live(s), funded: true, status: all('working') })
const paidAll: Seed = (s) => ({ ...funded(s), status: all('paid') })

const SCREENS: { label: string; path: string; seed?: Seed }[] = [
  { label: 'Creator 1. Your shoots', path: '/c', seed: (s) => ({ ...funded(s), status: { camera: 'paid', drone: 'delivered', editor: 'working', copy: 'working' } }) },
  { label: 'Creator 2. Voice brief', path: '/c/brief' },
  { label: 'Creator 2b. Dream team from voice', path: '/c/brief', seed: voiced },
  { label: 'Creator 3. What it needs', path: '/c/needs' },
  { label: 'Creator 4. Suggested team', path: '/c/team' },
  { label: 'Creator 5. Search', path: '/c/search' },
  { label: 'Creator 6. Profile', path: '/c/profile/kabir' },
  { label: 'Creator 7. Offers (half signed)', path: '/c/offers', seed: (s) => ({ ...s, shootLive: true, offers: { camera: 'accepted', drone: 'accepted', editor: 'sent', copy: 'sent' } }) },
  { label: 'Creator 8. Contract', path: '/c/contract/camera', seed: live },
  { label: 'Creator 9. Pay', path: '/c/pay', seed: live },
  { label: 'Creator 10. Project', path: '/c/project', seed: (s) => ({ ...funded(s), status: { camera: 'paid', drone: 'delivered', editor: 'issue', copy: 'working' } }) },
  { label: 'Creator 11. Team chat', path: '/c/chat', seed: (s) => ({ ...funded(s), messages: [...SEED_MESSAGES, { id: 'x', from: 'Ritika Shah', text: 'Noted, will share with everyone.' }] }) },
  { label: 'Creator 12. Review', path: '/c/review/drone', seed: (s) => ({ ...funded(s), status: { ...all('working'), drone: 'delivered' } }) },
  { label: 'Creator 13. Rate', path: '/c/rate', seed: (s) => ({ ...paidAll(s), stars: { camera: 5, drone: 4 } }) },
  { label: 'Creator 14. Done', path: '/c/done', seed: (s) => ({ ...paidAll(s), finished: true, stars: { camera: 5, drone: 4, editor: 5, copy: 4 } }) },
  { label: 'Crew 1. Join', path: '/k' },
  { label: 'Crew 2. Inbox', path: '/k/inbox' },
  { label: 'Crew 3. Offer', path: '/k/offer', seed: (s) => ({ ...s, crew: { ...s.crew, agreed: true } }) },
  { label: 'Crew 4. Booked', path: '/k/booked', seed: (s) => ({ ...s, crew: { ...s.crew, offer: 'accepted', funded: true } }) },
  { label: 'Crew 5. Submit work', path: '/k/submit', seed: (s) => ({ ...s, crew: { ...s.crew, offer: 'accepted', funded: true, link: 'https://drive.google.com/kabir-raw-4k', note: 'Sunset clips are in folder 3.' } }) },
  { label: 'Crew 6. Paid and rated', path: '/k/paid', seed: (s) => ({ ...s, crew: { ...s.crew, offer: 'done', funded: true } }) },
]

export default function Gallery() {
  return (
    <div className="min-h-full bg-page px-6 py-10">
      <div className="mx-auto max-w-[1800px]">
        <a href="/" className="inline-flex h-11 items-center gap-2 rounded-full border border-line bg-surface px-5 text-[14px] font-semibold hover:bg-raised">
          <ArrowLeft className="h-4 w-4" aria-hidden /> Back to prototype
        </a>
        <h1 className="mt-6 text-[40px] font-extrabold tracking-tight">Crew · all screens</h1>
        <p className="mt-1 text-ink-mute">Each phone has its own copy of the demo state, so every screen shows a realistic moment. Sample data.</p>
        <div className="mt-10 grid gap-x-8 gap-y-12" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(390px, 1fr))' }}>
          {SCREENS.map(({ label, path, seed }) => (
            <figure key={label} className="flex flex-col items-center">
              <div className="relative h-[844px] w-[390px] overflow-hidden rounded-[48px] border-[10px] border-[#1d1d1f] bg-paper shadow-xl">
                <DemoProvider persist={false} frozen initial={(seed ?? ((x) => x))(initialState())}>
                  <MemoryRouter initialEntries={[path]}>
                    <AppRoutes animate={false} />
                  </MemoryRouter>
                </DemoProvider>
              </div>
              <figcaption className="mt-4 font-display text-[16px] font-bold">{label}</figcaption>
            </figure>
          ))}
        </div>
      </div>
    </div>
  )
}

import { MemoryRouter } from 'react-router-dom'
import { ArrowLeft } from 'lucide-react'
import { DemoProvider, initialState, type DemoState } from '@/state/DemoContext'
import { AppRoutes } from '@/App'
import { DEMO_SCRIPT } from '@/pages/brief'

type Seed = (s: DemoState) => DemoState
const ALL = ['studio', 'photo', 'mua', 'gear', 'assist'] as const
const all = <T,>(v: T) => Object.fromEntries(ALL.map((r) => [r, v]))

const voiced: Seed = (s) => ({ ...s, voice: { transcript: DEMO_SCRIPT, done: true, accepted: [] } })
const signed: Seed = (s) => ({ ...s, shootLive: true, offers: all('signed') })
const funded: Seed = (s) => ({ ...signed(s), funded: true, linkSent: true, status: all('booked') })
const live: Seed = (s) => ({
  ...funded(s), status: all('in'),
  shoot: { stage: 'live', change: 'pending', checkins: { studio: '07:38', photo: '07:42', mua: '07:46', gear: '07:50', assist: '07:54' }, approvedBy: null },
})
const delivered: Seed = (s) => ({
  ...funded(s), status: { ...all('paid'), photo: 'in' }, brief: { ...s.brief, looks: '5', images: '25' },
  shoot: { stage: 'delivered', change: 'approved', checkins: {}, approvedBy: null },
})
const paidAll: Seed = (s) => ({ ...delivered(s), status: all('paid'), shoot: { stage: 'approved', change: 'approved', checkins: {}, approvedBy: 'brand' } })

const SCREENS: { label: string; path: string; seed?: Seed }[] = [
  { label: 'Riya 1. Your shoots (rebook)', path: '/c', seed: funded },
  { label: 'Riya 2. Enter the brief by voice', path: '/c/brief' },
  { label: 'Riya 3. Brief understood + recommendations', path: '/c/brief', seed: voiced },
  { label: 'Riya 4. What it needs', path: '/c/needs' },
  { label: 'Riya 5. Matched crew', path: '/c/team' },
  { label: 'Riya 6. Supplier profile', path: '/c/profile/sameer' },
  { label: 'Riya 7. One contract, signing', path: '/c/offers', seed: (s) => ({ ...s, shootLive: true, offers: { studio: 'signed', photo: 'signed', mua: 'signed', gear: 'sent', assist: 'sent' } }) },
  { label: 'Riya 8. Supplier terms', path: '/c/contract/photo', seed: signed },
  { label: 'Riya 9. Advance from the brand', path: '/c/pay', seed: (s) => ({ ...signed(s), linkSent: true }) },
  { label: 'Brand 1. Fund the shoot', path: '/b/fund', seed: (s) => ({ ...signed(s), linkSent: true }) },
  { label: 'Riya 10. Shoot day + extra look', path: '/c/project', seed: live },
  { label: 'Riya 11. Delivered, auto-approve timer', path: '/c/project', seed: delivered },
  { label: 'Brand 2. Approve the images', path: '/b/review', seed: delivered },
  { label: 'Riya 12. Crew chat', path: '/c/chat', seed: funded },
  { label: 'Riya 13. Rate', path: '/c/rate', seed: (s) => ({ ...paidAll(s), stars: { studio: 5, photo: 5 } }) },
  { label: 'Riya 14. Done, rebook in one tap', path: '/c/done', seed: (s) => ({ ...paidAll(s), finished: true, stars: { studio: 5, photo: 5, mua: 5, gear: 4, assist: 5 } }) },
  { label: 'Sameer 1. Join', path: '/k' },
  { label: 'Sameer 2. Request with pay score', path: '/k/inbox' },
  { label: 'Sameer 3. Clear contract', path: '/k/offer', seed: (s) => ({ ...s, crew: { ...s.crew, agreed: true } }) },
  { label: 'Sameer 4. Your share is secured', path: '/k/booked', seed: (s) => ({ ...s, crew: { ...s.crew, offer: 'accepted', funded: true } }) },
  { label: 'Sameer 5. Check in, extra time approved', path: '/k/shoot', seed: (s) => ({ ...s, crew: { ...s.crew, offer: 'accepted', funded: true, checkedIn: true, extra: true } }) },
  { label: 'Sameer 6. Deliver images', path: '/k/submit', seed: (s) => ({ ...s, crew: { ...s.crew, offer: 'accepted', funded: true, checkedIn: true, extra: true, link: 'https://drive.google.com/sameer-lumen-final' } }) },
  { label: 'Sameer 7. Choose payout speed', path: '/k/paid', seed: (s) => ({ ...s, crew: { ...s.crew, offer: 'accepted', funded: true, checkedIn: true, extra: true } }) },
  { label: 'Sameer 8. Paid and rated', path: '/k/paid', seed: (s) => ({ ...s, crew: { ...s.crew, offer: 'accepted', funded: true, checkedIn: true, extra: true, payout: 'standard' } }) },
]

export default function Gallery() {
  return (
    <div className="min-h-full bg-page px-6 py-10">
      <div className="mx-auto max-w-[1800px]">
        <a href="/" className="inline-flex h-11 items-center gap-2 rounded-full border border-line bg-surface px-5 text-[14px] font-semibold hover:bg-raised">
          <ArrowLeft className="h-4 w-4" aria-hidden /> Back to prototype
        </a>
        <h1 className="mt-6 text-[40px] font-extrabold tracking-tight">Crew · the ideal journey, screen by screen</h1>
        <p className="mt-1 text-ink-mute">Riya (buyer), Lumen Skin (brand) and Sameer (supplier). Each phone has its own copy of the demo state. Sample data.</p>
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

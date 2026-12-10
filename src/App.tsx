import { Routes, Route, useLocation, useNavigate, Navigate } from 'react-router-dom'
import { Clapperboard, Video, RotateCcw, LayoutGrid, ArrowUpRight, ShieldCheck } from 'lucide-react'
import { PhoneFrame } from '@/components/Screen'
import { useDemo } from '@/state/DemoContext'
import { Shoots, Needs, Team, SearchPage, Profile } from '@/pages/creator1'
import { Brief } from '@/pages/brief'
import { Offers, Contract, Pay, Project, Chat, ReviewWork, Rate, Done } from '@/pages/creator2'
import { Join, Inbox, Offer, Booked, Submit, Paid } from '@/pages/crew'

function Landing() {
  const nav = useNavigate()
  const { resetDemo } = useDemo()
  const cards = [
    { to: '/c', t: 'Creator app', d: 'Speak your brief, get a crew, pay once into escrow.', I: Clapperboard, bg: 'bg-surface', who: 'Aditi K.' },
    { to: '/k', t: 'Crew member app', d: 'Get an offer, sign, shoot, and get paid on approval.', I: Video, bg: 'bg-surface', who: 'Kabir Desai' },
  ]
  return (
    <div className="flex h-full flex-col px-5 pb-6 pt-8">
      <div className="flex items-center gap-2">
        <span className="grid h-10 w-10 place-items-center rounded-2xl bg-ink text-onink"><ShieldCheck className="h-5 w-5" aria-hidden /></span>
        <span className="font-display text-[20px] font-extrabold tracking-tight">Crew</span>
      </div>
      <h1 className="mt-8 text-[34px] font-extrabold leading-[1.05] tracking-tight">Book a whole shoot crew. Pay once.</h1>
      <p className="mt-3 text-[15px] text-ink-mute">Say what you want to shoot. We build the dream team. Pick a side to explore.</p>
      <div className="mt-7 space-y-3">
        {cards.map(({ to, t, d, I, bg, who }) => (
          <button key={to} onClick={() => nav(to)} className={`group block w-full rounded-xl3 p-5 text-left transition active:scale-[.99] ${bg}`}>
            <div className="flex items-start justify-between">
              <span className="grid h-12 w-12 place-items-center rounded-2xl bg-ink text-onink"><I className="h-5 w-5" aria-hidden /></span>
              <span className="grid h-11 w-11 place-items-center rounded-full bg-raised transition group-hover:rotate-45"><ArrowUpRight className="h-5 w-5" aria-hidden /></span>
            </div>
            <p className="mt-6 font-display text-[22px] font-extrabold">{t}</p>
            <p className="mt-1 text-[14px] text-ink/70">{d}</p>
            <p className="mt-3 text-[12px] font-semibold uppercase tracking-wide text-ink/60">You are {who}</p>
          </button>
        ))}
      </div>
      <div className="mt-auto flex items-center justify-between pt-6">
        <button onClick={resetDemo} className="flex min-h-[44px] items-center gap-1.5 text-[14px] font-semibold underline-offset-4 hover:underline">
          <RotateCcw className="h-4 w-4" aria-hidden /> Reset demo
        </button>
        <a href="/screens" className="flex min-h-[44px] items-center gap-1.5 text-[14px] font-semibold underline-offset-4 hover:underline">
          <LayoutGrid className="h-4 w-4" aria-hidden /> All screens
        </a>
      </div>
      <p className="text-center text-[12px] text-ink-faint">Sample data · No real payments</p>
    </div>
  )
}

export function AppRoutes({ animate = true }: { animate?: boolean }) {
  const loc = useLocation()
  return (
    <div key={animate ? loc.pathname : undefined} className={animate ? 'page-enter h-full' : 'h-full'}>
      <Routes location={loc}>
        <Route path="/" element={<Landing />} />
        <Route path="/c" element={<Shoots />} />
        <Route path="/c/brief" element={<Brief />} />
        <Route path="/c/needs" element={<Needs />} />
        <Route path="/c/team" element={<Team />} />
        <Route path="/c/search" element={<SearchPage />} />
        <Route path="/c/profile/:id" element={<Profile />} />
        <Route path="/c/offers" element={<Offers />} />
        <Route path="/c/contract/:roleId" element={<Contract />} />
        <Route path="/c/pay" element={<Pay />} />
        <Route path="/c/project" element={<Project />} />
        <Route path="/c/chat" element={<Chat />} />
        <Route path="/c/review/:roleId" element={<ReviewWork />} />
        <Route path="/c/rate" element={<Rate />} />
        <Route path="/c/done" element={<Done />} />
        <Route path="/k" element={<Join />} />
        <Route path="/k/inbox" element={<Inbox />} />
        <Route path="/k/offer" element={<Offer />} />
        <Route path="/k/booked" element={<Booked />} />
        <Route path="/k/submit" element={<Submit />} />
        <Route path="/k/paid" element={<Paid />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </div>
  )
}

export default function App() {
  const { resetDemo } = useDemo()
  const nav = useNavigate()
  return (
    <>
      <PhoneFrame>
        <AppRoutes />
      </PhoneFrame>
      <div className="fixed right-6 top-6 hidden flex-col gap-2 md:flex">
        <button onClick={() => { resetDemo(); nav('/') }} className="flex h-11 items-center gap-2 rounded-full bg-ink px-5 text-[14px] font-semibold text-onink shadow-lg hover:bg-ink-soft">
          <RotateCcw className="h-4 w-4" aria-hidden /> Reset demo
        </button>
        <a href="/screens" className="flex h-11 items-center gap-2 rounded-full border border-line bg-surface px-5 text-[14px] font-semibold shadow-lg hover:bg-raised">
          <LayoutGrid className="h-4 w-4" aria-hidden /> All screens
        </a>
      </div>
    </>
  )
}

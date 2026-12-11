import { Routes, Route, useLocation, useNavigate, Navigate, NavLink } from 'react-router-dom'
import { Clapperboard, Video, RotateCcw, LayoutGrid, ArrowUpRight, ShieldCheck, Mic, Home, Inbox as InboxIcon, FolderKanban, Building2, Wallet, Image } from 'lucide-react'
import { useDemo } from '@/state/DemoContext'
import { Sunburst } from '@/components/Sunburst'
import { Shoots, Needs, Team, SearchPage, Profile } from '@/pages/creator1'
import { Brief } from '@/pages/brief'
import { Offers, Contract, Pay, Project, Chat, ReviewWork, Rate, Done } from '@/pages/creator2'
import { Join, Inbox, Offer, Booked, ShootDay, Submit, Paid } from '@/pages/crew'
import { BrandFund, BrandReview } from '@/pages/brand'
import { cn } from '@/lib/utils'

function Landing() {
  const nav = useNavigate()
  const { resetDemo } = useDemo()
  const cards = [
    { to: '/c', t: 'Buyer app', d: 'Riya, a producer at Frame & Co., runs a brand shoot without fronting cash.', I: Clapperboard, who: 'Riya Kapoor', accent: 'text-sage' },
    { to: '/k', t: 'Supplier app', d: 'Sameer, a photographer, gets booked, secured and paid without chasing.', I: Video, who: 'Sameer Rao', accent: 'text-[#E2C29E]' },
    { to: '/b/fund', t: 'Brand view', d: 'Lumen Skin funds the advance and approves the images.', I: Building2, who: 'Neha, Lumen Skin', accent: 'text-rose' },
  ]
  return (
    <div className="@container no-scrollbar h-full overflow-y-auto">
      <div className="mx-auto flex min-h-full max-w-[1080px] flex-col px-5 pb-6 pt-8 @2xl:px-10 @2xl:pt-14">
        <div className="flex items-center gap-2 lg:hidden">
          <span className="grid h-10 w-10 place-items-center rounded-2xl bg-ink text-onink"><ShieldCheck className="h-5 w-5" aria-hidden /></span>
          <span className="font-display text-[20px] font-extrabold tracking-tight">Crew</span>
        </div>
        <div className="mt-8 @2xl:mt-0 @2xl:flex @2xl:items-center @2xl:justify-between @2xl:gap-10">
          <div className="max-w-[560px]">
            <h1 className="text-[34px] font-bold leading-[1.05] tracking-tight @2xl:text-[56px]">Run a shoot without fronting cash.</h1>
            <p className="mt-4 text-[15px] text-ink-mute @2xl:text-[18px]">Enter the brand’s brief once. Crew matches a vetted crew, sends one contract, and the brand funds escrow. Everyone is paid automatically when the work is approved.</p>
            <button onClick={() => nav('/c/brief')} className="mt-6 inline-flex h-14 items-center gap-3 rounded-full bg-ink pl-6 pr-2 text-[15px] font-semibold text-onink transition hover:bg-ink-soft">
              Start with a brief
              <span className="grid h-10 w-10 place-items-center rounded-full bg-onink text-ink"><Mic className="h-4 w-4" aria-hidden /></span>
            </button>
          </div>
          <Sunburst size={300} className="mx-auto mt-8 hidden @2xl:mt-0 @2xl:block" label="Decorative radial chart">
            <div><p className="font-display text-[44px] font-bold leading-none">5</p><p className="text-[14px] text-ink-mute">suppliers, one contract</p></div>
          </Sunburst>
        </div>
        <div className="mt-8 grid gap-3 @2xl:mt-12 @2xl:grid-cols-3 @2xl:gap-4">
          {cards.map(({ to, t, d, I, who, accent }) => (
            <button key={to} onClick={() => nav(to)} className="group block w-full rounded-[28px] border border-line bg-surface p-5 text-left transition hover:border-ink/30 active:scale-[.99] @2xl:p-7">
              <div className="flex items-start justify-between">
                <span className={cn('grid h-12 w-12 place-items-center rounded-2xl bg-raised', accent)}><I className="h-5 w-5" aria-hidden /></span>
                <span className="grid h-11 w-11 place-items-center rounded-full bg-raised transition group-hover:rotate-45"><ArrowUpRight className="h-5 w-5" aria-hidden /></span>
              </div>
              <p className="mt-6 font-display text-[22px] font-bold @2xl:text-[26px]">{t}</p>
              <p className="mt-1 text-[14px] text-ink-mute">{d}</p>
              <p className="mt-3 text-[12px] font-semibold uppercase tracking-wide text-ink-faint">You are {who}</p>
            </button>
          ))}
        </div>
        <div className="mt-auto flex items-center justify-between pt-8 lg:hidden">
          <button onClick={resetDemo} className="flex min-h-[44px] items-center gap-1.5 text-[14px] font-semibold"><RotateCcw className="h-4 w-4" aria-hidden /> Reset demo</button>
          <a href="/screens" className="flex min-h-[44px] items-center gap-1.5 text-[14px] font-semibold"><LayoutGrid className="h-4 w-4" aria-hidden /> All screens</a>
        </div>
        <p className="pt-4 text-center text-[12px] text-ink-faint">Sample data · No real payments · <a href="/app" className="font-semibold text-ink underline underline-offset-4">Try the live app</a></p>
      </div>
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
        <Route path="/k/shoot" element={<ShootDay />} />
        <Route path="/k/submit" element={<Submit />} />
        <Route path="/b/fund" element={<BrandFund />} />
        <Route path="/b/review" element={<BrandReview />} />
        <Route path="/k/paid" element={<Paid />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </div>
  )
}

type NavItem = { to: string; l: string; I: React.ElementType; match: string[]; exact?: boolean }

function Sidebar() {
  const { s, resetDemo } = useDemo()
  const nav = useNavigate()
  const loc = useLocation()
  const link = (active: boolean) =>
    cn('flex h-11 w-full items-center gap-3 rounded-full px-4 text-[14px] font-semibold transition', active ? 'bg-ink text-onink' : 'text-ink-soft hover:bg-raised')
  const creator: NavItem[] = [
    { to: '/c/brief', l: 'New brief', I: Mic, match: ['/c/brief', '/c/needs', '/c/team', '/c/search', '/c/profile'] },
    { to: '/c', l: 'Your shoots', I: Home, match: ['/c'], exact: true },
    { to: s.funded ? '/c/project' : '/c/offers', l: 'Live shoot', I: FolderKanban, match: ['/c/offers', '/c/contract', '/c/pay', '/c/project', '/c/chat', '/c/review', '/c/rate', '/c/done'] },
  ]
  const crew: NavItem[] = [
    { to: '/k', l: 'Join', I: Video, match: ['/k'], exact: true },
    { to: '/k/inbox', l: 'Requests', I: InboxIcon, match: ['/k/inbox', '/k/offer', '/k/booked', '/k/shoot', '/k/submit', '/k/paid'] },
  ]
  const brand: NavItem[] = [
    { to: '/b/fund', l: 'Fund the shoot', I: Wallet, match: ['/b/fund'] },
    { to: '/b/review', l: 'Approve images', I: Image, match: ['/b/review'] },
  ]
  const isActive = (m: NavItem) => (m.exact ? loc.pathname === m.match[0] : m.match.some((p) => loc.pathname.startsWith(p)))
  const group = (items: NavItem[], label: string) => (
    <nav className="space-y-1" aria-label={label}>
      {items.map((m) => (
        <button key={m.l} onClick={() => nav(m.to)} className={link(isActive(m))} aria-current={isActive(m) ? 'page' : undefined}>
          <m.I className="h-4 w-4" aria-hidden />{m.l}
        </button>
      ))}
    </nav>
  )
  return (
    <aside className="hidden w-[260px] shrink-0 flex-col border-r border-line bg-paper p-5 lg:flex">
      <NavLink to="/" className="flex items-center gap-2.5 px-2">
        <span className="grid h-10 w-10 place-items-center rounded-2xl bg-ink text-onink"><ShieldCheck className="h-5 w-5" aria-hidden /></span>
        <span className="font-display text-[22px] font-extrabold tracking-tight">Crew</span>
      </NavLink>
      <p className="mb-2 mt-8 px-4 text-[11px] font-semibold uppercase tracking-[.14em] text-ink-faint">Buyer · Riya K.</p>
      {group(creator, 'Creator app')}
      <p className="mb-2 mt-6 px-4 text-[11px] font-semibold uppercase tracking-[.14em] text-ink-faint">Supplier · Sameer R.</p>
      {group(crew, 'Supplier app')}
      <p className="mb-2 mt-6 px-4 text-[11px] font-semibold uppercase tracking-[.14em] text-ink-faint">Brand · Lumen Skin</p>
      {group(brand, 'Brand view')}
      <div className="mt-auto space-y-1">
        <a href="/screens" className={link(false)}><LayoutGrid className="h-4 w-4" aria-hidden />All screens</a>
        <button onClick={() => { resetDemo(); nav('/') }} className={link(false)}><RotateCcw className="h-4 w-4" aria-hidden />Reset demo</button>
        <p className="px-4 pt-3 text-[11px] text-ink-faint">Prototype · sample data</p>
      </div>
    </aside>
  )
}

export default function App() {
  return (
    <div className="flex h-[100dvh] bg-paper">
      <Sidebar />
      <div className="min-w-0 flex-1">
        <AppRoutes />
      </div>
    </div>
  )
}

import * as React from 'react'
import { Link, Navigate, Route, Routes, useNavigate, useParams } from 'react-router-dom'
import { Camera, ChevronRight, ClipboardList, LogOut, Phone, SearchX, UserRound } from 'lucide-react'
import { Avatar, Badge, type BadgeStatus, Button, Card, Checkbox, DataRow, EmptyState, Field, Input, Money, Screen, SectionTitle, Stars } from '@/ui'
import { api, ApiError, toIndianMobile, type MatchResult, type Me, type RoleId, type ShootSummary } from './api'

const ROLES: { id: RoleId; label: string }[] = [
  { id: 'studio', label: 'Studio' },
  { id: 'photo', label: 'Photographer' },
  { id: 'mua', label: 'Makeup and hair' },
  { id: 'gear', label: 'Lights and gear' },
  { id: 'assist', label: 'Assistants' },
]
const roleLabel = (id: RoleId) => ROLES.find((r) => r.id === id)?.label ?? id
const rupees = (paise: number) => Math.round(paise / 100)
const STATES: Record<string, { label: string; status: BadgeStatus }> = {
  draft: { label: 'Draft', status: 'neutral' },
  matched: { label: 'Crew matched', status: 'info' },
  contract_sent: { label: 'Contract sent', status: 'warning' },
  signed: { label: 'Signed', status: 'info' },
  funding_requested: { label: 'Waiting for funds', status: 'warning' },
  funded: { label: 'Funded', status: 'success' },
  live: { label: 'Shoot day', status: 'strong' },
  wrapped: { label: 'Wrapped', status: 'info' },
  delivered: { label: 'Images sent', status: 'info' },
  approved: { label: 'Approved', status: 'success' },
  completed: { label: 'Completed', status: 'success' },
  cancelled: { label: 'Cancelled', status: 'danger' },
}
const stateOf = (s: string) => STATES[s] ?? { label: s, status: 'neutral' as const }
const dayLabel = (iso: string) => new Date(`${iso}T00:00:00`).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })
const errorText = (e: unknown) => (e instanceof Error ? e.message : 'Something went wrong. Try again.')

/** Loads the logged-in person; null while loading, 'out' when not logged in. */
function useMe() {
  const [me, setMe] = React.useState<Me | 'out' | null>(null)
  React.useEffect(() => {
    let live = true
    api.get<Me>('/me').then(
      (m) => live && setMe(m),
      (e) => live && setMe(e instanceof ApiError && e.status === 401 ? 'out' : 'out'),
    )
    return () => { live = false }
  }, [])
  return me
}

const agencyOf = (me: Me) => me.orgs.find((o) => o.kind === 'agency')

function Loading() {
  return <div className="grid h-full place-items-center text-body text-ink-mute">Loading…</div>
}

/** Sends each person to the right first screen. */
function Gate() {
  const me = useMe()
  if (!me) return <Loading />
  if (me === 'out') return <Navigate to="/app/login" replace />
  return <Navigate to={agencyOf(me) ? '/app/shoots' : '/app/agency'} replace />
}

interface Demo { code: string; accounts: { phone: string | null; name: string; role: string }[] }

/** A fresh, unused demo number in the +91 98299 range. */
const freshDemoPhone = () => `+9198299${String(Math.floor(Math.random() * 100000)).padStart(5, '0')}`

/** Demo accounts, when the server runs in demo mode; null otherwise. */
function useDemo() {
  const [demo, setDemo] = React.useState<Demo | null>(null)
  React.useEffect(() => { api.get<Demo>('/demo').then(setDemo, () => setDemo(null)) }, [])
  return demo
}

function LogoutButton() {
  const nav = useNavigate()
  return (
    <Button variant="ghost" size="sm" onClick={async () => { await api.post('/auth/logout').catch(() => {}); nav('/app/login', { replace: true }) }}>
      <LogOut className="h-4 w-4" aria-hidden /> Log out
    </Button>
  )
}

function Login() {
  const nav = useNavigate()
  const demo = useDemo()
  const [phone, setPhone] = React.useState('')
  const [code, setCode] = React.useState('')
  const [sentTo, setSentTo] = React.useState<string | null>(null)
  const [busy, setBusy] = React.useState(false)
  const [error, setError] = React.useState<string | null>(null)
  const mobile = toIndianMobile(phone)

  const send = async () => {
    if (!mobile) return setError('Enter a 10-digit Indian mobile number.')
    setBusy(true); setError(null)
    try { await api.post('/auth/otp/start', { phone: mobile }); setSentTo(mobile) } catch (e) { setError(errorText(e)) } finally { setBusy(false) }
  }
  const demoLogin = async (account: string | null) => {
    if (!demo) return
    const phone = account ?? freshDemoPhone()
    setBusy(true); setError(null)
    try {
      await api.post('/auth/otp/start', { phone })
      await api.post('/auth/otp/verify', { phone, code: demo.code })
      nav('/app', { replace: true })
    } catch (e) { setError(errorText(e)) } finally { setBusy(false) }
  }
  const verify = async () => {
    if (!sentTo) return
    setBusy(true); setError(null)
    try { await api.post('/auth/otp/verify', { phone: sentTo, code }); nav('/app', { replace: true }) } catch (e) { setError(errorText(e)) } finally { setBusy(false) }
  }

  return (
    <Screen
      title={sentTo ? 'Enter your code' : 'Log in to Crew'}
      subtitle={sentTo ? `We sent a 6-digit code to ${sentTo.slice(0, 3)} ${sentTo.slice(3, 8)} ${sentTo.slice(8)}.` : 'Use your mobile number. We will text you a code.'}
      footer={{
        primary: sentTo
          ? { label: 'Log in', onClick: verify, loading: busy, disabled: !/^\d{6}$/.test(code) }
          : { label: 'Send code', onClick: send, loading: busy },
        secondary: sentTo ? { label: 'Change number', onClick: () => { setSentTo(null); setCode('') } } : undefined,
      }}
    >
      <form className="flex max-w-prose flex-col gap-5" onSubmit={(e) => { e.preventDefault(); sentTo ? verify() : send() }}>
        {sentTo ? (
          <Field label="6-digit code" error={error ?? undefined}>
            <Input inputMode="numeric" autoComplete="one-time-code" maxLength={6} value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))} />
          </Field>
        ) : (
          <Field label="Mobile number" hint="Indian numbers only for now" error={error ?? undefined}>
            <Input icon={Phone} inputMode="tel" autoComplete="tel-national" placeholder="98200 00000" value={phone} onChange={(e) => setPhone(e.target.value)} />
          </Field>
        )}
      </form>
      {demo && !sentTo && (
        <section className="mt-8 max-w-prose">
          <SectionTitle>Demo accounts</SectionTitle>
          <p className="mt-1 text-caption text-ink-mute">{`Tap to log in. To type a number instead, the code is ${demo.code}.`}</p>
          <ul className="mt-3 grid gap-3">
            {demo.accounts.map((a) => (
              <li key={a.name}>
                <button
                  disabled={busy}
                  onClick={() => demoLogin(a.phone)}
                  className="flex min-h-target w-full items-center gap-4 rounded-lg border border-line bg-surface p-4 text-left transition duration-fast hover:bg-raised disabled:opacity-40"
                >
                  {a.phone === null ? (
                    <span className="grid h-10 w-10 place-items-center rounded-pill bg-raised"><UserRound className="h-5 w-5 text-ink-mute" aria-hidden /></span>
                  ) : <Avatar name={a.name} />}
                  <span className="min-w-0 flex-1">
                    <span className="block text-section font-semibold">{a.name}</span>
                    <span className="block text-caption text-ink-mute">{a.role}</span>
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}
    </Screen>
  )
}

function AgencySetup() {
  const nav = useNavigate()
  const me = useMe()
  const [name, setName] = React.useState('')
  const [email, setEmail] = React.useState('')
  const [budget, setBudget] = React.useState('')
  const [busy, setBusy] = React.useState(false)
  const [error, setError] = React.useState<string | null>(null)
  if (!me) return <Loading />
  if (me === 'out') return <Navigate to="/app/login" replace />
  if (agencyOf(me)) return <Navigate to="/app/shoots" replace />

  const save = async () => {
    setBusy(true); setError(null)
    try {
      await api.post('/agencies', { name, city: 'Mumbai', workEmail: email, typicalBudget: Number(budget) * 100 })
      nav('/app/shoots', { replace: true })
    } catch (e) { setError(errorText(e)) } finally { setBusy(false) }
  }

  return (
    <Screen
      account={<LogoutButton />}
      title="Set up your agency"
      subtitle="Three details, then you can start a brief. Crew runs in Mumbai for now."
      footer={{ primary: { label: 'Continue', onClick: save, loading: busy, disabled: !name || !email || !(Number(budget) > 0) } }}
    >
      <div className="flex max-w-prose flex-col gap-5">
        <Field label="Agency name"><Input value={name} onChange={(e) => setName(e.target.value)} /></Field>
        <Field label="Work email"><Input type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} /></Field>
        <Field label="Typical shoot budget (₹)" hint="Digits only, like 150000" error={error ?? undefined}>
          <Input inputMode="numeric" value={budget} onChange={(e) => setBudget(e.target.value.replace(/\D/g, ''))} />
        </Field>
      </div>
    </Screen>
  )
}

function NewBrief() {
  const nav = useNavigate()
  const me = useMe()
  const [brand, setBrand] = React.useState('')
  const [idea, setIdea] = React.useState('')
  const [date, setDate] = React.useState('')
  const [budget, setBudget] = React.useState('')
  const [need, setNeed] = React.useState<Record<RoleId, boolean>>({ studio: true, photo: true, mua: true, gear: true, assist: true })
  const [busy, setBusy] = React.useState(false)
  const [error, setError] = React.useState<string | null>(null)
  if (!me) return <Loading />
  if (me === 'out') return <Navigate to="/app/login" replace />
  const agency = agencyOf(me)
  if (!agency) return <Navigate to="/app/agency" replace />

  const ready = brand && idea && date && Number(budget) > 0 && Object.values(need).some(Boolean)
  const find = async () => {
    setBusy(true); setError(null)
    try {
      const shoot = await api.post<{ id: string }>('/shoots', {
        agencyId: agency.id, brand, idea, date, city: 'Mumbai', budget: Number(budget) * 100,
        roles: ROLES.map((r) => ({ role: r.id, have: !need[r.id] })),
      })
      await api.post<MatchResult>(`/shoots/${shoot.id}/match`)
      nav(`/app/shoots/${shoot.id}`, { replace: true })
    } catch (e) { setError(errorText(e)) } finally { setBusy(false) }
  }

  return (
    <Screen
      onBack={() => nav('/app/shoots')}
      account={<LogoutButton />}
      title="New brief"
      subtitle="Tell us the shoot. We match a crew that is free on the date and fits the budget."
      footer={{ primary: { label: 'Find my crew', onClick: find, loading: busy, disabled: !ready }, note: error ?? undefined }}
    >
      <div className="grid max-w-prose gap-5">
        <Field label="Brand"><Input value={brand} onChange={(e) => setBrand(e.target.value)} /></Field>
        <Field label="What is the shoot?" hint="Looks, number of images, usage"><Input value={idea} onChange={(e) => setIdea(e.target.value)} /></Field>
        <div className="grid gap-5 @2xl:grid-cols-2">
          <Field label="Shoot date"><Input type="date" value={date} onChange={(e) => setDate(e.target.value)} /></Field>
          <Field label="Budget (₹)" hint="Everything the brand pays, tax included"><Input inputMode="numeric" value={budget} onChange={(e) => setBudget(e.target.value.replace(/\D/g, ''))} /></Field>
        </div>
        <fieldset>
          <legend className="text-label font-semibold">Roles to match</legend>
          <p className="mt-1 text-caption text-ink-mute">Untick a role you already have. It gets no match and adds nothing to the total.</p>
          <div className="mt-2 grid @2xl:grid-cols-2">
            {ROLES.map((r) => (
              <Checkbox key={r.id} label={r.label} checked={need[r.id]} onChange={(v) => setNeed((n) => ({ ...n, [r.id]: v }))} />
            ))}
          </div>
        </fieldset>
      </div>
    </Screen>
  )
}

function Crew({ result, onBack }: { result: MatchResult; onBack: () => void }) {
  const picked = result.picks.filter((p) => p.supplier)
  const budget = result.budget
  return (
    <Screen
      label={stateOf(result.state).label}
      title={result.brand}
      subtitle={`${result.idea} · ${dayLabel(result.date)}. Everyone below is verified and free on the date.`}
      onBack={onBack}
      footer={{
        total: { label: 'Brand pays', amount: <Money value={rupees(result.total)} size="amount" /> },
        primary: { label: 'Send contract', onClick: () => {}, disabled: true },
        note: 'Contracts come in the next release.',
      }}
    >
      {picked.length === 0 ? (
        <EmptyState icon={SearchX} title="No one is free" body="No supplier is free on that date. Try another date." />
      ) : (
        <div className="grid gap-6">
          <div className="flex flex-wrap items-center gap-2">
            {result.gap > 0
              ? <Badge status="warning">{`₹${rupees(result.gap).toLocaleString('en-IN')} over budget`}</Badge>
              : <Badge status="success">Within budget</Badge>}
            <span className="text-caption text-ink-mute">Budget <Money value={rupees(budget)} /></span>
          </div>
          <ul className="grid gap-3 @2xl:grid-cols-2">
            {result.picks.map((p) => (
              <Card as="li" key={p.role} className="flex items-center gap-4 p-4">
                {p.supplier ? (
                  <>
                    <Avatar name={p.supplier.name} />
                    <div className="min-w-0 flex-1">
                      <p className="text-caption font-semibold uppercase text-ink-mute">{roleLabel(p.role)}</p>
                      <p className="truncate text-section font-semibold">{p.supplier.name}</p>
                      <Stars value={p.supplier.rating} count={p.supplier.jobs} />
                    </div>
                    <Money value={rupees(p.supplier.fee)} note="day rate" />
                  </>
                ) : (
                  <>
                    <span className="grid h-10 w-10 place-items-center rounded-pill bg-raised"><Camera className="h-5 w-5 text-ink-mute" aria-hidden /></span>
                    <div><p className="text-caption font-semibold uppercase text-ink-mute">{roleLabel(p.role)}</p><p className="text-body text-ink-mute">You have this covered</p></div>
                  </>
                )}
              </Card>
            ))}
          </ul>
          <section>
            <SectionTitle>What the brand pays</SectionTitle>
            <Card className="mt-3 p-4">
              <DataRow label="Crew fees, GST and Crew's 5% fee" value={<Money value={rupees(result.total)} />} total />
            </Card>
          </section>
        </div>
      )}
    </Screen>
  )
}

function Shoots() {
  const nav = useNavigate()
  const me = useMe()
  const [list, setList] = React.useState<ShootSummary[] | null>(null)
  React.useEffect(() => { api.get<ShootSummary[]>('/shoots').then(setList, () => setList([])) }, [])
  if (!me) return <Loading />
  if (me === 'out') return <Navigate to="/app/login" replace />
  const agency = agencyOf(me)
  if (!agency) return <Navigate to="/app/agency" replace />

  return (
    <Screen
      label={agency.name}
      account={<LogoutButton />}
      title="Your shoots"
      subtitle="Every brief, its crew and what the brand pays."
      footer={{ primary: { label: 'New brief', onClick: () => nav('/app/brief') } }}
    >
      {!list ? <Loading /> : list.length === 0 ? (
        <EmptyState icon={ClipboardList} title="No shoots yet" body="Start a brief and Crew matches a crew that fits the budget." />
      ) : (
        <ul className="grid grid-cols-1 gap-3">
          {list.map((s) => {
            const st = stateOf(s.state)
            return (
              <li key={s.id} className="min-w-0">
                <Link to={`/app/shoots/${s.id}`} className="flex w-full min-w-0 items-center gap-4 rounded-lg border border-line bg-surface p-4 transition duration-fast hover:bg-raised">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-section font-semibold">{s.brand}</span>
                      <Badge status={st.status}>{st.label}</Badge>
                    </div>
                    <p className="mt-1 truncate text-body text-ink-mute">{s.idea}</p>
                    <p className="mt-1 text-caption text-ink-mute">{dayLabel(s.date)}{s.crew ? ` · ${s.crew} in crew` : ''}</p>
                  </div>
                  <div className="text-right">
                    {s.total ? <Money value={rupees(s.total)} note="brand pays" /> : <span className="text-caption text-ink-mute">No crew yet</span>}
                  </div>
                  <ChevronRight className="h-5 w-5 shrink-0 text-ink-mute" aria-hidden />
                </Link>
              </li>
            )
          })}
        </ul>
      )}
    </Screen>
  )
}

function ShootDetail() {
  const nav = useNavigate()
  const { id } = useParams()
  const [view, setView] = React.useState<MatchResult | 'missing' | null>(null)
  const [busy, setBusy] = React.useState(false)
  const [error, setError] = React.useState<string | null>(null)
  React.useEffect(() => {
    api.get<MatchResult>(`/shoots/${id}`).then(setView, (e) => (e instanceof ApiError && e.status === 401 ? nav('/app/login', { replace: true }) : setView('missing')))
  }, [id, nav])
  const back = () => nav('/app/shoots')
  if (!view) return <Loading />
  if (view === 'missing') return <Screen title="Shoot not found" onBack={back}><EmptyState icon={SearchX} title="This shoot is not in your agency" /></Screen>
  if (view.state !== 'draft') return <Crew result={view} onBack={back} />

  const find = async () => {
    setBusy(true); setError(null)
    try { setView(await api.post<MatchResult>(`/shoots/${view.id}/match`)) } catch (e) { setError(errorText(e)) } finally { setBusy(false) }
  }
  return (
    <Screen
      label="Draft"
      title={view.brand}
      subtitle={`${view.idea} · ${dayLabel(view.date)}`}
      onBack={back}
      footer={{ primary: { label: 'Find my crew', onClick: find, loading: busy }, note: error ?? undefined }}
    >
      <Card className="max-w-prose p-4">
        <DataRow label="Budget" value={<Money value={rupees(view.budget)} />} />
        <DataRow label="Roles" value={view.picks.map((p) => roleLabel(p.role)).join(', ')} />
      </Card>
    </Screen>
  )
}

export function LiveRoutes() {
  return (
    <Routes>
      <Route path="/app" element={<Gate />} />
      <Route path="/app/login" element={<Login />} />
      <Route path="/app/agency" element={<AgencySetup />} />
      <Route path="/app/brief" element={<NewBrief />} />
      <Route path="/app/shoots" element={<Shoots />} />
      <Route path="/app/shoots/:id" element={<ShootDetail />} />
      <Route path="/app/*" element={<Navigate to="/app" replace />} />
    </Routes>
  )
}

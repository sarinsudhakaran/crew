import * as React from 'react'
import { Link, Navigate, useNavigate, useParams } from 'react-router-dom'
import { Camera, ChevronRight, ClipboardList, SearchX } from 'lucide-react'
import { Avatar, Badge, Button, Card, Checkbox, DataRow, EmptyState, Field, Input, Money, Screen, SectionTitle, Stars } from '@/ui'
import { api, ApiError, type MatchResult, type RoleId, type ShootSummary } from './api'
import { agencyOf, dayLabel, errorText, Loading, LogoutButton, roleLabel, ROLES, rupees, stateOf, useMe } from './common'

export function NewBrief() {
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

const LINE_BADGE = {
  signed: { label: 'Signed', status: 'success' as const },
  pending: { label: 'Waiting to sign', status: 'warning' as const },
  declined: { label: 'Declined', status: 'danger' as const },
}

function Crew({ result, onBack, onChange }: { result: MatchResult; onBack: () => void; onChange: (v: MatchResult) => void }) {
  const picked = result.picks.filter((p) => p.supplier)
  const budget = result.budget
  const [busy, setBusy] = React.useState(false)
  const [error, setError] = React.useState<string | null>(null)
  const lines = result.lines ?? []
  const active = lines.filter((l) => l.status !== 'declined')
  const signed = active.filter((l) => l.status === 'signed').length
  const open = result.picks.filter((p) => !p.supplier && lines.some((l) => l.role === p.role && l.status === 'declined'))
  const run = async (path: string, body?: unknown) => {
    setBusy(true); setError(null)
    try { onChange(await api.post<MatchResult>(path, body)) } catch (e) { setError(errorText(e)) } finally { setBusy(false) }
  }
  const footerAction =
    result.state === 'matched'
      ? { label: 'Send contract', onClick: () => run(`/shoots/${result.id}/contract`), loading: busy, disabled: result.gap > 0 }
      : result.state === 'contract_sent'
        ? { label: 'Request funding', onClick: () => {}, disabled: true }
        : { label: 'Request funding', onClick: () => {}, disabled: true }
  const footerNote =
    error ?? (result.state === 'matched' ? (result.gap > 0 ? 'Over budget: change the brief before sending the contract.' : 'One contract goes to every supplier to sign.')
      : result.state === 'contract_sent' ? `${signed} of ${active.length} signed${open.length ? ` · ${open.length} to replace` : ''}`
      : 'Everyone has signed.')
  return (
    <Screen
      label={stateOf(result.state).label}
      title={result.brand}
      subtitle={`${result.idea} · ${dayLabel(result.date)}. Everyone below is verified and free on the date.`}
      onBack={onBack}
      footer={{
        total: { label: 'Brand pays', amount: <Money value={rupees(result.total)} size="amount" /> },
        primary: footerAction,
        note: footerNote,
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
          {lines.length > 0 && (
            <section>
              <SectionTitle>Contract</SectionTitle>
              <Card className="mt-3 divide-y divide-line">
                {lines.map((l) => (
                  <div key={l.id} className="flex flex-wrap items-center gap-3 p-4">
                    <div className="min-w-0 flex-1">
                      <p className="text-caption font-semibold uppercase text-ink-mute">{roleLabel(l.role)}</p>
                      <p className="text-body font-semibold">{l.supplier}</p>
                    </div>
                    <Badge status={LINE_BADGE[l.status].status}>{LINE_BADGE[l.status].label}</Badge>
                  </div>
                ))}
              </Card>
              {open.map((p) => (
                <Button key={p.role} variant="outline" className="mt-3" loading={busy} onClick={() => run(`/shoots/${result.id}/replace`, { role: p.role })}>
                  {`Find a replacement ${roleLabel(p.role).toLowerCase()}`}
                </Button>
              ))}
            </section>
          )}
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

export function Shoots() {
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

export function ShootDetail() {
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
  if (view.state !== 'draft') return <Crew result={view} onBack={back} onChange={setView} />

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


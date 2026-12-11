import * as React from 'react'
import { Link, Navigate, useNavigate, useParams } from 'react-router-dom'
import { Camera, ChevronRight, ClipboardList, SearchX } from 'lucide-react'
import { Avatar, Badge, Button, Card, Checkbox, DataRow, EmptyState, Field, Input, Money, Screen, SectionTitle, Stars } from '@/ui'
import { api, ApiError, type MatchResult, type RoleId, type ShootSummary, type TimelineEvent } from './api'
import { agencyOf, dayLabel, errorText, InboxButton, Loading, LogoutButton, roleLabel, ROLES, rupees, stateOf, useMe } from './common'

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
  const nav = useNavigate()
  const go = (sub: string) => nav(`/app/shoots/${result.id}/${sub}`)
  const brandUrl = result.brandLink ? `${window.location.origin}${result.brandLink}` : ''
  const received = result.escrow?.received ?? 0
  const checkedIn = active.filter((l) => l.share?.checkedInAt).length
  const cancellable = ['matched', 'contract_sent', 'signed', 'funding_requested', 'funded'].includes(result.state)
  const cancelAction = cancellable ? { label: 'Cancel shoot', onClick: () => go('cancel'), danger: true } : undefined
  const [copied, setCopied] = React.useState(false)
  const copyLink = async () => { await navigator.clipboard?.writeText(brandUrl); setCopied(true) }
  const byState: Record<string, { primary?: { label: string; onClick: () => void; loading?: boolean; disabled?: boolean }; note: string }> = {
    matched: { primary: { label: 'Send contract', onClick: () => run(`/shoots/${result.id}/contract`), loading: busy, disabled: result.gap > 0 }, note: result.gap > 0 ? 'Over budget: change the brief before sending the contract.' : 'One contract goes to every supplier to sign.' },
    contract_sent: { primary: { label: 'Request funding', onClick: () => {}, disabled: true }, note: `${signed} of ${active.length} signed${open.length ? ` · ${open.length} to replace` : ''}` },
    signed: { primary: { label: 'Request funding from the brand', onClick: () => run(`/shoots/${result.id}/funding`), loading: busy }, note: 'Everyone has signed. Crew makes a payment link for the brand.' },
    funding_requested: { primary: { label: copied ? 'Link copied' : 'Copy the brand link', onClick: copyLink }, note: `₹${rupees(received).toLocaleString('en-IN')} of ₹${rupees(result.contractTotal ?? result.total).toLocaleString('en-IN')} received. Send the link to the brand.` },
    funded: { primary: { label: 'Start shoot day', onClick: () => run(`/shoots/${result.id}/start`), loading: busy }, note: 'Funded. Every supplier’s pay is secured in escrow.' },
    live: { primary: { label: 'Wrap the shoot', onClick: () => run(`/shoots/${result.id}/wrap`), loading: busy }, note: `${checkedIn} of ${active.length} checked in. Anyone not checked in at wrap is refunded to the brand.` },
    wrapped: { note: 'Wrapped. Waiting for the photographer to send the images.' },
    delivered: { note: result.delivery?.changeNote ? 'The brand asked for changes. The photographer is on it.' : 'Images sent. Waiting for the brand to approve (auto-approves in 3 days).' },
    approved: { note: 'Approved. Crew ops is releasing the payouts.' },
    completed: { primary: { label: 'Rebook this crew', onClick: () => go('rebook') }, note: 'Every supplier is paid.' },
    cancelled: { note: 'Cancelled.' },
  }
  const now = byState[result.state] ?? { note: '' }
  const footerAction = now.primary
  const footerNote = error ?? now.note
  return (
    <Screen
      label={stateOf(result.state).label}
      title={result.brand}
      subtitle={`${result.idea} · ${dayLabel(result.date)}. Everyone below is verified and free on the date.`}
      onBack={onBack}
      footer={{
        total: { label: 'Brand pays', amount: <Money value={rupees(result.total)} size="amount" /> },
        primary: footerAction,
        secondary: cancelAction,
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
                    {l.share ? <ShareBadge state={l.share.state} checkedIn={!!l.share.checkedInAt} live={result.state === 'live'} /> : <Badge status={LINE_BADGE[l.status].status}>{LINE_BADGE[l.status].label}</Badge>}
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
              <DataRow label="Crew fees, GST and Crew's 5% fee" value={<Money value={rupees(result.contractTotal ?? result.total)} />} total />
              {result.escrow && <DataRow label="Received in escrow" value={<Money value={rupees(result.escrow.received)} />} />}
              {result.escrow && result.escrow.refunded > 0 && <DataRow label="Refunded to the brand" value={<Money value={rupees(result.escrow.refunded)} />} />}
              {result.fundingMode === 'credit' && <DataRow label="Funding" value="Pay later (NBFC)" />}
            </Card>
            {result.brandLink && (
              <div className="mt-3 flex flex-wrap gap-3">
                <Link className="text-button font-semibold underline underline-offset-4" to={result.brandLink}>Open the brand page</Link>
                <Link className="text-button font-semibold underline underline-offset-4" to={`/app/shoots/${result.id}/invoice`}>Crew fee invoice</Link>
              </div>
            )}
          </section>
          {result.dispute && <Badge status="danger">{`Dispute open (${result.dispute.by}): ${result.dispute.reason}. Payouts are on hold until Crew ops decides.`}</Badge>}
          {result.delivery && (
            <section>
              <SectionTitle>Images</SectionTitle>
              <Card className="mt-3 p-4">
                <DataRow label="Sent" value={`${result.delivery.count} images`} />
                <DataRow label="Change rounds used" value={`${result.delivery.changeRounds} of 2`} />
                <a className="mt-2 inline-block text-button font-semibold underline underline-offset-4" href={result.delivery.link} target="_blank" rel="noreferrer">Open the images</a>
              </Card>
            </section>
          )}
          {result.state === 'completed' && <RateCrew result={result} onDone={onChange} />}
          {result.timeline && result.timeline.length > 0 && <Timeline events={result.timeline} />}
        </div>
      )}
    </Screen>
  )
}

const SHARE: Record<string, { label: string; status: 'success' | 'warning' | 'info' | 'neutral' | 'danger' }> = {
  pending: { label: 'Signed', status: 'success' },
  secured: { label: 'Pay secured', status: 'success' },
  queued: { label: 'Payout queued', status: 'info' },
  approved: { label: 'Payout approved', status: 'info' },
  paying: { label: 'Paying', status: 'info' },
  paid: { label: 'Paid', status: 'success' },
  refunded: { label: 'Refunded', status: 'neutral' },
  held: { label: 'On hold', status: 'danger' },
}

function ShareBadge({ state, checkedIn, live }: { state: string; checkedIn: boolean; live: boolean }) {
  if (live) return <Badge status={checkedIn ? 'success' : 'warning'}>{checkedIn ? 'Checked in' : 'Not checked in'}</Badge>
  const s = SHARE[state] ?? { label: state, status: 'neutral' as const }
  return <Badge status={s.status}>{s.label}</Badge>
}

function Timeline({ events }: { events: TimelineEvent[] }) {
  return (
    <section>
      <SectionTitle>Timeline</SectionTitle>
      <ol className="mt-3 grid gap-3 border-l border-line pl-4">
        {[...events].reverse().map((e, i) => (
          <li key={i} className="min-w-0">
            <p className="text-body">{e.text}</p>
            <p className="text-caption text-ink-mute">{`${e.actor} · ${new Date(e.at).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' })}`}</p>
          </li>
        ))}
      </ol>
    </section>
  )
}

function RateCrew({ result, onDone }: { result: MatchResult; onDone: (v: MatchResult) => void }) {
  const lines = (result.lines ?? []).filter((l) => l.status === 'signed')
  const rated = result.timeline?.some((e) => e.kind === 'rated')
  const [stars, setStars] = React.useState<Record<string, number>>({})
  const [busy, setBusy] = React.useState(false)
  if (rated) return <Badge status="success">You rated this crew. Thank you.</Badge>
  const save = async () => {
    setBusy(true)
    try { onDone(await api.post<MatchResult>(`/shoots/${result.id}/ratings`, { ratings: lines.map((l) => ({ lineId: l.id, stars: stars[l.id] ?? 5 })) })) } finally { setBusy(false) }
  }
  return (
    <section>
      <SectionTitle>Rate your crew</SectionTitle>
      <Card className="mt-3 divide-y divide-line">
        {lines.map((l) => (
          <div key={l.id} className="flex flex-wrap items-center justify-between gap-3 p-4">
            <span className="text-body font-semibold">{l.supplier}</span>
            <div className="flex gap-1" role="radiogroup" aria-label={`Stars for ${l.supplier}`}>
              {[1, 2, 3, 4, 5].map((n) => (
                <button key={n} role="radio" aria-checked={(stars[l.id] ?? 5) === n} aria-label={`${n} stars`} onClick={() => setStars({ ...stars, [l.id]: n })}
                  className={`grid h-target w-target place-items-center rounded-pill text-section ${(stars[l.id] ?? 5) >= n ? 'text-warning' : 'text-line'}`}>★</button>
              ))}
            </div>
          </div>
        ))}
      </Card>
      <Button className="mt-3" variant="outline" loading={busy} onClick={save}>Save ratings</Button>
    </section>
  )
}

export function CancelShoot() {
  const nav = useNavigate()
  const { id } = useParams()
  const [p, setP] = React.useState<{ hoursBeforeCall: number; lateCancellation: boolean; funded: boolean; refund: number; crewKeeps: number; suppliers: { role: RoleId; amount: number }[] } | null>(null)
  const [reason, setReason] = React.useState('')
  const [busy, setBusy] = React.useState(false)
  const [error, setError] = React.useState<string | null>(null)
  React.useEffect(() => { api.get<typeof p>(`/shoots/${id}/cancel`).then(setP, (e) => setError(errorText(e))) }, [id])
  if (!p) return <Loading />
  const go = async () => {
    setBusy(true); setError(null)
    try { await api.post(`/shoots/${id}/cancel`, { reason }); nav(`/app/shoots/${id}`, { replace: true }) } catch (e) { setError(errorText(e)) } finally { setBusy(false) }
  }
  return (
    <Screen
      onBack={() => nav(-1)}
      title="Cancel this shoot?"
      subtitle={!p.funded ? 'Nothing is funded yet, so no money moves. Every supplier is told.' : p.lateCancellation ? `Inside 72 hours of call time (${p.hoursBeforeCall} hours left): each supplier gets half their fee.` : `${p.hoursBeforeCall} hours before call time: the brand gets a full refund.`}
      footer={{ primary: { label: 'Cancel the shoot', onClick: go, loading: busy, disabled: reason.trim().length < 3 }, note: error ?? 'This cannot be undone.' }}
    >
      <div className="grid max-w-prose gap-6">
        {p.funded && (
          <Card className="p-4">
            {p.suppliers.filter((s) => s.amount > 0).map((s) => <DataRow key={s.role} label={`${roleLabel(s.role)} gets`} value={<Money value={rupees(s.amount)} />} />)}
            {p.crewKeeps > 0 && <DataRow label="Crew keeps its fee" value={<Money value={rupees(p.crewKeeps)} />} />}
            <DataRow label="Refund to the brand" value={<Money value={rupees(p.refund)} />} total />
          </Card>
        )}
        <Field label="Why are you cancelling?" hint="Suppliers see this"><Input value={reason} onChange={(e) => setReason(e.target.value)} /></Field>
      </div>
    </Screen>
  )
}

export function Rebook() {
  const nav = useNavigate()
  const { id } = useParams()
  const [date, setDate] = React.useState('')
  const [busy, setBusy] = React.useState(false)
  const [error, setError] = React.useState<string | null>(null)
  const go = async () => {
    setBusy(true); setError(null)
    try { const v = await api.post<MatchResult>(`/shoots/${id}/rebook`, { date }); nav(`/app/shoots/${v.id}`, { replace: true }) } catch (e) { setError(errorText(e)) } finally { setBusy(false) }
  }
  return (
    <Screen onBack={() => nav(-1)} title="Rebook this crew" subtitle="Same brief and the same people. Anyone busy on the new date is swapped for the best free match."
      footer={{ primary: { label: 'Rebook', onClick: go, loading: busy, disabled: !date }, note: error ?? undefined }}>
      <Field className="max-w-prose" label="New shoot date"><Input type="date" value={date} onChange={(e) => setDate(e.target.value)} /></Field>
    </Screen>
  )
}

export function Invoice() {
  const nav = useNavigate()
  const { id } = useParams()
  const [inv, setInv] = React.useState<{ number: string; date: string; billTo: string; agency: string; shoot: string; sac: string; platformFee: number; platformGst: number; total: number; note: string } | null>(null)
  React.useEffect(() => { api.get<typeof inv>(`/shoots/${id}/invoice`).then(setInv) }, [id])
  if (!inv) return <Loading />
  return (
    <Screen onBack={() => nav(-1)} title="Tax invoice" subtitle={`${inv.number} · ${inv.date}`} footer={{ primary: { label: 'Print or save as PDF', onClick: () => window.print() } }}>
      <Card className="max-w-prose p-4">
        <DataRow label="From" value="Crew (platform)" />
        <DataRow label="Bill to" value={inv.billTo} />
        <DataRow label="Booked by" value={inv.agency} />
        <DataRow label="Shoot" value={inv.shoot} />
        <DataRow label={`Platform fee (SAC ${inv.sac})`} value={<Money value={rupees(inv.platformFee)} />} />
        <DataRow label="GST 18%" value={<Money value={rupees(inv.platformGst)} />} />
        <DataRow label="Total" value={<Money value={rupees(inv.total)} />} total />
        <p className="mt-3 text-caption text-ink-mute">{inv.note}</p>
      </Card>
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
      account={<><InboxButton /><LogoutButton /></>}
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


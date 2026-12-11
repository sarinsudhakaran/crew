import * as React from 'react'
import { Link, Navigate, useNavigate, useParams } from 'react-router-dom'
import { ChevronRight, ExternalLink, Inbox as InboxIcon } from 'lucide-react'
import { Badge, Button, Card, DataRow, EmptyState, Money, Screen, SectionTitle } from '@/ui'
import { api, type MatchResult, type ReleaseItem, type RoleId } from './api'
import { dayLabel, errorText, InboxButton, Loading, LogoutButton, roleLabel, rupees, stateOf, useMe } from './common'

const TRIGGER: Record<string, string> = { wrap: 'Checked in, shoot wrapped', approval: 'Brand approved the images', auto_approval: 'Auto-approved after 3 days', cancellation: 'Late cancellation: half fee' }

/** Crew ops: release queue, failed payouts, profiles to review, every shoot. */
export function OpsHome() {
  const me = useMe()
  const [queue, setQueue] = React.useState<ReleaseItem[] | null>(null)
  const [review, setReview] = React.useState<{ id: string; name: string; role: RoleId; fee: number; gstRegistered: boolean; kyc: string | null }[]>([])
  const [shootList, setShootList] = React.useState<{ id: string; brand: string; date: string; state: string; agency: string; total: number | null }[]>([])
  const [disputes, setDisputes] = React.useState<{ shootId: string; brand: string; agency: string; date: string; by: string; reason: string; deliveryLink: string | null }[]>([])
  const [busy, setBusy] = React.useState<string | null>(null)
  const [error, setError] = React.useState<string | null>(null)
  const load = React.useCallback(async () => {
    const [q, r, s, d] = await Promise.all([api.get<ReleaseItem[]>('/ops/releases'), api.get<typeof review>('/ops/suppliers'), api.get<typeof shootList>('/ops/shoots'), api.get<typeof disputes>('/ops/disputes')])
    setQueue(q); setReview(r); setShootList(s); setDisputes(d)
  }, [])
  React.useEffect(() => { if (me && me !== 'out' && me.staff) load().catch((e) => setError(errorText(e))) }, [me, load])
  if (!me) return <Loading />
  if (me === 'out') return <Navigate to="/app/login" replace />
  if (!me.staff) return <Navigate to="/app" replace />
  if (!queue) return <Loading />

  const act = async (key: string, path: string, body?: unknown) => {
    setBusy(key); setError(null)
    try { await api.post(path, body); await load() } catch (e) { setError(errorText(e)) } finally { setBusy(null) }
  }
  const shares = queue.filter((q): q is Extract<ReleaseItem, { kind: 'share' }> => q.kind === 'share')
  const failed = queue.filter((q): q is Extract<ReleaseItem, { kind: 'failed_payout' }> => q.kind === 'failed_payout')

  return (
    <Screen label="Crew ops" account={<><InboxButton /><LogoutButton /></>} title="Releases" subtitle="Approve each payout against its evidence. Money leaves escrow only from here.">
      <div className="grid gap-8">
        {error && <Badge status="danger">{error}</Badge>}
        {disputes.length > 0 && (
          <section>
            <SectionTitle>{`Open disputes (${disputes.length})`}</SectionTitle>
            <ul className="mt-3 grid gap-3">
              {disputes.map((d) => (
                <Card as="li" key={d.shootId} className="p-4">
                  <p className="text-section font-semibold">{`${d.brand} · ${d.agency}`}</p>
                  <p className="mt-1 text-body">{`${d.by}: “${d.reason}”`}</p>
                  <div className="mt-2 flex flex-wrap gap-3 text-button font-semibold">
                    <Link className="underline underline-offset-4" to={`/app/ops/shoots/${d.shootId}`}>Audit log</Link>
                    {d.deliveryLink && <a className="underline underline-offset-4" href={d.deliveryLink} target="_blank" rel="noreferrer">Images</a>}
                  </div>
                  <div className="mt-3 flex flex-wrap gap-2">
                    <Button loading={busy === d.shootId} onClick={() => act(d.shootId, `/ops/shoots/${d.shootId}/resolve`, { outcome: 'release', note: 'Work matches the contract' })}>Pay as agreed</Button>
                    <Button variant="outline" loading={busy === `${d.shootId}r`} onClick={() => act(`${d.shootId}r`, `/ops/shoots/${d.shootId}/resolve`, { outcome: 'refund_photo', note: 'Decided for the brand' })}>Refund the photographer’s share</Button>
                  </div>
                </Card>
              ))}
            </ul>
          </section>
        )}
        <section>
          <SectionTitle>{`Waiting for release (${shares.length})`}</SectionTitle>
          {shares.length === 0 ? <EmptyState icon={InboxIcon} title="Queue is clear" body="New payouts appear here when a shoot wraps or the brand approves." /> : (
            <ul className="mt-3 grid gap-3 @2xl:grid-cols-2">
              {shares.map((q) => (
                <Card as="li" key={q.id} className="p-4">
                  <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                    <span className="text-section font-semibold">{q.supplier}</span>
                    {q.state === 'held' ? <Badge status="danger">On hold</Badge> : <Badge status="info">{roleLabel(q.role)}</Badge>}
                  </div>
                  <DataRow label="Shoot" value={<Link className="underline underline-offset-4" to={`/app/ops/shoots/${q.shootId}`}>{`${q.brand} · ${dayLabel(q.date)}`}</Link>} />
                  <DataRow label="Why now" value={TRIGGER[q.trigger] ?? q.trigger} />
                  <DataRow label="Checked in" value={q.evidence.checkedInAt ? new Date(q.evidence.checkedInAt).toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' }) : q.trigger === 'cancellation' ? 'n/a' : 'No'} />
                  {q.evidence.deliveryLink && <DataRow label="Images" value={<a className="inline-flex items-center gap-1 underline underline-offset-4" href={q.evidence.deliveryLink} target="_blank" rel="noreferrer">Open <ExternalLink className="h-4 w-4" aria-hidden /></a>} />}
                  <DataRow label="Release" value={<Money value={rupees(q.fee + q.gst)} />} total />
                  {q.holdReason && <p className="mt-2 text-caption text-danger">{`Held: ${q.holdReason}`}</p>}
                  <div className="mt-3 flex flex-wrap gap-2">
                    {q.state === 'queued' ? (
                      <>
                        <Button loading={busy === q.id} onClick={() => act(q.id, `/ops/shares/${q.id}/approve`)}>{`Approve ₹${rupees(q.fee + q.gst).toLocaleString('en-IN')}`}</Button>
                        <Button variant="outline" onClick={() => act(`${q.id}h`, `/ops/shares/${q.id}/hold`, { reason: 'Ops review' })}>Hold</Button>
                      </>
                    ) : <Button variant="outline" loading={busy === q.id} onClick={() => act(q.id, `/ops/shares/${q.id}/release-hold`)}>Release hold</Button>}
                  </div>
                </Card>
              ))}
            </ul>
          )}
        </section>
        {failed.length > 0 && (
          <section>
            <SectionTitle>Failed payouts</SectionTitle>
            <ul className="mt-3 grid gap-3">
              {failed.map((f) => (
                <Card as="li" key={f.id} className="flex flex-wrap items-center gap-3 p-4">
                  <div className="min-w-0 flex-1"><p className="text-body font-semibold">{`${f.supplier} · ${f.brand}`}</p><p className="text-caption text-ink-mute">Bank rejected the account. Money is still in escrow. Retry after the supplier updates their bank.</p></div>
                  <Money value={rupees(f.net)} />
                  <Button variant="outline" loading={busy === f.id} onClick={() => act(f.id, `/ops/payouts/${f.id}/retry`)}>Retry</Button>
                </Card>
              ))}
            </ul>
          </section>
        )}
        <section>
          <SectionTitle>{`Profiles to review (${review.length})`}</SectionTitle>
          {review.length === 0 ? <p className="mt-2 text-body text-ink-mute">No new profiles.</p> : (
            <ul className="mt-3 grid gap-3">
              {review.map((r) => (
                <Card as="li" key={r.id} className="flex flex-wrap items-center gap-3 p-4">
                  <div className="min-w-0 flex-1"><p className="text-body font-semibold">{r.name}</p><p className="text-caption text-ink-mute">{`${roleLabel(r.role)} · ₹${rupees(r.fee).toLocaleString('en-IN')} a day · ${r.gstRegistered ? 'GSTIN' : 'No GSTIN'} · PAN and bank: ${r.kyc ?? 'not yet'}`}</p></div>
                  <Button loading={busy === r.id} onClick={() => act(r.id, `/ops/suppliers/${r.id}/approve`)}>Approve profile</Button>
                </Card>
              ))}
            </ul>
          )}
        </section>
        <section>
          <SectionTitle>All shoots</SectionTitle>
          <ul className="mt-3 grid gap-2">
            {shootList.map((s) => (
              <li key={s.id} className="min-w-0">
                <Link to={`/app/ops/shoots/${s.id}`} className="flex w-full min-w-0 items-center gap-3 rounded-lg border border-line bg-surface p-3 hover:bg-raised">
                  <div className="min-w-0 flex-1"><p className="truncate text-body font-semibold">{`${s.brand} · ${s.agency}`}</p><p className="text-caption text-ink-mute">{dayLabel(s.date)}</p></div>
                  <Badge status={stateOf(s.state).status}>{stateOf(s.state).label}</Badge>
                  <ChevronRight className="h-5 w-5 shrink-0 text-ink-mute" aria-hidden />
                </Link>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </Screen>
  )
}

export function OpsShoot() {
  const nav = useNavigate()
  const { id } = useParams()
  const [v, setV] = React.useState<MatchResult | null>(null)
  React.useEffect(() => { api.get<MatchResult>(`/ops/shoots/${id}`).then(setV) }, [id])
  if (!v) return <Loading />
  return (
    <Screen onBack={() => nav('/app/ops')} label="Crew ops" title={v.brand} subtitle={`${v.idea} · ${dayLabel(v.date)}`}>
      <div className="grid max-w-prose gap-6">
        <Badge status={stateOf(v.state).status}>{stateOf(v.state).label}</Badge>
        <Card className="p-4">
          {(v.lines ?? []).map((l) => <DataRow key={l.id} label={`${roleLabel(l.role)} · ${l.supplier}`} value={l.share?.state ?? l.status} />)}
          {v.escrow && <DataRow label="Escrow received" value={<Money value={rupees(v.escrow.received)} />} />}
          {v.escrow && <DataRow label="Refunded" value={<Money value={rupees(v.escrow.refunded)} />} />}
        </Card>
        <section>
          <SectionTitle>Audit log</SectionTitle>
          <ol className="mt-3 grid gap-3 border-l border-line pl-4">
            {(v.timeline ?? []).map((e, i) => (
              <li key={i}><p className="text-body">{e.text}</p><p className="text-caption text-ink-mute">{`${e.actor} · ${new Date(e.at).toLocaleString('en-IN')}`}</p></li>
            ))}
          </ol>
        </section>
      </div>
    </Screen>
  )
}

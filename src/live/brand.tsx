import * as React from 'react'
import { useParams } from 'react-router-dom'
import { Copy, ExternalLink, Landmark, ShieldCheck } from 'lucide-react'
import { Badge, Button, Card, Checkbox, ChoiceGroup, DataRow, EmptyState, Field, Input, Money, Screen, SectionTitle, Textarea } from '@/ui'
import { api, type BrandView, type CreditOffer } from './api'
import { dayLabel, errorText, Loading, roleLabel, rupees, stateOf } from './common'

const inr = (paise: number) => `₹${rupees(paise).toLocaleString('en-IN')}`

/** True when the server runs in demo mode, so the bank can be simulated. */
function useDemoMode() {
  const [demo, setDemo] = React.useState(false)
  React.useEffect(() => { api.get('/demo').then(() => setDemo(true), () => setDemo(false)) }, [])
  return demo
}

export function BrandPage() {
  const { token = '' } = useParams()
  const [view, setView] = React.useState<BrandView | 'missing' | null>(null)
  const load = React.useCallback(() => api.get<BrandView>(`/brand/${token}`).then(setView, () => setView('missing')), [token])
  React.useEffect(() => {
    load()
    const t = setInterval(load, 15_000)
    return () => clearInterval(t)
  }, [load])
  if (!view) return <Loading />
  if (view === 'missing') return <Screen title="This link is not valid"><EmptyState icon={Landmark} title="Link not found" body="Ask your producer to send the link again." /></Screen>
  if (view.state === 'funding_requested') return <Fund token={token} view={view} onChange={setView} />
  if (view.state === 'delivered') return <Review token={token} view={view} onChange={setView} />
  return <Status view={view} />
}

function Breakdown({ view }: { view: BrandView }) {
  return (
    <section>
      <SectionTitle>What you pay</SectionTitle>
      <Card className="mt-3 p-4">
        {view.lines.map((l) => (
          <DataRow key={l.role} label={`${roleLabel(l.role)} · ${l.supplier}`} value={<Money value={rupees(l.fee + l.gst)} />} />
        ))}
        <DataRow label="Crew platform fee (5%) + GST" value={<Money value={rupees(view.platformFee + view.platformGst)} />} />
        <DataRow label="Total" value={<Money value={rupees(view.total)} />} total />
      </Card>
      <p className="mt-2 text-caption text-ink-mute">Supplier amounts include 18% GST where the supplier has a GSTIN.</p>
    </section>
  )
}

function Fund({ token, view, onChange }: { token: string; view: BrandView; onChange: (v: BrandView) => void }) {
  const demo = useDemoMode()
  const [mode, setMode] = React.useState('bank')
  const [agreed, setAgreed] = React.useState(false)
  const [gstin, setGstin] = React.useState('')
  const [days, setDays] = React.useState('60')
  const [offer, setOffer] = React.useState<CreditOffer | null>(view.offers.find((o) => o.status === 'offered') ?? null)
  const [busy, setBusy] = React.useState(false)
  const [error, setError] = React.useState<string | null>(null)
  const left = view.total - view.received
  const run = async <T,>(fn: () => Promise<T>) => {
    setBusy(true); setError(null)
    try { return await fn() } catch (e) { setError(errorText(e)) } finally { setBusy(false) }
  }
  const apply = () => run(async () => {
    const o = await api.post<CreditOffer>(`/brand/${token}/credit`, { gstin: gstin.toUpperCase(), days: Number(days) })
    if (o.status === 'declined') setError(o.reason)
    else setOffer(o)
  })
  const accept = () => run(async () => onChange(await api.post<BrandView>(`/brand/${token}/credit/${offer!.id}/accept`)))
  const simulate = () => run(async () => onChange(await api.post<BrandView>(`/dev/escrow/${token}/credit`, { amount: left })))
  const copy = (text: string) => navigator.clipboard?.writeText(text)

  const footer =
    mode === 'credit' && offer
      ? { primary: { label: `Accept and fund ${inr(offer.amount)}`, onClick: accept, loading: busy, disabled: !agreed }, note: error ?? `${offer.nbfc} pays the escrow. You repay ${inr(offer.totalRepayable)} in ${offer.days} days.` }
      : mode === 'credit'
        ? { primary: { label: 'Check my offer', onClick: apply, loading: busy, disabled: gstin.length !== 15 }, note: error ?? 'A soft check. It does not affect your credit score.' }
        : demo
          ? { primary: { label: 'Demo: simulate the bank transfer', onClick: simulate, loading: busy }, note: error ?? 'In the live product the bank tells Crew when the money lands.' }
          : { note: 'This page updates when your transfer lands, usually within minutes.' }

  return (
    <Screen
      label={`${view.agency} · for ${view.brand}`}
      title={`Fund your shoot: ${inr(left)}`}
      subtitle={`${view.idea} · ${dayLabel(view.date)} · ${view.city}. Your money stays in escrow and is paid to each supplier only after their work is done.`}
      footer={{ total: { label: 'Total', amount: <Money value={rupees(view.total)} size="amount" /> }, ...footer }}
    >
      <div className="grid max-w-prose gap-6">
        <Breakdown view={view} />
        <ChoiceGroup
          legend="How do you want to pay?"
          value={mode}
          onChange={(v) => { setMode(v); setError(null) }}
          options={[
            { value: 'bank', title: 'Pay now by bank transfer', detail: 'NEFT, RTGS or IMPS to the shoot’s escrow account. No account needed.' },
            { value: 'credit', title: 'Pay later: 30, 60 or 90 days', detail: 'A lending partner (NBFC) pays the escrow now. Needs your GSTIN.' },
          ]}
        />
        {mode === 'bank' && view.escrow && (
          <Card className="p-4">
            <p className="mb-2 flex items-center gap-2 text-body font-semibold"><ShieldCheck className="h-5 w-5 text-success" aria-hidden /> Escrow account for this shoot</p>
            <DataRow label="Account name" value={view.escrow.name} />
            <DataRow label="Account number" value={<button className="inline-flex items-center gap-1.5 font-mono" onClick={() => copy(view.escrow!.accountNumber)}>{view.escrow.accountNumber}<Copy className="h-4 w-4" aria-label="Copy" /></button>} />
            <DataRow label="IFSC" value={<span className="font-mono">{view.escrow.ifsc}</span>} />
            <DataRow label="Amount" value={<Money value={rupees(left)} />} />
            {view.received > 0 && <p className="mt-2 text-caption text-ink-mute">{`${inr(view.received)} received so far.`}</p>}
          </Card>
        )}
        {mode === 'credit' && !offer && (
          <div className="grid gap-5">
            <Field label="Brand GSTIN" hint="15 characters, like 27AAPFU0939F1ZV"><Input autoCapitalize="characters" maxLength={15} value={gstin} onChange={(e) => setGstin(e.target.value.toUpperCase())} /></Field>
            <ChoiceGroup legend="Repay in" value={days} onChange={setDays} options={[{ value: '30', title: '30 days' }, { value: '60', title: '60 days' }, { value: '90', title: '90 days' }]} />
          </div>
        )}
        {mode === 'credit' && offer && (
          <Card className="p-4">
            <p className="mb-2 text-body font-semibold">{`Offer from ${offer.nbfc}`}</p>
            <DataRow label="Paid into escrow now" value={<Money value={rupees(offer.amount)} />} />
            <DataRow label={`Interest (${Math.round(offer.annualRate * 100)}% a year, ${offer.days} days)`} value={<Money value={rupees(offer.interest)} />} />
            <DataRow label="You repay" value={<Money value={rupees(offer.totalRepayable)} />} total />
            <p className="mt-3 text-caption text-ink-mute">Key fact statement: simple interest, no processing fee, no prepayment charge. The loan money goes only to this shoot’s escrow.</p>
            <Checkbox className="mt-3" checked={agreed} onChange={setAgreed} label="I have read the key fact statement and accept the offer" />
          </Card>
        )}
      </div>
    </Screen>
  )
}

function Review({ token, view, onChange }: { token: string; view: BrandView; onChange: (v: BrandView) => void }) {
  const d = view.delivery!
  const [asking, setAsking] = React.useState<false | 'changes' | 'dispute'>(false)
  const [note, setNote] = React.useState('')
  const [busy, setBusy] = React.useState(false)
  const [error, setError] = React.useState<string | null>(null)
  const run = async (path: string, body?: unknown) => {
    setBusy(true); setError(null)
    try { onChange(await api.post<BrandView>(path, body)); setAsking(false) } catch (e) { setError(errorText(e)) } finally { setBusy(false) }
  }
  const waiting = !!d.changeNote || !!view.dispute
  const roundsLeft = 2 - d.changeRounds
  if (view.dispute) return <Status view={view} />
  return (
    <Screen
      label={`${view.agency} · for ${view.brand}`}
      title={waiting ? 'Changes in progress' : 'Review your images'}
      subtitle={waiting ? `You asked: “${d.changeNote}”. You will get a new link here.` : `${d.count} images from ${view.lines.find((l) => l.stage === 'approval')?.supplier ?? 'the photographer'}. If you do nothing, they approve automatically on ${d.autoApproveAt ? new Date(d.autoApproveAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' }) : 'day 3'}.`}
      footer={waiting ? undefined : asking ? {
        primary: asking === 'changes'
          ? { label: 'Send to the photographer', onClick: () => run(`/brand/${token}/changes`, { note }), loading: busy, disabled: note.trim().length < 3 }
          : { label: 'Raise the dispute', onClick: () => run(`/brand/${token}/dispute`, { reason: note }), loading: busy, disabled: note.trim().length < 5 },
        secondary: { label: 'Back', onClick: () => setAsking(false) },
        note: error ?? (asking === 'changes' ? `${roundsLeft} change round${roundsLeft === 1 ? '' : 's'} left.` : 'Payouts stop until Crew ops decides, usually within 2 working days.'),
      } : {
        primary: { label: 'Approve the images', onClick: () => run(`/brand/${token}/approve`), loading: busy },
        secondary: roundsLeft > 0 ? { label: 'Ask for changes', onClick: () => setAsking('changes') } : { label: 'Raise a dispute', onClick: () => setAsking('dispute'), danger: true },
        note: error ?? 'Approving releases the photographer’s payment from escrow.',
      }}
    >
      <div className="grid max-w-prose gap-6">
        {!waiting && (
          <a href={d.link} target="_blank" rel="noreferrer" className="flex min-h-target items-center justify-between gap-3 rounded-lg border border-line bg-surface p-4 text-body font-semibold hover:bg-raised">
            Open the images <ExternalLink className="h-5 w-5" aria-hidden />
          </a>
        )}
        {asking && <Field label={asking === 'changes' ? 'What should change?' : 'What went wrong?'} hint={asking === 'changes' ? 'Be specific: which shots, and what to change' : 'Crew ops reads this and the contract, then decides'}><Textarea rows={4} value={note} onChange={(e) => setNote(e.target.value)} /></Field>}
        <Breakdown view={view} />
      </div>
    </Screen>
  )
}

function Status({ view }: { view: BrandView }) {
  const st = stateOf(view.state)
  const text: Record<string, string> = {
    funded: 'Fully funded. Your money is safe in escrow until each supplier’s work is done.',
    live: 'The shoot is on today.',
    wrapped: 'The shoot has wrapped. The photographer will send the images here.',
    approved: 'You approved the images. Crew is releasing the payments.',
    completed: 'Done. Every supplier is paid.',
    cancelled: 'This shoot was cancelled. Any refund goes back to the account that paid.',
  }
  return (
    <Screen label={`${view.agency} · for ${view.brand}`} title={view.brand} subtitle={`${view.idea} · ${dayLabel(view.date)}`}>
      <div className="grid max-w-prose gap-6">
        <div className="flex flex-wrap items-center gap-2"><Badge status={st.status}>{st.label}</Badge>{view.fundingMode === 'credit' && <Badge status="info">Pay later</Badge>}</div>
        <p className="text-body">{text[view.state] ?? ''}</p>
        {view.dispute && <Badge status="danger">{`Dispute open (${view.dispute.by}): ${view.dispute.reason}. Crew ops will decide.`}</Badge>}
        <Card className="p-4">
          <DataRow label="Received in escrow" value={<Money value={rupees(view.received)} />} />
          {view.refunded > 0 && <DataRow label="Refunded to you" value={<Money value={rupees(view.refunded)} />} />}
        </Card>
        <Breakdown view={view} />
        {view.delivery && <Button variant="outline" onClick={() => window.open(view.delivery!.link, '_blank')}>Open the images</Button>}
      </div>
    </Screen>
  )
}

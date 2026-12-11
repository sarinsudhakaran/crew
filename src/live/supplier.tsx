import * as React from 'react'
import { Link, Navigate, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { BadgeCheck, CalendarClock, ChevronRight, Inbox } from 'lucide-react'
import { Badge, type BadgeStatus, Card, ChoiceGroup, DataRow, EmptyState, Field, Input, Money, Screen, SectionTitle } from '@/ui'
import { api, type Booking, type RoleId, type SupplierMe } from './api'
import { dayLabel, errorText, Loading, LogoutButton, roleLabel, ROLES, rupees, useMe } from './common'

const LINE: Record<Booking['status'], { label: string; status: BadgeStatus }> = {
  pending: { label: 'Waiting for you', status: 'warning' },
  signed: { label: 'Booked', status: 'success' },
  declined: { label: 'Declined', status: 'neutral' },
}
const stageText = (stage: Booking['stage']) =>
  stage === 'approval' ? 'Paid after the brand approves the images, or 3 days after you send them' : 'Paid at wrap, once you have checked in'

function useSupplier() {
  const [me, setMe] = React.useState<SupplierMe | 'none' | null>(null)
  React.useEffect(() => { api.get<SupplierMe>('/supplier').then(setMe, () => setMe('none')) }, [])
  return [me, setMe] as const
}

export function SupplierHome() {
  const [me] = useSupplier()
  const [list, setList] = React.useState<Booking[] | null>(null)
  React.useEffect(() => { api.get<Booking[]>('/bookings').then(setList, () => setList([])) }, [])
  if (!me || !list) return <Loading />
  if (me === 'none') return <Navigate to="/app/start" replace />
  const waiting = list.filter((b) => b.status === 'pending')
  const rest = list.filter((b) => b.status !== 'pending')

  return (
    <Screen label={me.name} account={<LogoutButton />} title="Your bookings" subtitle={me.status === 'live' ? 'Requests to sign, and the shoots you are booked on.' : 'Your profile is under review. Crew checks new profiles within 1 working day.'}>
      {me.kyc?.status !== 'verified' && (
        <Card className="mb-6 flex items-center gap-4 p-4">
          <BadgeCheck className="h-6 w-6 shrink-0 text-warning" aria-hidden />
          <p className="flex-1 text-body">Verify your PAN and bank account once. You need it to sign and get paid.</p>
          <Link to="/app/kyc" className="text-button font-semibold underline underline-offset-4">Verify</Link>
        </Card>
      )}
      {list.length === 0 ? (
        <EmptyState icon={Inbox} title="No requests yet" body="When a producer picks you for a shoot, the request shows here." />
      ) : (
        <div className="grid gap-8">
          {[['Waiting for you', waiting], ['Your shoots', rest]].map(([title, items]) => (items as Booking[]).length > 0 && (
            <section key={title as string}>
              <SectionTitle>{title as string}</SectionTitle>
              <ul className="mt-3 grid grid-cols-1 gap-3">
                {(items as Booking[]).map((b) => (
                  <li key={b.id} className="min-w-0">
                    <Link to={`/app/bookings/${b.id}`} className="flex w-full min-w-0 items-center gap-4 rounded-lg border border-line bg-surface p-4 transition duration-fast hover:bg-raised">
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-section font-semibold">{b.brand}</span>
                          <Badge status={LINE[b.status].status}>{LINE[b.status].label}</Badge>
                        </div>
                        <p className="mt-1 truncate text-body text-ink-mute">{`${roleLabel(b.role)} for ${b.agency}`}</p>
                        <p className="mt-1 text-caption text-ink-mute">{dayLabel(b.date)}</p>
                      </div>
                      <Money value={rupees(b.fee)} note="your fee" />
                      <ChevronRight className="h-5 w-5 shrink-0 text-ink-mute" aria-hidden />
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      )}
    </Screen>
  )
}

export function BookingDetail() {
  const nav = useNavigate()
  const { id } = useParams()
  const [me] = useSupplier()
  const [booking, setBooking] = React.useState<Booking | 'missing' | null>(null)
  const [busy, setBusy] = React.useState(false)
  const [error, setError] = React.useState<string | null>(null)
  const load = React.useCallback(() => api.get<Booking[]>('/bookings').then((l) => setBooking(l.find((b) => b.id === id) ?? 'missing')), [id])
  React.useEffect(() => { load() }, [load])
  const back = () => nav('/app/bookings')
  if (!booking || !me) return <Loading />
  if (booking === 'missing' || me === 'none') return <Navigate to="/app/bookings" replace />
  const verified = me.kyc?.status === 'verified'

  const act = async (what: 'sign' | 'decline') => {
    setBusy(true); setError(null)
    try { await api.post(`/bookings/${booking.id}/${what}`); await load() } catch (e) { setError(errorText(e)) } finally { setBusy(false) }
  }
  const pending = booking.status === 'pending'
  return (
    <Screen
      onBack={back}
      title={booking.brand}
      subtitle={`${roleLabel(booking.role)} · ${dayLabel(booking.date)} · ${booking.city}`}
      footer={pending ? {
        primary: verified
          ? { label: 'Sign the contract', onClick: () => act('sign'), loading: busy }
          : { label: 'Verify PAN and bank', onClick: () => nav(`/app/kyc?next=/app/bookings/${booking.id}`) },
        secondary: { label: 'Decline', onClick: () => act('decline'), danger: true },
        note: error ?? undefined,
      } : undefined}
    >
      <div className="grid max-w-prose gap-6">
        {booking.status === 'signed' && <Badge status="success">You signed. You are booked on this shoot.</Badge>}
        {booking.status === 'declined' && <Badge status="neutral">You declined this request.</Badge>}
        <section>
          <SectionTitle>The work</SectionTitle>
          <Card className="mt-3 p-4">
            <p className="text-body">{booking.idea}</p>
            <DataRow className="mt-3" label="Agency" value={booking.agency} />
            <DataRow label="Agency payment score" value={booking.paymentScore} />
          </Card>
        </section>
        <section>
          <SectionTitle>Your pay</SectionTitle>
          <Card className="mt-3 p-4">
            <DataRow label="Fee" value={<Money value={rupees(booking.fee)} />} />
            <DataRow label="GST" value={booking.gst ? <Money value={rupees(booking.gst)} /> : 'None (no GSTIN)'} />
            <DataRow label="When" value={stageText(booking.stage)} />
          </Card>
        </section>
        <section>
          <SectionTitle>If the brand cancels</SectionTitle>
          <p className="mt-2 text-body text-ink-mute">72 hours or more before the shoot: no payment. Inside 72 hours: you get 50% of your fee.</p>
          <p className="mt-2 flex items-center gap-2 text-caption text-ink-mute"><CalendarClock className="h-4 w-4" aria-hidden /> The brand funds the full amount into escrow before the shoot.</p>
        </section>
      </div>
    </Screen>
  )
}

export function Kyc() {
  const nav = useNavigate()
  const [params] = useSearchParams()
  const next = params.get('next') ?? '/app/bookings'
  const [pan, setPan] = React.useState('')
  const [account, setAccount] = React.useState('')
  const [ifsc, setIfsc] = React.useState('')
  const [busy, setBusy] = React.useState(false)
  const [error, setError] = React.useState<string | null>(null)
  const submit = async () => {
    setBusy(true); setError(null)
    try {
      const r = await api.post<{ status: string; reason?: string }>('/supplier/kyc', { pan: pan.toUpperCase(), accountNumber: account, ifsc: ifsc.toUpperCase() })
      if (r.status === 'verified') nav(next.startsWith('/app/') ? next : '/app/bookings', { replace: true })
      else setError(r.reason ?? 'The check failed. Try again.')
    } catch (e) { setError(errorText(e)) } finally { setBusy(false) }
  }
  return (
    <Screen
      onBack={() => nav(-1)}
      title="Verify PAN and bank"
      subtitle="Once only. Crew checks that the PAN and the bank account belong to the same person, so your pay reaches you."
      footer={{ primary: { label: 'Verify', onClick: submit, loading: busy, disabled: !pan || !account || !ifsc }, note: error ?? undefined }}
    >
      <div className="grid max-w-prose gap-5">
        <Field label="PAN" hint="10 characters, like ABCDE1234F"><Input autoCapitalize="characters" maxLength={10} value={pan} onChange={(e) => setPan(e.target.value.toUpperCase())} /></Field>
        <Field label="Bank account number"><Input inputMode="numeric" value={account} onChange={(e) => setAccount(e.target.value.replace(/\D/g, ''))} /></Field>
        <Field label="IFSC" hint="11 characters, on your cheque book or bank app"><Input autoCapitalize="characters" maxLength={11} value={ifsc} onChange={(e) => setIfsc(e.target.value.toUpperCase())} /></Field>
      </div>
    </Screen>
  )
}

/** First screen for a new person: run shoots, or get booked on them. */
export function Start() {
  const nav = useNavigate()
  const [choice, setChoice] = React.useState('agency')
  return (
    <Screen account={<LogoutButton />} title="How will you use Crew?" footer={{ primary: { label: 'Continue', onClick: () => nav(choice === 'agency' ? '/app/agency' : '/app/join') } }}>
      <ChoiceGroup
        className="max-w-prose"
        legend="How will you use Crew?"
        hideLegend
        value={choice}
        onChange={setChoice}
        options={[
          { value: 'agency', title: 'I run shoots', detail: 'Producers and agencies: brief, match a crew, one contract, escrow.' },
          { value: 'supplier', title: 'I get booked on shoots', detail: 'Photographers, studios, makeup, gear, assistants: get paid without chasing.' },
        ]}
      />
    </Screen>
  )
}

/** SUP-1: supplier sign-up. Under review until ops approves. */
export function SupplierJoin() {
  const nav = useNavigate()
  const me = useMe()
  const [name, setName] = React.useState('')
  const [role, setRole] = React.useState<RoleId>('photo')
  const [fee, setFee] = React.useState('')
  const [gst, setGst] = React.useState('no')
  const [busy, setBusy] = React.useState(false)
  const [error, setError] = React.useState<string | null>(null)
  if (!me) return <Loading />
  if (me === 'out') return <Navigate to="/app/login" replace />
  const save = async () => {
    setBusy(true); setError(null)
    try {
      await api.post('/suppliers', { name, role, city: 'Mumbai', fee: Number(fee) * 100, gstRegistered: gst === 'yes' })
      nav('/app/bookings', { replace: true })
    } catch (e) { setError(errorText(e)) } finally { setBusy(false) }
  }
  return (
    <Screen
      onBack={() => nav('/app/start')}
      title="Join as a supplier"
      subtitle="Takes under 2 minutes. No documents now; Crew asks for PAN and bank at your first booking."
      footer={{ primary: { label: 'Create profile', onClick: save, loading: busy, disabled: !name || !(Number(fee) > 0) }, note: error ?? undefined }}
    >
      <div className="grid max-w-prose gap-6">
        <Field label="Your name or business name"><Input value={name} onChange={(e) => setName(e.target.value)} /></Field>
        <ChoiceGroup legend="What do you do?" value={role} onChange={(v) => setRole(v as RoleId)} options={ROLES.map((r) => ({ value: r.id, title: r.label }))} />
        <Field label="Day rate (₹)" hint="Digits only, like 45000"><Input inputMode="numeric" value={fee} onChange={(e) => setFee(e.target.value.replace(/\D/g, ''))} /></Field>
        <ChoiceGroup legend="Do you have a GSTIN?" value={gst} onChange={setGst} options={[{ value: 'yes', title: 'Yes', detail: 'Brands pay 18% GST on your fee' }, { value: 'no', title: 'No' }]} />
      </div>
    </Screen>
  )
}

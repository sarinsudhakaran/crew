import * as React from 'react'
import { Navigate, useNavigate } from 'react-router-dom'
import { Phone, UserRound } from 'lucide-react'
import { Avatar, Field, Input, Screen, SectionTitle } from '@/ui'
import { api } from './api'
import { toIndianMobile, type Me } from './api'
import { agencyOf, errorText, Loading, LogoutButton, useMe } from './common'

/** Sends each person to the right first screen. */
export function Gate() {
  const me = useMe()
  if (!me) return <Loading />
  if (me === 'out') return <Navigate to="/app/login" replace />
  if (me.staff) return <Navigate to="/app/ops" replace />
  if (agencyOf(me)) return <Navigate to="/app/shoots" replace />
  if (me.orgs.some((o) => o.kind === 'supplier')) return <Navigate to="/app/bookings" replace />
  return <Navigate to="/app/start" replace />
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

export function Login() {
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

export function AgencySetup() {
  const nav = useNavigate()
  const me = useMe()
  const [name, setName] = React.useState('')
  const [email, setEmail] = React.useState('')
  const [budget, setBudget] = React.useState('')
  const [busy, setBusy] = React.useState(false)
  const [error, setError] = React.useState<string | null>(null)
  if (!me) return <Loading />
  if (me === 'out') return <Navigate to="/app/login" replace />
  if (me.staff) return <Navigate to="/app/ops" replace />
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


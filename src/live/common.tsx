import * as React from 'react'
import { useNavigate } from 'react-router-dom'
import { LogOut } from 'lucide-react'
import { type BadgeStatus, Button } from '@/ui'
import { api, ApiError, type Me, type RoleId } from './api'

export const ROLES: { id: RoleId; label: string }[] = [
  { id: 'studio', label: 'Studio' },
  { id: 'photo', label: 'Photographer' },
  { id: 'mua', label: 'Makeup and hair' },
  { id: 'gear', label: 'Lights and gear' },
  { id: 'assist', label: 'Assistants' },
]
export const roleLabel = (id: RoleId) => ROLES.find((r) => r.id === id)?.label ?? id
export const rupees = (paise: number) => Math.round(paise / 100)
export const STATES: Record<string, { label: string; status: BadgeStatus }> = {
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
export const stateOf = (s: string) => STATES[s] ?? { label: s, status: 'neutral' as const }
export const dayLabel = (iso: string) => new Date(`${iso}T00:00:00`).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })
export const errorText = (e: unknown) => (e instanceof Error ? e.message : 'Something went wrong. Try again.')

/** Loads the logged-in person; null while loading, 'out' when not logged in. */
export function useMe() {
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

export const agencyOf = (me: Me) => me.orgs.find((o) => o.kind === 'agency')

export function Loading() {
  return <div className="grid h-full place-items-center text-body text-ink-mute">Loading…</div>
}


/** Ends the session and returns to the login screen. */
export function LogoutButton() {
  const nav = useNavigate()
  return (
    <Button variant="ghost" size="sm" onClick={async () => { await api.post('/auth/logout').catch(() => {}); nav('/app/login', { replace: true }) }}>
      <LogOut className="h-4 w-4" aria-hidden /> Log out
    </Button>
  )
}

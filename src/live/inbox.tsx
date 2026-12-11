import * as React from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { BellOff } from 'lucide-react'
import { EmptyState, Screen } from '@/ui'
import { api, type Inbox } from './api'
import { Loading } from './common'

export function InboxScreen() {
  const nav = useNavigate()
  const [inbox, setInbox] = React.useState<Inbox | null>(null)
  React.useEffect(() => {
    api.get<Inbox>('/inbox').then((i) => { setInbox(i); if (i.unread) api.post('/inbox/read').catch(() => {}) })
  }, [])
  if (!inbox) return <Loading />
  return (
    <Screen onBack={() => nav(-1)} title="Inbox" subtitle="Updates on your shoots and payments.">
      {inbox.items.length === 0 ? <EmptyState icon={BellOff} title="Nothing yet" body="Crew tells you here when something needs you." /> : (
        <ul className="grid max-w-prose gap-3">
          {inbox.items.map((i) => {
            const body = (
              <>
                <p className={`text-body ${i.read ? '' : 'font-semibold'}`}>{i.text}</p>
                <p className="mt-1 text-caption text-ink-mute">{new Date(i.at).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' })}</p>
              </>
            )
            return (
              <li key={i.id} className="min-w-0">
                {i.link ? <Link to={i.link} className="block rounded-lg border border-line bg-surface p-4 hover:bg-raised">{body}</Link> : <div className="rounded-lg border border-line bg-surface p-4">{body}</div>}
              </li>
            )
          })}
        </ul>
      )}
    </Screen>
  )
}

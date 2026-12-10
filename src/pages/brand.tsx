import * as React from 'react'
import { useNavigate } from 'react-router-dom'
import { ShieldCheck, Lock, CircleCheck, Timer, PenLine, ArrowLeft, Image as ImageIcon, BadgeCheck } from 'lucide-react'
import { Screen } from '@/components/Screen'
import { Card, Badge, Checkbox, Label, Select, Avatar, Row, Input } from '@/components/ui'
import { useDemo, useTimers } from '@/state/DemoContext'
import { ROLES, PEOPLE } from '@/data/mock'
import { TaxTable } from '@/pages/creator2'
import { inr, cn } from '@/lib/utils'

const B = { label: 'Brand view', avatar: 'LS' }

/* Brand 1. Fund the advance */
export function BrandFund() {
  const nav = useNavigate()
  const { s, update, setCrew, team, money } = useDemo()
  const later = useTimers()
  const [agree, setAgree] = React.useState(s.funded)
  const [method, setMethod] = React.useState('net')
  const b = s.brief
  const pay = () => {
    update(() => ({ paying: true }))
    later(() => {
      update((x) => ({ paying: false, funded: true, status: Object.fromEntries(team.map((m) => [m.role, 'booked'])) as typeof x.status }))
      setCrew({ funded: true })
    }, 1200)
  }
  return (
    <Screen
      {...B} title={s.funded ? 'Shoot funded' : 'Fund your shoot'}
      subtitle={s.funded ? `${inr(money.brand)} is held in escrow.` : `Sent by ${PEOPLE.buyer.name}, ${PEOPLE.buyer.agency}`}
      footer={{
        primary: s.funded
          ? { label: 'Back to Riya’s view', icon: ArrowLeft, onClick: () => nav('/c/pay') }
          : { label: `Pay ${inr(money.brand)} into escrow`, icon: Lock, loading: s.paying, disabled: !agree, onClick: pay },
      }}
    >
      <div className="grid gap-4 @2xl:grid-cols-2 @2xl:items-start">
        <div className="space-y-3">
          {s.funded && (
            <div className="flex gap-3 rounded-[24px] border border-sage/25 bg-sage/10 p-4">
              <CircleCheck className="mt-0.5 h-5 w-5 shrink-0 text-sage" aria-hidden />
              <p className="text-[14px]">Paid. Suppliers are paid from escrow at each stage. You’ll get the images to approve after the shoot.</p>
            </div>
          )}
          <Card className="divide-y divide-line py-1">
            <Row k="Shoot" v={b.idea} />
            <Row k="Scope" v={`${b.looks} looks · ${b.images} retouched images`} />
            <Row k="Usage rights" v={`${b.usage}, for ${b.brand}`} />
            <Row k="Date and place" v={`${b.date} · ${b.city}`} />
            <Row k="Producer" v={<span className="inline-flex items-center gap-1">{PEOPLE.buyer.agency} <BadgeCheck className="h-3.5 w-3.5 text-sage" aria-hidden /> pay score {PEOPLE.buyer.payScore}%</span>} />
          </Card>
          <div className="rounded-[24px] bg-surface p-4">
            <p className="mb-2 font-display text-[16px] font-bold">Your crew</p>
            <div className="divide-y divide-line">
              {team.map(({ role, creative: c }) => (
                <div key={role} className="flex items-center gap-3 py-2">
                  <Avatar name={c.name} size={32} />
                  <p className="flex-1 text-[13px]"><span className="font-semibold">{c.name}</span> <span className="text-ink-mute">· {ROLES[role].short}</span></p>
                  <span className="text-[12px] text-ink-mute">★ {c.rating}</span>
                </div>
              ))}
            </div>
          </div>
          <div className="flex gap-3 rounded-[24px] bg-surface p-4">
            <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0" aria-hidden />
            <p className="text-[13px] text-ink-soft">The money sits in escrow, not with the agency or the crew. Shoot-day suppliers are paid at wrap. The photographer is paid when you approve the images, or automatically 3 days after delivery.</p>
          </div>
        </div>
        <div className="space-y-3">
          <div className="rounded-[28px] bg-surface p-4">
            <p className="mb-1 font-display text-[17px] font-bold">Advance</p>
            <TaxTable compact />
          </div>
          {!s.funded && (
            <>
              <div>
                <Label htmlFor="bmethod">Pay with</Label>
                <Select id="bmethod" value={method} onChange={(e) => setMethod(e.target.value)}>
                  <option value="net">Net banking</option>
                  <option value="upi">UPI</option>
                  <option value="card">Corporate card</option>
                </Select>
              </div>
              <Checkbox id="bagree" checked={agree} onChange={setAgree} label="I agree to the contract, including auto-approval 3 days after delivery" />
            </>
          )}
        </div>
      </div>
    </Screen>
  )
}

/* Brand 2. Approve the images */
export function BrandReview() {
  const nav = useNavigate()
  const { s, update, team } = useDemo()
  const [changes, setChanges] = React.useState(false)
  const [note, setNote] = React.useState('')
  const [sent, setSent] = React.useState(false)
  const b = s.brief
  const p = team.find((m) => m.role === 'photo')
  const approved = s.shoot.stage === 'approved'
  const ready = s.shoot.stage === 'delivered' || approved
  const approve = () => update((x) => ({ shoot: { ...x.shoot, stage: 'approved', approvedBy: 'brand' }, status: { ...x.status, photo: 'paid' } }))
  return (
    <Screen
      {...B} title={approved ? 'Images approved' : 'Review the images'}
      subtitle={ready ? `${b.images} images from ${p?.creative.name ?? 'the photographer'} · ${b.idea}` : 'The images will appear here after the shoot.'}
      footer={{
        secondary: approved ? undefined : changes
          ? { label: 'Cancel', onClick: () => setChanges(false) }
          : { label: 'Request changes', onClick: () => setChanges(true), disabled: !ready },
        primary: approved
          ? { label: 'Back to Riya’s view', icon: ArrowLeft, onClick: () => nav('/c/project') }
          : changes
            ? { label: 'Send to the photographer', icon: PenLine, disabled: !note.trim(), onClick: () => { setSent(true); setChanges(false) } }
            : { label: 'Approve all images', icon: CircleCheck, disabled: !ready, onClick: approve },
      }}
    >
      {ready && !approved && (
        <div className="mb-4 flex items-center gap-3 rounded-[20px] bg-surface p-3.5 text-[13px]">
          <Timer className="h-5 w-5 shrink-0 text-[#E2C29E]" aria-hidden />
          <p className="flex-1">If you don’t respond, these are <b>approved automatically in 3 days</b> and the photographer is paid.</p>
        </div>
      )}
      {sent && !approved && <p className="mb-3 text-[13px] text-sage">Change request sent. The images stay unapproved and the money stays in escrow until it’s fixed.</p>}
      {approved && (
        <div className="mb-4 flex gap-3 rounded-[24px] border border-sage/25 bg-sage/10 p-4">
          <CircleCheck className="mt-0.5 h-5 w-5 shrink-0 text-sage" aria-hidden />
          <p className="text-[14px]">Approved. {p?.creative.name} was paid from escrow automatically. Usage rights ({b.usage}) start today.</p>
        </div>
      )}
      {changes && (
        <div className="mb-4 space-y-2 @2xl:max-w-[560px]">
          <Label htmlFor="bnote">What should change?</Label>
          <Input id="bnote" placeholder="e.g. Warmer skin tone on look 2" value={note} onChange={(e) => setNote(e.target.value)} />
        </div>
      )}
      <div className="grid grid-cols-3 gap-2 @2xl:grid-cols-6">
        {Array.from({ length: ready ? +b.images || 20 : 6 }, (_, i) => (
          <div key={i} className={cn('relative grid aspect-[4/5] place-items-center rounded-[16px]', ready ? ['bg-lav', 'bg-peach', 'bg-mint', 'bg-sky', 'bg-butter'][i % 5] : 'bg-raised')} role="img" aria-label={`Image ${i + 1}`}>
            <ImageIcon className="h-5 w-5 text-ink-mute" aria-hidden />
            {approved && <span className="absolute right-1.5 top-1.5 grid h-5 w-5 place-items-center rounded-full bg-sage text-onink"><CircleCheck className="h-3.5 w-3.5" aria-hidden /></span>}
          </div>
        ))}
      </div>
      {!ready && <Badge tone="grey" className="mt-3">Waiting for the shoot</Badge>}
    </Screen>
  )
}

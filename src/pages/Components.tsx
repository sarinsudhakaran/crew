import { useState } from 'react'
import { Briefcase, CalendarDays, Home, Inbox, Search, Wallet } from 'lucide-react'
import tokens from '@/ui/tokens.json'
import {
  ActionBar, AppShell, Avatar, AvatarStack, Badge, Button, Card, Checkbox, ChoiceGroup, Countdown, DataRow,
  EmptyState, Field, Input, Money, PhoneFrame, RadialProgress, Screen, SectionTitle, Select, Stars, StatTile,
  StepProgress, Tag, Textarea, chunk, cn,
} from '@/ui'

/** One gallery entry: the component name, the rule that matters most, and a live demo. */
function Entry({ name, rule, children, wide }: { name: string; rule: string; children: React.ReactNode; wide?: boolean }) {
  return (
    <Card as="article" className={cn('flex flex-col gap-4 p-5', wide && 'lg:col-span-2')}>
      <div>
        <h3 className="font-display text-section font-bold">{name}</h3>
        <p className="mt-1 max-w-prose text-body text-ink-mute">{rule}</p>
      </div>
      <div className="min-w-0 overflow-x-auto">{children}</div>
    </Card>
  )
}

function Group({ id, title, children }: { id: string; title: string; children: React.ReactNode }) {
  return (
    <section id={id} className="scroll-mt-6">
      <h2 className="mb-4 font-display text-title font-bold">{title}</h2>
      <div className="grid gap-4 lg:grid-cols-2">{children}</div>
    </section>
  )
}

const resolve = (v: string): string => (v.startsWith('{') ? resolve(tokens.color[v.slice(1, -1) as keyof typeof tokens.color]) : v)
const GROUPS = [
  ['foundations', 'Foundations'], ['actions', 'Actions'], ['status', 'Status'], ['forms', 'Forms'], ['data', 'Data'], ['layout', 'Layout'],
] as const

function Foundations() {
  return (
    <Group id="foundations" title="Foundations">
      <Entry name="Colour" rule="Depth comes from lighter surfaces, not shadows. Colour means something; it is never decoration." wide>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-6">
          {Object.entries(tokens.color).map(([name, v]) => (
            <div key={name} className="flex items-center gap-3">
              <span className="h-10 w-10 shrink-0 rounded-sm border border-line" style={{ background: resolve(v) }} />
              <span className="min-w-0">
                <span className="block truncate text-label font-semibold">{name}</span>
                <span className="block text-caption text-ink-mute">{v.startsWith('{') ? `= ${v.slice(1, -1)}` : v}</span>
              </span>
            </div>
          ))}
        </div>
      </Entry>
      <Entry name="Type" rule="Red Hat Display for headlines, Red Hat Text for everything else. Nothing under 12 px; every input is 16 px." wide>
        <div className="flex flex-col gap-3">
          {Object.entries(tokens.type).map(([name, [size]]) => (
            <div key={name} className="flex items-baseline gap-4 border-b border-line pb-3 last:border-0">
              <span className="w-24 shrink-0 text-caption text-ink-mute">text-{name} · {String(size)}</span>
              <span className={cn(`text-${name}`, ['section', 'amount', 'amount-lg', 'title', 'title-lg'].includes(name) && 'font-display font-bold', name === 'overline' && 'uppercase font-semibold')}>
                {name.startsWith('amount') ? '₹1,36,926' : name.startsWith('title') ? 'Matched crew' : name === 'section' ? 'Your crew' : 'Paid on approval, or 3 days after delivery.'}
              </span>
            </div>
          ))}
        </div>
      </Entry>
    </Group>
  )
}

export default function Components() {
  const [agree, setAgree] = useState(true)
  const [rights, setRights] = useState(false)
  const [plan, setPlan] = useState('now')
  const [tab, setTab] = useState('money')
  const [brief, setBrief] = useState('')
  const now = Date.now()

  return (
    <div className="h-[100dvh] overflow-y-auto bg-paper text-ink">
      <div className="mx-auto max-w-content px-5 py-8 lg:px-10 lg:py-12">
        <p className="text-overline font-semibold uppercase text-ink-mute">Crew UI</p>
        <h1 className="mt-2 font-display text-title-lg font-bold">Components</h1>
        <p className="mt-2 max-w-prose text-input text-ink-mute">
          The parts every Crew screen is built from. Dark, calm, money first. Import from <code className="text-ink">@/ui</code>.
        </p>
        <nav aria-label="Sections" className="mt-6 flex flex-wrap gap-2">
          {GROUPS.map(([id, label]) => (
            <a key={id} href={`#${id}`} className="inline-flex h-target items-center rounded-pill bg-raised px-4 text-label font-semibold hover:bg-line">
              {label}
            </a>
          ))}
        </nav>

        <div className="mt-10 flex flex-col gap-12">
          <Foundations />

          <Group id="actions" title="Actions">
            <Entry name="Button" rule="One primary or lime button per screen. Lime moves money to someone. Put the amount in the label." wide>
              <div className="flex flex-col gap-4">
                <div className="flex flex-wrap items-center gap-3">
                  <Button>Send contract</Button>
                  <Button variant="lime">Pay ₹48,000</Button>
                  <Button variant="outline">Save draft</Button>
                  <Button variant="soft">Add note</Button>
                  <Button variant="ghost">Skip</Button>
                  <Button variant="danger">Cancel shoot</Button>
                </div>
                <div className="flex flex-wrap items-center gap-3">
                  <Button size="lg">Large</Button>
                  <Button size="sm">Small</Button>
                  <Button size="icon" variant="soft" aria-label="Search"><Search className="h-5 w-5" aria-hidden /></Button>
                  <Button loading>Paying</Button>
                  <Button disabled>Disabled</Button>
                </div>
              </div>
            </Entry>
          </Group>

          <Group id="status" title="Status">
            <Entry name="Badge" rule="Every status has a colour, an icon and a word. Pick it by meaning, not colour.">
              <div className="flex flex-wrap gap-2">
                <Badge status="success">Secured</Badge>
                <Badge status="warning">Waiting for brand</Badge>
                <Badge status="danger">No-show</Badge>
                <Badge status="info">New brief</Badge>
                <Badge status="neutral">Draft</Badge>
                <Badge status="strong">Top pick</Badge>
              </div>
            </Entry>
            <Entry name="Tag" rule="A fact, not a status. At most 4, then +N. Never tappable.">
              <div className="flex flex-wrap gap-2"><Tag>Beauty</Tag><Tag>Bengaluru</Tag><Tag>Own lights</Tag></div>
            </Entry>
            <Entry name="Countdown" rule="Something happens on its own at a set time. Names the consequence; warning in the last 24 hours.">
              <div className="flex flex-wrap gap-2">
                <Countdown until={new Date(now + 3 * 864e5 - 3 * 36e5)} label="Auto-approves" />
                <Countdown until={new Date(now + 5 * 36e5)} label="Quote expires" />
              </div>
            </Entry>
            <Entry name="StepProgress" rule="Linear flows of 3–5 steps. Screen renders it from its progress prop.">
              <StepProgress step={2} total={5} className="max-w-sm" />
            </Entry>
          </Group>

          <Group id="forms" title="Forms">
            <Entry name="Field" rule="Every control has a visible label. Errors say what to fix, after the person leaves the field." wide>
              <div className="grid max-w-2xl gap-5 sm:grid-cols-2">
                <Field label="Business name" hint="As on your GST certificate.">
                  <Input placeholder="Frame & Co." />
                </Field>
                <Field label="Mobile" error="Enter a 10-digit number.">
                  <Input defaultValue="98450" inputMode="numeric" />
                </Field>
                <Field label="Your role">
                  <Select defaultValue="photographer">
                    <option value="photographer">Photographer</option>
                    <option value="mua">Makeup and hair</option>
                    <option value="studio">Studio</option>
                  </Select>
                </Field>
                <Field label="Search crew">
                  <Input icon={Search} placeholder="Name or skill" />
                </Field>
                <Field label="Brief" hint="What, where, and the look you want." className="sm:col-span-2">
                  <Textarea rows={3} value={brief} onChange={(e) => setBrief(e.target.value)} placeholder="Skincare launch, 12 looks, white set…" />
                </Field>
              </div>
            </Entry>
            <Entry name="Checkbox" rule="Consent and independent options. The whole row is the target.">
              <Checkbox checked={agree} onChange={setAgree} label="I agree to the release terms" />
              <Checkbox checked={rights} onChange={setRights} label="I own the rights to these photos" />
              <Checkbox checked={false} onChange={() => {}} label="Disabled option" disabled />
            </Entry>
            <Entry name="ChoiceGroup" rule="2–4 options, each showing its cost or timing. Never preselect the costlier one.">
              <ChoiceGroup
                legend="How do you want to pay?"
                value={plan}
                onChange={setPlan}
                options={[
                  { value: 'now', title: 'Pay now', detail: 'UPI or net banking. Crew is booked today.', aside: <Money value={136926} /> },
                  { value: 'later', title: 'Pay later, 60 days', detail: 'Credit from our NBFC partner at 2.5%.', aside: <Money value={140348} /> },
                ]}
              />
            </Entry>
          </Group>

          <Group id="data" title="Data">
            <Entry name="Money" rule="Every amount. Indian grouping, tabular figures. Never animated, never coloured for status.">
              <div className="flex flex-wrap items-start gap-8">
                <Money value={136926} size="hero" note="incl. 18% GST" />
                <Money value={48000} size="amount" />
                <Money value={2025.75} paise />
                <Money value={-4800} />
              </div>
              <p className="mt-4 text-body text-ink-mute">UTR <span className="tabular text-ink">{chunk('AXIS24121100938817')}</span></p>
            </Entry>
            <Entry name="DataRow" rule="A label and its value. End a breakdown with a total row, and put the same total in the action bar.">
              <Card className="max-w-sm">
                <DataRow label="Crew (4 people)" value={<Money value={98000} />} />
                <DataRow label="Studio, 1 day" value={<Money value={18000} />} />
                <DataRow label="GST 18%" value={<Money value={20926} />} />
                <DataRow total label="Total" value={<Money value={136926} />} />
              </Card>
            </Entry>
            <Entry name="Card" rule="One thing a person can act on. Use raised for a card inside a card. No coloured side borders.">
              <div className="flex flex-wrap gap-4">
                <Card className="w-72">
                  <p className="text-body font-semibold">Lumen Skin launch</p>
                  <p className="text-caption text-ink-mute">14 Jan · Lightbox Studios, Bengaluru</p>
                  <div className="mt-3 flex items-center justify-between">
                    <AvatarStack names={['Sameer Rao', 'Asha Menon', 'Ravi Kumar']} />
                    <Badge status="success">Secured</Badge>
                  </div>
                </Card>
                <Card tone="raised" className="w-56">
                  <p className="text-body font-semibold">Raised card</p>
                  <p className="text-caption text-ink-mute">For a card inside a card.</p>
                </Card>
              </div>
            </Entry>
            <Entry name="StatTile" rule="A number someone checks often. 2–4 in a row.">
              <div className="grid grid-cols-3 gap-3">
                <StatTile label="Held in escrow" value="₹96,000" hint="3 shoots" />
                <StatTile label="Paid this month" value="₹1.4L" hint="+₹38,000" />
                <StatTile label="Waiting approval" value="2" />
              </div>
            </Entry>
            <Entry name="Avatar" rule="Photo or initials. The tint follows the name and means nothing.">
              <div className="flex flex-wrap items-center gap-4">
                <Avatar name="Sameer Rao" size={56} />
                <Avatar name="Asha Menon" />
                <Avatar name="Lightbox Studios" size={32} />
                <AvatarStack names={['Sameer Rao', 'Asha Menon', 'Lightbox Studios', 'Ravi Kumar', 'Neha Shah', 'Arjun Das']} />
              </div>
            </Entry>
            <Entry name="Stars and SectionTitle" rule="Always show the review count. Section titles name groups inside a screen.">
              <SectionTitle action={<Button size="sm" variant="ghost">See all</Button>}>Your crew</SectionTitle>
              <div className="flex flex-col gap-2">
                <Stars value={4.6} count={38} />
                <Stars value={3.2} count={4} />
              </div>
            </Entry>
            <Entry name="RadialProgress" rule="Crew's signature chart. One per screen; the real figure sits in the middle.">
              <RadialProgress value={0.7} label="₹96,000 of ₹1,36,926 secured">
                <div>
                  <Money value={96000} size="hero" />
                  <p className="text-caption text-ink-mute">of ₹1,36,926 secured</p>
                </div>
              </RadialProgress>
            </Entry>
            <Entry name="EmptyState" rule="An empty list always offers the next step.">
              <EmptyState icon={Briefcase} title="No shoots yet" body="Post a brief and we will match a crew within a day." action={<Button>Post a brief</Button>} />
            </Entry>
          </Group>

          <Group id="layout" title="Layout">
            <Entry name="ActionBar" rule="Phone: stacked, main action lowest. From 672 px: one row, main action at the right. Never a third button." wide>
              <div className="flex flex-col gap-6">
                {[360, 820].map((w) => (
                  <div key={w} className="@container overflow-hidden rounded-xl border border-line" style={{ width: w }}>
                    <ActionBar
                      total={{ label: 'Due today', amount: <Money value={48000} size="amount" /> }}
                      primary={{ label: 'Approve and release', onClick: () => {}, variant: 'lime' }}
                      secondary={{ label: 'Raise a problem', onClick: () => {}, danger: true }}
                    />
                  </div>
                ))}
              </div>
            </Entry>
            <Entry name="Screen" rule="Every screen. The title is the person's task; the main action lives in the footer." wide>
              <div className="flex flex-wrap items-start gap-6">
                <PhoneFrame height={720}>
                  <Screen
                    onBack={() => {}}
                    progress={{ step: 5, total: 5 }}
                    title="Pay for the shoot"
                    subtitle="The money is held in escrow. Each person is paid once their part is approved."
                    footer={{
                      total: { label: 'Total', amount: <Money value={plan === 'now' ? 136926 : 140348} size="amount" /> },
                      primary: { label: plan === 'now' ? 'Pay ₹1,36,926' : 'Apply for credit', onClick: () => {}, variant: 'lime' },
                    }}
                  >
                    <ChoiceGroup
                      legend="How do you want to pay?"
                      hideLegend
                      value={plan}
                      onChange={setPlan}
                      options={[
                        { value: 'now', title: 'Pay now', detail: 'UPI or net banking.', aside: <Money value={136926} /> },
                        { value: 'later', title: 'Pay later, 60 days', detail: 'NBFC credit at 2.5%.', aside: <Money value={140348} /> },
                      ]}
                    />
                  </Screen>
                </PhoneFrame>
              </div>
            </Entry>
            <Entry name="AppShell" rule="3–5 destinations. Tab bar on phones, 240 px sidebar from 1024 px, same order on both." wide>
              {[1060, 390].map((w) => (
                <div key={w} className="mb-6 h-[600px] overflow-hidden rounded-xl border border-line" style={{ width: w }}>
                  <AppShell
                    active={tab}
                    onNavigate={setTab}
                    brand={<span className="font-display text-section font-bold">Frame & Co.</span>}
                    nav={[
                      { key: 'home', label: 'Home', icon: Home },
                      { key: 'shoots', label: 'Shoots', icon: CalendarDays },
                      { key: 'inbox', label: 'Inbox', icon: Inbox, count: 3 },
                      { key: 'money', label: 'Money', icon: Wallet },
                    ]}
                  >
                    <Screen title="Money" subtitle="What is held for you, and when it is paid.">
                      <div className="grid grid-cols-3 gap-3">
                        <StatTile label="Held in escrow" value="₹96,000" />
                        <StatTile label="Paid this month" value="₹1.4L" />
                        <StatTile label="Waiting approval" value="2" />
                      </div>
                      <SectionTitle className="mt-8">Payouts</SectionTitle>
                      <Card as="section" className="divide-y divide-line p-0">
                        {([
                          ['Sameer Rao', 'Photography', 48000, <Badge key="b" status="success">Paid</Badge>],
                          ['Asha Menon', 'Makeup and hair', 14000, <Badge key="b" status="warning">Waiting approval</Badge>],
                          ['Lightbox Studios', 'Studio', 18000, <Badge key="b" status="danger">Disputed</Badge>],
                        ] as const).map(([n, role, amt, badge]) => (
                          <div key={n} className="flex items-center gap-3 px-4 py-3">
                            <Avatar name={n} />
                            <div className="min-w-0 flex-1">
                              <p className="truncate text-body font-semibold">{n}</p>
                              <p className="text-caption text-ink-mute">{role}</p>
                            </div>
                            <Money value={amt} />
                            {badge}
                          </div>
                        ))}
                      </Card>
                    </Screen>
                  </AppShell>
                </div>
              ))}
            </Entry>
          </Group>
        </div>
      </div>
    </div>
  )
}

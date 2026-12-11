// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import {
  ActionBar, AppShell, Avatar, AvatarStack, Badge, Button, Checkbox, ChoiceGroup, Countdown, Field, Input, Money,
  RadialProgress, Screen, Stars, StepProgress, chunk, cn, formatLeft, inr, initials, tintFor,
} from '..'
import { Home, Wallet } from 'lucide-react'

afterEach(cleanup)

describe('format', () => {
  it('groups rupees the Indian way', () => {
    expect(inr(136926)).toBe('₹1,36,926')
    expect(inr(10000000)).toBe('₹1,00,00,000')
    expect(inr(2025.75, { paise: true })).toBe('₹2,025.75')
    expect(inr(2025.75)).toBe('₹2,026')
    expect(inr(-4800)).toBe('−₹4,800')
  })
  it('chunks long identifiers in fours', () => {
    expect(chunk('AXIS 2412 1100938817')).toBe('AXIS 2412 1100 9388 17')
    expect(chunk('123456', 3)).toBe('123 456')
  })
  it('takes two initials', () => {
    expect(initials('Lightbox Studios Pvt')).toBe('LS')
    expect(initials('  sameer  ')).toBe('S')
  })
  it('keeps the tint stable for a name', () => {
    expect(tintFor('Sameer Rao')).toBe(tintFor('Sameer Rao'))
  })
  it('merges token classes without dropping colour', () => {
    expect(cn('text-caption text-ink', 'text-body')).toBe('text-ink text-body')
    expect(cn('h-10', 'h-target')).toBe('h-target')
  })
  it('formats time left without seconds', () => {
    expect(formatLeft(3 * 864e5 - 3 * 36e5)).toBe('2d 21h')
    expect(formatLeft(5 * 36e5 - 60000)).toBe('4h 59m')
    expect(formatLeft(59000)).toBe('0m')
    expect(formatLeft(-1)).toBe('0m')
  })
})

describe('Button', () => {
  it('blocks a second press while loading', () => {
    const onClick = vi.fn()
    render(<Button loading onClick={onClick}>Pay ₹48,000</Button>)
    const b = screen.getByRole('button')
    expect(b).toHaveProperty('disabled', true)
    expect(b.getAttribute('aria-busy')).toBe('true')
    fireEvent.click(b)
    expect(onClick).not.toHaveBeenCalled()
    expect(b.textContent).toContain('Working')
  })
  it('is type="button" by default, so it never submits a form by accident', () => {
    render(<Button>Save</Button>)
    expect(screen.getByRole('button').getAttribute('type')).toBe('button')
  })
})

describe('Badge', () => {
  it('shows a word and an icon for each status', () => {
    const { container } = render(<Badge status="danger">No-show</Badge>)
    expect(container.textContent).toBe('No-show')
    expect(container.querySelector('svg')).not.toBeNull()
  })
  it('hides the icon only when asked', () => {
    const { container } = render(<Badge status="success" icon={null}>Paid</Badge>)
    expect(container.querySelector('svg')).toBeNull()
  })
})

describe('Field', () => {
  it('wires label, hint and error to the control', () => {
    render(
      <Field label="Mobile" error="Enter a 10-digit number.">
        <Input defaultValue="98450" />
      </Field>,
    )
    const input = screen.getByLabelText('Mobile')
    expect(input.getAttribute('aria-invalid')).toBe('true')
    const note = document.getElementById(input.getAttribute('aria-describedby')!)
    expect(note?.textContent).toBe('Enter a 10-digit number.')
  })
  it('shows the hint when there is no error', () => {
    render(<Field label="Business name" hint="As on your GST certificate."><Input /></Field>)
    const input = screen.getByLabelText('Business name')
    expect(input.getAttribute('aria-invalid')).toBeNull()
    expect(document.getElementById(input.getAttribute('aria-describedby')!)?.textContent).toBe('As on your GST certificate.')
  })
})

describe('Checkbox and ChoiceGroup', () => {
  it('toggles from anywhere on the row', () => {
    const onChange = vi.fn()
    render(<Checkbox checked={false} onChange={onChange} label="I agree to the release terms" />)
    fireEvent.click(screen.getByText('I agree to the release terms'))
    expect(onChange).toHaveBeenCalledWith(true)
  })
  it('picks one option and names the question', () => {
    const onChange = vi.fn()
    render(
      <ChoiceGroup
        legend="How do you want to pay?"
        value="now"
        onChange={onChange}
        options={[{ value: 'now', title: 'Pay now' }, { value: 'later', title: 'Pay later' }]}
      />,
    )
    expect(screen.getByRole('group', { name: 'How do you want to pay?' })).toBeTruthy()
    expect((screen.getByRole('radio', { name: 'Pay now' }) as HTMLInputElement).checked).toBe(true)
    fireEvent.click(screen.getByText('Pay later'))
    expect(onChange).toHaveBeenCalledWith('later')
  })
})

describe('read-aloud labels', () => {
  it('Money renders grouped rupees with a note', () => {
    const { container } = render(<Money value={136926} note="incl. 18% GST" />)
    expect(container.textContent).toBe('₹1,36,926incl. 18% GST')
  })
  it('Stars reads the rating and count', () => {
    render(<Stars value={4.6} count={38} />)
    expect(screen.getByRole('img', { name: '4.6 out of 5 from 38 reviews' })).toBeTruthy()
  })
  it('Avatar and AvatarStack name the people', () => {
    render(<><Avatar name="Asha Menon" /><AvatarStack names={['A B', 'C D', 'E F', 'G H', 'I J']} max={3} /></>)
    expect(screen.getByRole('img', { name: 'Asha Menon' })).toBeTruthy()
    expect(screen.getByRole('group').getAttribute('aria-label')).toContain('5 people')
    expect(screen.getByText('+2')).toBeTruthy()
  })
  it('StepProgress reports the step', () => {
    render(<StepProgress step={2} total={5} />)
    expect(screen.getByRole('progressbar', { name: 'Step 2 of 5' })).toBeTruthy()
  })
  it('RadialProgress lights the right share of ticks', () => {
    const { container } = render(<RadialProgress value={0.5} label="Half secured" />)
    const lit = [...container.querySelectorAll('line')].filter((l) => l.getAttribute('stroke') !== 'var(--line)')
    expect(lit).toHaveLength(36)
    expect(screen.getByRole('img', { name: 'Half secured' })).toBeTruthy()
  })
})

describe('Countdown', () => {
  it('turns to warning in the last 24 hours', () => {
    const now = () => 0
    const { container, rerender } = render(<Countdown until={new Date(2 * 864e5)} label="Auto-approves" now={now} />)
    expect(container.firstElementChild!.className).toContain('bg-raised')
    expect(container.textContent).toBe('Auto-approves in 2d 0h')
    rerender(<Countdown until={new Date(5 * 36e5)} label="Auto-approves" now={now} />)
    expect(container.firstElementChild!.className).toContain('bg-warning-bg')
  })
})

describe('layout', () => {
  it('Screen has one h1, Back and the footer action', () => {
    const onBack = vi.fn()
    const onPay = vi.fn()
    render(
      <Screen title="Pay for the shoot" onBack={onBack} footer={{ primary: { label: 'Pay ₹1,36,926', onClick: onPay, variant: 'lime' } }}>
        body
      </Screen>,
    )
    expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1)
    fireEvent.click(screen.getByRole('button', { name: 'Back' }))
    fireEvent.click(screen.getByRole('button', { name: 'Pay ₹1,36,926' }))
    expect(onBack).toHaveBeenCalled()
    expect(onPay).toHaveBeenCalled()
  })
  it('ActionBar shows the total next to the action', () => {
    render(<ActionBar total={{ label: 'Due today', amount: <Money value={48000} /> }} primary={{ label: 'Approve', onClick: () => {} }} />)
    expect(screen.getByText('Due today')).toBeTruthy()
    expect(screen.getByText('₹48,000')).toBeTruthy()
  })
  it('AppShell keeps the same items, in order, in both navs and marks the current one', () => {
    const onNavigate = vi.fn()
    render(
      <AppShell active="money" onNavigate={onNavigate} nav={[{ key: 'home', label: 'Home', icon: Home }, { key: 'money', label: 'Money', icon: Wallet, count: 2 }]}>
        <div />
      </AppShell>,
    )
    const navs = screen.getAllByRole('navigation', { name: 'Main', hidden: true })
    expect(navs).toHaveLength(2)
    for (const n of navs) expect([...n.querySelectorAll('button')].map((b) => b.textContent?.replace(/\d.*/, ''))).toEqual(['Home', 'Money'])
    expect(screen.getAllByRole('button', { current: 'page', hidden: true })).toHaveLength(2)
    fireEvent.click(screen.getAllByText('Home')[0])
    expect(onNavigate).toHaveBeenCalledWith('home')
  })
})

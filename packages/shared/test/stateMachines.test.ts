import { describe, expect, it } from 'vitest'
import { transition, type ShootContext } from '../src'
import { rupees } from './fixtures/prdCrew'

const READY: ShootContext = {
  allRolesPicked: true,
  withinBudgetOrGapAccepted: true,
  allSigned: true,
  contractTotal: rupees(136926),
  escrowReceived: rupees(136926),
  today: '2026-12-17',
  shootDate: '2026-12-17',
  allSharesSettled: true,
}

describe('shoot', () => {
  it('walks the happy path from draft to completed when every guard is met', () => {
    const events = ['match', 'send_contract', 'all_signed', 'request_funding', 'funds_received', 'start_day', 'wrap', 'deliver', 'approve', 'complete'] as const
    const path = ['draft']
    for (const e of events) {
      const r = transition('shoot', path.at(-1)!, e, READY)
      expect(r).toMatchObject({ ok: true })
      if (r.ok) path.push(r.to)
    }
    expect(path).toEqual(['draft', 'matched', 'contract_sent', 'signed', 'funding_requested', 'funded', 'live', 'wrapped', 'delivered', 'approved', 'completed'])
  })

  it.each([
    ['matched', 'send_contract', { allRolesPicked: false }, /every role/i],
    ['matched', 'send_contract', { withinBudgetOrGapAccepted: false }, /budget/i],
    ['contract_sent', 'all_signed', { allSigned: false }, /signed/i],
    ['funding_requested', 'funds_received', { escrowReceived: rupees(100000) }, /contract total/i],
    ['funded', 'start_day', { today: '2026-12-16' }, /shoot date/i],
    ['approved', 'complete', { allSharesSettled: false }, /share/i],
  ] as const)('blocks %s → %s when the guard fails', (from, event, override, reason) => {
    const r = transition('shoot', from, event, { ...READY, ...override })
    expect(r.ok).toBe(false)
    if (!r.ok) expect(r.reason).toMatch(reason)
  })

  it('needs no context for a move without a guard, and refuses a guarded move without one', () => {
    expect(transition('shoot', 'draft', 'match')).toEqual({ ok: true, to: 'matched' })
    expect(transition('shoot', 'contract_sent', 'all_signed')).toMatchObject({ ok: false })
  })

  it('refuses a jump that skips steps', () => {
    expect(transition('shoot', 'draft', 'funds_received', READY)).toMatchObject({ ok: false })
  })

  it.each(['draft', 'matched', 'contract_sent', 'signed', 'funding_requested', 'funded'])('can cancel a %s shoot', (from) => {
    expect(transition('shoot', from, 'cancel', READY)).toEqual({ ok: true, to: 'cancelled' })
  })

  it.each(['live', 'wrapped', 'delivered', 'approved', 'completed', 'cancelled'])('cannot cancel a %s shoot', (from) => {
    expect(transition('shoot', from, 'cancel', READY)).toMatchObject({ ok: false })
  })
})

describe('share', () => {
  const LINE = { amount: rupees(56640), contractLine: rupees(56640) }

  it('moves from pending to paid: secured at funding, queued by its trigger, approved by ops, paid by the bank', () => {
    const events = ['secure', 'queue', 'approve', 'pay', 'paid'] as const
    const path = ['pending']
    for (const e of events) {
      const r = transition('share', path.at(-1)!, e, LINE)
      expect(r).toMatchObject({ ok: true })
      if (r.ok) path.push(r.to)
    }
    expect(path).toEqual(['pending', 'secured', 'queued', 'approved', 'paying', 'paid'])
  })

  it('refuses ops approval for more than the contract line', () => {
    const r = transition('share', 'queued', 'approve', { amount: rupees(60000), contractLine: rupees(56640) })
    expect(r).toMatchObject({ ok: false, reason: expect.stringMatching(/contract line/i) })
  })

  it.each([
    ['secured', 'refund', 'refunded'],
    ['queued', 'hold', 'held'],
    ['approved', 'hold', 'held'],
    ['held', 'release_hold', 'queued'],
    ['paying', 'payout_failed', 'approved'],
  ] as const)('%s --%s--> %s', (from, event, to) => {
    expect(transition('share', from, event, LINE)).toEqual({ ok: true, to })
  })

  it.each(['paid', 'refunded'])('a %s share cannot move again', (from) => {
    expect(transition('share', from, 'queue', LINE)).toMatchObject({ ok: false })
    expect(transition('share', from, 'refund', LINE)).toMatchObject({ ok: false })
  })
})

describe('payout', () => {
  it('moves requested → processing → paid', () => {
    const a = transition('payout', 'requested', 'process', {})
    expect(a).toEqual({ ok: true, to: 'processing' })
    expect(transition('payout', 'processing', 'succeed', {})).toEqual({ ok: true, to: 'paid' })
  })

  it('retries a bank-side failure the same day', () => {
    expect(transition('payout', 'processing', 'fail', {})).toEqual({ ok: true, to: 'failed' })
    expect(transition('payout', 'failed', 'retry', { failure: 'bank' })).toEqual({ ok: true, to: 'processing' })
  })

  it('does not retry when the account details are wrong; the supplier must fix them', () => {
    const r = transition('payout', 'failed', 'retry', { failure: 'account' })
    expect(r).toMatchObject({ ok: false, reason: expect.stringMatching(/bank details/i) })
  })
})

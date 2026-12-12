import type { Paise } from './money'

export type TransitionResult<S> = { ok: true; to: S } | { ok: false; reason: string }

interface Machine<S extends string, E extends string, C> {
  noun: string
  moves: Record<E, [from: S[], to: S]>
  /** Each guard returns the reason a move is blocked, or null when it may go ahead. */
  guards: Partial<Record<E, (c: C) => string | null>>
}

function run<S extends string, E extends string, C>(m: Machine<S, E, C>, state: string, event: E, ctx?: C): TransitionResult<S> {
  const move = m.moves[event]
  if (!move || !move[0].includes(state as S)) return { ok: false, reason: `Cannot ${event} a ${m.noun} that is ${state}` }
  const guard = m.guards[event]
  if (guard && !ctx) return { ok: false, reason: `Cannot ${event} without checking its conditions` }
  const blocked = guard?.(ctx as C)
  return blocked ? { ok: false, reason: blocked } : { ok: true, to: move[1] }
}

/* ---------- Shoot ---------- */

export type ShootState =
  | 'draft' | 'matched' | 'contract_sent' | 'signed' | 'funding_requested' | 'funded'
  | 'live' | 'wrapped' | 'delivered' | 'approved' | 'completed' | 'cancelled'

export type ShootEvent =
  | 'match' | 'send_contract' | 'all_signed' | 'request_funding' | 'funds_received'
  | 'start_day' | 'wrap' | 'deliver' | 'approve' | 'complete' | 'cancel'

export interface ShootContext {
  allRolesPicked: boolean
  withinBudgetOrGapAccepted: boolean
  allSigned: boolean
  contractTotal: Paise
  escrowReceived: Paise
  today: string
  shootDate: string
  allSharesSettled: boolean
}

const SHOOT: Machine<ShootState, ShootEvent, ShootContext> = {
  noun: 'shoot',
  moves: {
    match: [['draft'], 'matched'],
    send_contract: [['matched'], 'contract_sent'],
    all_signed: [['contract_sent'], 'signed'],
    request_funding: [['signed'], 'funding_requested'],
    funds_received: [['funding_requested'], 'funded'],
    start_day: [['funded'], 'live'],
    wrap: [['live'], 'wrapped'],
    deliver: [['wrapped'], 'delivered'],
    approve: [['delivered'], 'approved'],
    complete: [['approved'], 'completed'],
    cancel: [['draft', 'matched', 'contract_sent', 'signed', 'funding_requested', 'funded'], 'cancelled'],
  },
  guards: {
    send_contract: (c) =>
      !c.allRolesPicked ? 'Pick someone for every role first'
      : !c.withinBudgetOrGapAccepted ? 'The crew is over budget; accept the gap or swap picks'
      : null,
    all_signed: (c) => (c.allSigned ? null : 'Not every supplier has signed'),
    funds_received: (c) => (c.escrowReceived >= c.contractTotal ? null : 'Funds received are less than the contract total'),
    start_day: (c) => (c.today === c.shootDate ? null : 'Shoot day starts only on the shoot date'),
    complete: (c) => (c.allSharesSettled ? null : 'Every share must be paid out or refunded'),
  },
}

/* ---------- Share (one per payee) ---------- */

export type ShareState = 'pending' | 'secured' | 'queued' | 'approved' | 'paying' | 'paid' | 'refunded' | 'held'
export type ShareEvent = 'secure' | 'queue' | 'approve' | 'pay' | 'paid' | 'refund' | 'hold' | 'release_hold' | 'payout_failed'

export interface ShareContext {
  amount: Paise
  contractLine: Paise
}

const SHARE: Machine<ShareState, ShareEvent, ShareContext> = {
  noun: 'share',
  moves: {
    secure: [['pending'], 'secured'],
    queue: [['secured'], 'queued'],
    approve: [['queued'], 'approved'],
    pay: [['approved'], 'paying'],
    paid: [['paying'], 'paid'],
    /** No-show, or the brand cancelled 72+ hours before. */
    refund: [['secured'], 'refunded'],
    /** Brand dispute or ops hold. */
    hold: [['queued', 'approved'], 'held'],
    release_hold: [['held'], 'queued'],
    /** Bank rejected the payout; the money stays in escrow until the bank details are fixed. */
    payout_failed: [['paying'], 'approved'],
  },
  guards: {
    approve: (c) => (c.amount <= c.contractLine ? null : 'Release is more than the contract line'),
  },
}

/* ---------- Payout ---------- */

export type PayoutState = 'requested' | 'processing' | 'paid' | 'failed'
export type PayoutEvent = 'process' | 'succeed' | 'fail' | 'retry'

export interface PayoutContext {
  /** Why the last attempt failed: the bank's side, or the supplier's account details. */
  failure?: 'bank' | 'account'
}

const PAYOUT: Machine<PayoutState, PayoutEvent, PayoutContext> = {
  noun: 'payout',
  moves: {
    process: [['requested'], 'processing'],
    succeed: [['processing'], 'paid'],
    fail: [['processing'], 'failed'],
    retry: [['failed'], 'processing'],
  },
  guards: {
    retry: (c) => (c.failure === 'bank' ? null : 'The supplier must fix their bank details before a new payout'),
  },
}

/* ---------- Entry point ---------- */

export function transition(machine: 'shoot', state: string, event: ShootEvent, ctx?: ShootContext): TransitionResult<ShootState>
export function transition(machine: 'share', state: string, event: ShareEvent, ctx?: ShareContext): TransitionResult<ShareState>
export function transition(machine: 'payout', state: string, event: PayoutEvent, ctx?: PayoutContext): TransitionResult<PayoutState>
export function transition(machine: 'shoot' | 'share' | 'payout', state: string, event: string, ctx?: unknown): TransitionResult<string> {
  if (machine === 'shoot') return run(SHOOT, state, event as ShootEvent, ctx as ShootContext)
  if (machine === 'share') return run(SHARE, state, event as ShareEvent, ctx as ShareContext)
  return run(PAYOUT, state, event as PayoutEvent, ctx as PayoutContext)
}

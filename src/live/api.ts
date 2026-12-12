/** Thin client for the Crew API, served on the same origin under /api. */
export class ApiError extends Error {
  constructor(public status: number, message: string) {
    super(message)
  }
}

async function call<T>(method: 'GET' | 'POST', path: string, body?: unknown): Promise<T> {
  const res = await fetch(`/api${path}`, {
    method,
    credentials: 'same-origin',
    headers: body === undefined ? undefined : { 'content-type': 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body),
  })
  const data = await res.json().catch(() => ({}))
  if (!res.ok) throw new ApiError(res.status, data.error ?? 'Something went wrong. Try again.')
  return data as T
}

export const api = {
  get: <T>(path: string) => call<T>('GET', path),
  post: <T>(path: string, body?: unknown) => call<T>('POST', path, body ?? {}),
}

export type RoleId = 'studio' | 'photo' | 'mua' | 'gear' | 'assist'

export interface Me {
  id: string
  phone: string
  name: string | null
  staff?: boolean
  orgs: { id: string; kind: 'agency' | 'supplier'; name: string; role: string }[]
}

export interface ShootSummary {
  id: string
  brand: string
  idea: string
  date: string
  state: string
  /** Paise; 0 before a crew is matched. */
  total: number
  budget: number
  crew: number
}

export interface ContractLine {
  id: string
  role: RoleId
  supplier: string
  /** Paise. */
  fee: number
  gst: number
  stage: 'wrap' | 'approval'
  status: 'pending' | 'signed' | 'declined'
  share?: { state: ShareState; checkedInAt: string | null; trigger: string | null } | null
}

export type ShareState = 'pending' | 'secured' | 'queued' | 'approved' | 'paying' | 'paid' | 'refunded' | 'held'

export interface Delivery { link: string; count: number | null; changeRounds: number; changeNote: string | null; deliveredAt?: string | null; autoApproveAt?: string | null }

export interface Booking {
  id: string
  shootId: string
  brand: string
  idea: string
  date: string
  city: string
  shootState: string
  role: RoleId
  fee: number
  gst: number
  stage: 'wrap' | 'approval'
  status: 'pending' | 'signed' | 'declined'
  agency: string
  paymentScore: string
  share: { state: ShareState; checkedInAt: string | null; fee: number; gst: number } | null
  delivery: Delivery | null
  dispute: Dispute | null
}

export interface TimelineEvent { kind: string; actor: string; text: string; at: string }

export interface BrandView {
  brand: string
  idea: string
  date: string
  city: string
  agency: string
  state: string
  lines: { role: RoleId; supplier: string; fee: number; gst: number; stage: 'wrap' | 'approval' }[]
  fees: number
  gstOnFees: number
  platformFee: number
  platformGst: number
  total: number
  fundingMode: 'bank' | 'credit' | null
  dispute: Dispute | null
  received: number
  refunded: number
  escrow: { accountNumber: string; ifsc: string; name: string } | null
  offers: CreditOffer[]
  delivery: Delivery | null
}

export interface Dispute { by: string; reason: string }

export interface CreditOffer { id: string; status: 'offered' | 'accepted' | 'declined'; nbfc: string; days: number; annualRate: number; amount: number; interest: number; totalRepayable: number; reason: string | null }

export interface Payout { id: string; brand: string; date: string; state: 'requested' | 'processing' | 'paid' | 'failed'; speed: 'standard' | 'same_day'; gross: number; tds: number; gstTcs: number; speedFee: number; net: number; utr: string | null; failure: string | null; at: string }

export interface SupplierMoney { speed: 'standard' | 'same_day'; paid: number; secured: number; shares: { id: string; brand: string; date: string; state: ShareState; amount: number }[]; payouts: Payout[] }

export interface Inbox { unread: number; items: { id: string; text: string; link: string | null; read: boolean; at: string }[] }

export type ReleaseItem =
  | { kind: 'share'; id: string; state: 'queued' | 'held'; supplier: string; role: RoleId; brand: string; shootId: string; date: string; trigger: string; fee: number; gst: number; holdReason: string | null; evidence: { checkedIn: boolean; checkedInAt: string | null; deliveryLink: string | null; contractLine: number } }
  | { kind: 'failed_payout'; id: string; state: 'failed'; supplier: string; brand: string; shootId: string; net: number; failure: string }

export interface SupplierMe {
  id: string
  name: string
  role: RoleId
  fee: number
  rating: number
  jobs: number
  status: 'live' | 'under_review'
  kyc: { status: 'verified' | 'failed'; pan: string; bank: string; ifsc: string; reason?: string | null } | null
}

export interface MatchResult {
  id: string
  brand: string
  idea: string
  date: string
  /** Paise. */
  budget: number
  state: string
  /** Paise. */
  total: number
  /** Paise over budget; 0 when the crew fits. */
  gap: number
  lines?: ContractLine[]
  contractTotal?: number | null
  fundingMode?: 'bank' | 'credit' | null
  dispute?: Dispute | null
  brandLink?: string | null
  escrow?: { accountNumber: string; ifsc: string; received: number; refunded: number } | null
  delivery?: Delivery | null
  timeline?: TimelineEvent[]
  picks: { role: RoleId; supplier: { id: string; name: string; fee: number; rating: number; jobs: number } | null }[]
}

/** Turns what a person types into +91XXXXXXXXXX, or null if it is not a 10-digit mobile number. */
export function toIndianMobile(input: string): string | null {
  const digits = input.replace(/\D/g, '').replace(/^(91|0)(?=\d{10}$)/, '')
  return /^[6-9]\d{9}$/.test(digits) ? `+91${digits}` : null
}

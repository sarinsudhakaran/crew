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
}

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
}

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
  picks: { role: RoleId; supplier: { id: string; name: string; fee: number; rating: number; jobs: number } | null }[]
}

/** Turns what a person types into +91XXXXXXXXXX, or null if it is not a 10-digit mobile number. */
export function toIndianMobile(input: string): string | null {
  const digits = input.replace(/\D/g, '').replace(/^(91|0)(?=\d{10}$)/, '')
  return /^[6-9]\d{9}$/.test(digits) ? `+91${digits}` : null
}

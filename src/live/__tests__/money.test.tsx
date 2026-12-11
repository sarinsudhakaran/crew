// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { LiveRoutes } from '../LiveApp'

afterEach(() => { cleanup(); vi.unstubAllGlobals() })
const json = (status: number, body: unknown) => new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } })
const at = (path: string) => render(<MemoryRouter initialEntries={[path]}><LiveRoutes /></MemoryRouter>)

const BRAND = {
  brand: 'Kora Jewellery', idea: 'Festive campaign', date: '2027-01-08', city: 'Mumbai', agency: 'Frame & Co.', state: 'funding_requested',
  lines: [{ role: 'studio', supplier: 'Lower Parel Loft', fee: 3600000, gst: 648000, stage: 'wrap' }],
  fees: 3600000, gstOnFees: 648000, platformFee: 180000, platformGst: 32400, total: 4460400, fundingMode: null, received: 0, refunded: 0,
  escrow: { accountNumber: '22231234567890', ifsc: 'CREW0000001', name: 'Crew Escrow – Kora Jewellery' }, offers: [], delivery: null,
}

describe('brand page', () => {
  it('shows the escrow account, and funds with a pay-later offer after the brand accepts the key facts', async () => {
    const calls: string[] = []
    vi.stubGlobal('fetch', vi.fn(async (url: string, init?: RequestInit) => {
      const path = url.replace(/^\/api/, ''); calls.push(`${init?.method ?? 'GET'} ${path}`)
      if (path === '/demo') return json(404, {})
      if (path === '/brand/tok_abcdefghijklmnop') return json(200, BRAND)
      if (path === '/brand/tok_abcdefghijklmnop/credit') return json(200, { id: 'o1', status: 'offered', nbfc: 'Demo Finance Ltd (NBFC)', days: 60, annualRate: 0.18, amount: 4460400, interest: 132000, totalRepayable: 4592400, reason: null })
      if (path === '/brand/tok_abcdefghijklmnop/credit/o1/accept') return json(200, { ...BRAND, state: 'funded', fundingMode: 'credit', received: 4460400 })
      return json(404, { error: 'Not found' })
    }))
    at('/b/tok_abcdefghijklmnop')
    expect(await screen.findByText('22231234567890')).toBeTruthy()

    fireEvent.click(screen.getByText(/pay later: 30, 60 or 90 days/i))
    fireEvent.change(screen.getByLabelText(/brand gstin/i), { target: { value: '27aapfu0939f1zv' } })
    fireEvent.click(screen.getByRole('button', { name: /check my offer/i }))
    expect(await screen.findByText('You repay')).toBeTruthy()

    const accept = screen.getByRole('button', { name: /accept and fund/i }) as HTMLButtonElement
    expect(accept.disabled).toBe(true)
    fireEvent.click(screen.getByText(/i have read the key fact statement/i))
    fireEvent.click(accept)
    expect(await screen.findByText(/fully funded/i)).toBeTruthy()
    expect(calls).toContain('POST /brand/tok_abcdefghijklmnop/credit/o1/accept')
  })
})

describe('ops console', () => {
  it('approves a queued payout against its evidence', async () => {
    let queue: unknown[] = [{ kind: 'share', id: 'sh1', state: 'queued', supplier: 'Bandra Light Studio', role: 'studio', brand: 'Lumen Skin', shootId: 's1', date: '2026-12-17', trigger: 'wrap', fee: 2800000, gst: 504000, holdReason: null, evidence: { checkedIn: true, checkedInAt: '2026-12-17T03:40:00Z', deliveryLink: null, contractLine: 3304000 } }]
    const calls: string[] = []
    vi.stubGlobal('fetch', vi.fn(async (url: string, init?: RequestInit) => {
      const path = url.replace(/^\/api/, ''); calls.push(`${init?.method ?? 'GET'} ${path}`)
      if (path === '/me') return json(200, { id: 'u9', phone: '+919820000004', name: 'Neha (Crew ops)', staff: true, orgs: [] })
      if (path === '/ops/releases') return json(200, queue)
      if (path === '/ops/suppliers' || path === '/ops/shoots' || path === '/ops/disputes') return json(200, [])
      if (path === '/inbox') return json(200, { unread: 0, items: [] })
      if (path === '/ops/shares/sh1/approve') { queue = []; return json(200, { state: 'paid' }) }
      return json(404, { error: 'Not found' })
    }))
    at('/app')
    expect(await screen.findByText(/checked in, shoot wrapped/i)).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: /approve ₹33,040/i }))
    expect(await screen.findByText(/queue is clear/i)).toBeTruthy()
    expect(calls).toContain('POST /ops/shares/sh1/approve')
  })
})

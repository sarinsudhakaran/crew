// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { LiveRoutes } from '../LiveApp'

afterEach(cleanup)

const json = (status: number, body: unknown) => new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } })

function fakeSupplierApi() {
  const calls: { method: string; path: string; body?: any }[] = []
  const state = {
    kyc: null as any,
    booking: { id: 'b1', shootId: 's1', brand: 'Lumen Skin', idea: 'Skincare lookbook', date: '2026-12-17', city: 'Mumbai', shootState: 'contract_sent', role: 'photo', fee: 4800000, gst: 864000, stage: 'approval', status: 'pending', agency: 'Frame & Co.', paymentScore: 'New' },
  }
  const fetchMock = vi.fn(async (url: string, init?: RequestInit) => {
    const method = init?.method ?? 'GET'
    const path = url.replace(/^\/api/, '')
    const body = init?.body ? JSON.parse(String(init.body)) : undefined
    calls.push({ method, path, body })
    if (path === '/me') return json(200, { id: 'u2', phone: '+919820000002', name: 'Sameer Rao', orgs: [{ id: 'o2', kind: 'supplier', name: 'Sameer Rao', role: 'owner' }] })
    if (path === '/supplier') return json(200, { id: 'o2', name: 'Sameer Rao', role: 'photo', fee: 4800000, rating: 4.9, jobs: 72, status: 'live', kyc: state.kyc })
    if (path === '/bookings') return json(200, [state.booking])
    if (path === '/supplier/kyc') { state.kyc = { status: 'verified', pan: 'ABCDE••••F', bank: '••••6789', ifsc: 'HDFC0001234' }; return json(200, state.kyc) }
    if (path === '/bookings/b1/sign') {
      if (!state.kyc) return json(409, { error: 'Verify your PAN and bank account before you sign.' })
      state.booking = { ...state.booking, status: 'signed' }; return json(200, { ok: true })
    }
    return json(404, { error: 'Not found' })
  })
  return { calls, state, fetchMock }
}

let api: ReturnType<typeof fakeSupplierApi>
beforeEach(() => { api = fakeSupplierApi(); vi.stubGlobal('fetch', api.fetchMock) })
const at = (path: string) => render(<MemoryRouter initialEntries={[path]}><LiveRoutes /></MemoryRouter>)
const type = async (label: RegExp, value: string) => fireEvent.change(await screen.findByLabelText(label), { target: { value } })

describe('supplier app', () => {
  it('shows a booking request, asks for the PAN and bank check, then signs', async () => {
    at('/app')
    expect(await screen.findByRole('heading', { name: /your bookings/i })).toBeTruthy()
    fireEvent.click(await screen.findByRole('link', { name: /lumen skin/i }))

    expect(await screen.findByText('Frame & Co.')).toBeTruthy()
    expect(screen.getByText(/after the brand approves the images/i)).toBeTruthy()
    fireEvent.click(await screen.findByRole('button', { name: /verify pan and bank/i }))

    await type(/^pan/i, 'abcde1234f')
    await type(/account number/i, '50100123456789')
    await type(/ifsc/i, 'hdfc0001234')
    fireEvent.click(await screen.findByRole('button', { name: /^verify$/i }))

    fireEvent.click(await screen.findByRole('button', { name: /sign the contract/i }))
    expect(await screen.findByText(/you signed/i)).toBeTruthy()
    expect(api.calls.find((c) => c.path === '/supplier/kyc')?.body).toEqual({ pan: 'ABCDE1234F', accountNumber: '50100123456789', ifsc: 'HDFC0001234' })
  })
})

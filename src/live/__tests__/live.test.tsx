// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { LiveRoutes } from '../LiveApp'

afterEach(cleanup)

type Call = { method: string; path: string; body?: any }

/** A tiny stand-in for the Crew API at the network boundary. */
function fakeApi() {
  const calls: Call[] = []
  const MATCHED = {
    id: 's1', brand: 'Lumen Skin', idea: 'Skincare lookbook', date: '2026-12-17', budget: 15000000, state: 'matched', total: 13904400, gap: 0,
    picks: [
      { role: 'studio', supplier: { id: 'x1', name: 'Bandra Light Studio', fee: 2800000, rating: 4.8, jobs: 64 } },
      { role: 'photo', supplier: { id: 'x2', name: 'Sameer Rao', fee: 4800000, rating: 4.9, jobs: 72 } },
    ],
  }
  const state = {
    loggedIn: false, orgs: [] as any[], demo: false, shoots: [] as any[], s1: null as any,
    s3: { id: 's3', brand: 'Nimbu Sodas', idea: 'Summer reels', date: '2027-01-22', budget: 12000000, state: 'draft', total: 0, gap: 0, picks: [{ role: 'studio', supplier: null }] } as any,
  }
  const json = (status: number, body: unknown) => new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } })
  const fetchMock = vi.fn(async (url: string, init?: RequestInit) => {
    const method = init?.method ?? 'GET'
    const path = url.replace(/^\/api/, '')
    const body = init?.body ? JSON.parse(String(init.body)) : undefined
    calls.push({ method, path, body })
    if (path === '/me') return state.loggedIn ? json(200, { id: 'u1', phone: '+919820000001', name: null, orgs: state.orgs }) : json(401, { error: 'Log in first.' })
    if (path === '/demo') return state.demo ? json(200, { code: '123456', accounts: [{ phone: '+919820000001', name: 'Riya Kapoor', role: 'Producer at Frame & Co.' }] }) : json(404, { error: 'Not found' })
    if (path === '/auth/logout') { state.loggedIn = false; return json(200, { ok: true }) }
    if (path === '/auth/otp/start') return json(200, { sent: true })
    if (path === '/auth/otp/verify') { state.loggedIn = true; return json(200, { user: { id: 'u1' } }) }
    if (path === '/agencies') { state.orgs = [{ id: 'a1', kind: 'agency', name: body.name, role: 'owner' }]; return json(201, { id: 'a1', name: body.name, city: 'Mumbai', role: 'owner' }) }
    if (path === '/shoots' && method === 'GET') return json(200, state.shoots)
    if (path === '/shoots') return json(201, { id: 's1', state: 'draft' })
    if (path === '/shoots/s1/match') { state.s1 = MATCHED; return json(200, MATCHED) }
    if (path === '/shoots/s1/contract') {
      state.s1 = { ...state.s1, state: 'contract_sent', lines: [
        { id: 'l1', role: 'studio', supplier: 'Bandra Light Studio', fee: 2800000, gst: 504000, stage: 'wrap', status: 'signed' },
        { id: 'l2', role: 'photo', supplier: 'Sameer Rao', fee: 4800000, gst: 864000, stage: 'approval', status: 'pending' },
      ] }
      return json(200, state.s1)
    }
    if (path === '/shoots/s1') return json(200, state.s1)
    if (path === '/shoots/s3/match') { state.s3 = { ...state.s3, state: 'matched', total: 9000000, picks: [{ role: 'studio', supplier: { id: 'x9', name: 'Powai White Box', fee: 2000000, rating: 4.3, jobs: 9 } }] }; return json(200, state.s3) }
    if (path === '/shoots/s3') return json(200, state.s3)
    return json(404, { error: 'Not found' })
  })
  return { calls, state, fetchMock, MATCHED }
}

let api: ReturnType<typeof fakeApi>
beforeEach(() => { api = fakeApi(); vi.stubGlobal('fetch', api.fetchMock) })

const at = (path: string) => render(<MemoryRouter initialEntries={[path]}><LiveRoutes /></MemoryRouter>)
const type = async (label: RegExp, value: string) => fireEvent.change(await screen.findByLabelText(label), { target: { value } })

describe('live app', () => {
  it('logs in with phone and code; a new user picks "I run shoots" and sets up their agency', async () => {
    at('/app')
    await type(/mobile number/i, '98200 00001')
    fireEvent.click(await screen.findByRole('button', { name: /send code/i }))
    await type(/6-digit code/i, '123456')
    fireEvent.click(await screen.findByRole('button', { name: /log in/i }))

    expect(await screen.findByRole('heading', { name: /how will you use crew/i })).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: /continue/i }))
    expect(await screen.findByRole('heading', { name: /set up your agency/i })).toBeTruthy()
    expect(api.calls.find((c) => c.path === '/auth/otp/start')?.body).toEqual({ phone: '+919820000001' })
    expect(api.calls.find((c) => c.path === '/auth/otp/verify')?.body).toEqual({ phone: '+919820000001', code: '123456' })
  })

  it('turns a brief into a matched crew with the brand total', async () => {
    api.state.loggedIn = true
    api.state.orgs = [{ id: 'a1', kind: 'agency', name: 'Frame & Co.', role: 'owner' }]
    at('/app/brief')
    await type(/brand/i, 'Lumen Skin')
    await type(/what is the shoot/i, 'Skincare lookbook')
    await type(/shoot date/i, '2026-12-17')
    await type(/budget/i, '150000')
    fireEvent.click(await screen.findByRole('button', { name: /find my crew/i }))

    expect(await screen.findByText('Sameer Rao')).toBeTruthy()
    expect(screen.getByText('Bandra Light Studio')).toBeTruthy()
    expect(screen.getAllByText('₹1,39,044').length).toBeGreaterThan(0)
    const brief = api.calls.find((c) => c.path === '/shoots')?.body
    expect(brief).toMatchObject({ agencyId: 'a1', brand: 'Lumen Skin', city: 'Mumbai', date: '2026-12-17', budget: 15000000 })
    expect(brief.roles.map((r: { role: string }) => r.role)).toEqual(['studio', 'photo', 'mua', 'gear', 'assist'])
  })

  it('logs in with one tap as a demo account and lands on their shoots', async () => {
    api.state.demo = true
    api.state.orgs = [{ id: 'a1', kind: 'agency', name: 'Frame & Co.', role: 'owner' }]
    at('/app/login')
    fireEvent.click(await screen.findByRole('button', { name: /riya kapoor/i }))
    expect(await screen.findByRole('heading', { name: /your shoots/i })).toBeTruthy()
    expect(api.calls.find((c) => c.path === '/auth/otp/verify')?.body).toEqual({ phone: '+919820000001', code: '123456' })
  })

  it('shows the agency\'s shoots, opens one, and finds a crew for a draft', async () => {
    api.state.loggedIn = true
    api.state.orgs = [{ id: 'a1', kind: 'agency', name: 'Frame & Co.', role: 'owner' }]
    api.state.shoots = [
      { id: 's1', brand: 'Lumen Skin', idea: 'Skincare lookbook', date: '2026-12-17', state: 'matched', total: 13904400, budget: 15000000, crew: 5 },
      { id: 's3', brand: 'Nimbu Sodas', idea: 'Summer reels', date: '2027-01-22', state: 'draft', total: 0, budget: 12000000, crew: 0 },
    ]
    api.state.s1 = api.MATCHED
    at('/app')
    expect(await screen.findByRole('heading', { name: /your shoots/i })).toBeTruthy()
    expect(screen.getByText('Crew matched')).toBeTruthy()
    expect(screen.getByText('Draft')).toBeTruthy()

    fireEvent.click(screen.getByRole('link', { name: /nimbu sodas/i }))
    fireEvent.click(await screen.findByRole('button', { name: /find my crew/i }))
    expect(await screen.findByText('Powai White Box')).toBeTruthy()
  })

  it('logs out back to the login screen', async () => {
    api.state.loggedIn = true
    api.state.orgs = [{ id: 'a1', kind: 'agency', name: 'Frame & Co.', role: 'owner' }]
    at('/app/brief')
    fireEvent.click(await screen.findByRole('button', { name: /log out/i }))
    expect(await screen.findByRole('heading', { name: /log in to crew/i })).toBeTruthy()
  })

  it('sends the contract from a matched shoot and shows who still has to sign', async () => {
    api.state.loggedIn = true
    api.state.orgs = [{ id: 'a1', kind: 'agency', name: 'Frame & Co.', role: 'owner' }]
    api.state.s1 = { ...api.MATCHED, lines: [] }
    at('/app/shoots/s1')
    fireEvent.click(await screen.findByRole('button', { name: /send contract/i }))
    expect(await screen.findByText(/1 of 2 signed/i)).toBeTruthy()
    expect(screen.getByText('Waiting to sign')).toBeTruthy()
  })
})

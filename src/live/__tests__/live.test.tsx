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
  const state = { loggedIn: false, orgs: [] as any[], demo: false }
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
    if (path === '/shoots') return json(201, { id: 's1', state: 'draft' })
    if (path === '/shoots/s1/match') return json(200, {
      id: 's1', state: 'matched', total: 13904400, gap: 0,
      picks: [
        { role: 'studio', supplier: { id: 'x1', name: 'Bandra Light Studio', fee: 2800000, rating: 4.8, jobs: 64 } },
        { role: 'photo', supplier: { id: 'x2', name: 'Sameer Rao', fee: 4800000, rating: 4.9, jobs: 72 } },
      ],
    })
    return json(404, { error: 'Not found' })
  })
  return { calls, state, fetchMock }
}

let api: ReturnType<typeof fakeApi>
beforeEach(() => { api = fakeApi(); vi.stubGlobal('fetch', api.fetchMock) })

const at = (path: string) => render(<MemoryRouter initialEntries={[path]}><LiveRoutes /></MemoryRouter>)
const type = async (label: RegExp, value: string) => fireEvent.change(await screen.findByLabelText(label), { target: { value } })

describe('live app', () => {
  it('logs in with phone and code, then asks a new user to set up their agency', async () => {
    at('/app')
    await type(/mobile number/i, '98200 00001')
    fireEvent.click(await screen.findByRole('button', { name: /send code/i }))
    await type(/6-digit code/i, '123456')
    fireEvent.click(await screen.findByRole('button', { name: /log in/i }))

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

  it('logs in with one tap as a demo account and lands on a new brief', async () => {
    api.state.demo = true
    api.state.orgs = [{ id: 'a1', kind: 'agency', name: 'Frame & Co.', role: 'owner' }]
    at('/app/login')
    fireEvent.click(await screen.findByRole('button', { name: /riya kapoor/i }))
    expect(await screen.findByRole('heading', { name: /new brief/i })).toBeTruthy()
    expect(api.calls.find((c) => c.path === '/auth/otp/verify')?.body).toEqual({ phone: '+919820000001', code: '123456' })
  })

  it('logs out back to the login screen', async () => {
    api.state.loggedIn = true
    api.state.orgs = [{ id: 'a1', kind: 'agency', name: 'Frame & Co.', role: 'owner' }]
    at('/app/brief')
    fireEvent.click(await screen.findByRole('button', { name: /log out/i }))
    expect(await screen.findByRole('heading', { name: /log in to crew/i })).toBeTruthy()
  })
})

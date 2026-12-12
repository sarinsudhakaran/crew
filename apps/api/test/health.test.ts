import { describe, expect, it } from 'vitest'
import { testApp } from './helpers'

describe('GET /health', () => {
  it('reports ok when the database answers', async () => {
    const app = await testApp()
    const res = await app.inject({ method: 'GET', url: '/api/health' })
    expect(res.statusCode).toBe(200)
    expect(res.json()).toEqual({ ok: true, db: 'up' })
  })
})

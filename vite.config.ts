/// <reference types="vitest/config" />
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { fileURLToPath, URL } from 'node:url'

export default defineConfig({
  plugins: [react()],
  resolve: { alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) } },
  // API tests start an in-memory Postgres per file; the first test in a file pays for it.
  test: { testTimeout: 20_000 },
  // The API serves /api on the same origin in production; in dev, forward it to the local API.
  server: { proxy: { '/api': 'http://localhost:4000' } },
})

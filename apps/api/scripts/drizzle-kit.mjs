// npm keeps drizzle-orm inside apps/api/node_modules while drizzle-kit is hoisted to the root,
// and drizzle-kit imports drizzle-orm from its own folder. Run it from a copy beside drizzle-orm.
import { cpSync, rmSync } from 'node:fs'
import { spawnSync } from 'node:child_process'
import { createRequire } from 'node:module'
import { dirname, join } from 'node:path'

const require = createRequire(import.meta.url)
const kit = dirname(require.resolve('drizzle-kit'))
const local = join(import.meta.dirname, '..', 'node_modules', 'drizzle-kit')
if (kit !== local) cpSync(kit, local, { recursive: true })
const r = spawnSync(process.execPath, [join(local, 'bin.cjs'), ...process.argv.slice(2)], { stdio: 'inherit' })
if (kit !== local) rmSync(local, { recursive: true, force: true })
process.exit(r.status ?? 1)

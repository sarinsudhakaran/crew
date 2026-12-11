import { PGlite } from '@electric-sql/pglite'
import { sql } from 'drizzle-orm'
import { drizzle as drizzlePglite } from 'drizzle-orm/pglite'
import { drizzle as drizzlePg } from 'drizzle-orm/node-postgres'
import { migrate as migratePg } from 'drizzle-orm/node-postgres/migrator'
import { migrate as migratePglite } from 'drizzle-orm/pglite/migrator'
import { mkdirSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import type { PgDatabase, PgQueryResultHKT } from 'drizzle-orm/pg-core'
import pg from 'pg'

export type Db = PgDatabase<PgQueryResultHKT>

const migrationsFolder = fileURLToPath(new URL('../drizzle', import.meta.url))

/**
 * `memory://` or a folder path → in-process Postgres (PGlite) for dev and tests.
 * `postgres://…` → a real Postgres server.
 * Migrations run on every start, so a fresh database is ready to use.
 */
export async function createDb({ url }: { url: string }): Promise<Db> {
  if (url.startsWith('postgres://') || url.startsWith('postgresql://')) {
    const db = drizzlePg(new pg.Pool({ connectionString: url }))
    await migratePg(db, { migrationsFolder })
    return db as unknown as Db
  }
  if (url !== 'memory://') mkdirSync(url, { recursive: true })
  return migratedPglite(new PGlite(url === 'memory://' ? undefined : url))
}

/** Migrates an existing PGlite instance and wraps it; tests clone a migrated template this way. */
export async function migratedPglite(client: PGlite, { migrated = false } = {}): Promise<Db> {
  const db = drizzlePglite(client)
  if (!migrated) await migratePglite(db, { migrationsFolder })
  return db as unknown as Db
}

export async function dbUp(db: Db): Promise<boolean> {
  try {
    await db.execute(sql`select 1`)
    return true
  } catch {
    return false
  }
}

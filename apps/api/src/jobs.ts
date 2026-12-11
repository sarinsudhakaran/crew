import { stubEscrow } from './adapters/escrow'
import { stubNbfc } from './adapters/nbfc'
import type { Db } from './db'
import { runDueJobs, type MoneyDeps } from './money'

/** Runs every due timer once. The server calls this every minute. */
export function runJobs(db: Db, now = new Date(), deps: Partial<MoneyDeps> = {}) {
  return runDueJobs({ db, escrow: stubEscrow, nbfc: stubNbfc, clock: () => now, ...deps }, now)
}

import { stubEscrow } from './adapters/escrow'
import { logMessenger, type Messenger } from './adapters/messenger'
import { stubNbfc } from './adapters/nbfc'
import type { Db } from './db'
import { runDueJobs, type MoneyDeps } from './money'

/** Runs every due timer once. The server calls this every minute. */
export function runJobs(db: Db, now = new Date(), deps: Partial<MoneyDeps> & { messenger?: Messenger; publicUrl?: string } = {}) {
  return runDueJobs({ db, escrow: stubEscrow, nbfc: stubNbfc, clock: () => now, messenger: logMessenger, ...deps }, now)
}

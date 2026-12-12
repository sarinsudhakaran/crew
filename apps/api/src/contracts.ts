import { gstOn, supplierScore, transition, type ShootContext } from '@crew/shared'
import { and, asc, eq, inArray, ne } from 'drizzle-orm'
import type { Db } from './db'
import { contractLines, memberships, orgs, shootRoles, shoots, supplierBusyDates, supplierKyc, supplierProfiles } from './schema'
import type { Shoot } from './shoots'

type Result<T = unknown> = ({ ok: true } & T) | { ok: false; status: number; reason: string }

/** Full shoot context with neutral values; callers fill in what their move checks. */
export const shootCtx = (c: Partial<ShootContext>): ShootContext => ({
  allRolesPicked: false, withinBudgetOrGapAccepted: false, allSigned: false, contractTotal: 0, escrowReceived: 0,
  today: '', shootDate: '', allSharesSettled: false, ...c,
})

const stageFor = (role: string) => (role === 'photo' ? 'approval' : 'wrap') as 'approval' | 'wrap'

/** Sends one contract with a line per picked supplier, and moves the shoot to contract_sent. */
export async function sendContract(db: Db, shoot: Shoot, { gap }: { gap: number }): Promise<Result> {
  const roles = await db.select().from(shootRoles).where(eq(shootRoles.shootId, shoot.id)).orderBy(asc(shootRoles.position))
  const step = transition('shoot', shoot.state, 'send_contract', shootCtx({
    allRolesPicked: roles.every((r) => r.have || r.supplierOrgId),
    withinBudgetOrGapAccepted: gap === 0,
  }))
  if (!step.ok) return { ok: false, status: 409, reason: step.reason }
  const picked = roles.filter((r) => r.supplierOrgId)
  const profiles = await db.select().from(supplierProfiles).where(inArray(supplierProfiles.orgId, picked.map((r) => r.supplierOrgId!)))
  const byOrg = new Map(profiles.map((p) => [p.orgId, p]))
  await db.transaction(async (tx) => {
    await tx.insert(contractLines).values(picked.map((r) => {
      const p = byOrg.get(r.supplierOrgId!)!
      return { shootId: shoot.id, role: r.role, supplierOrgId: p.orgId, fee: p.fee, gst: gstOn(p.fee, p.gstRegistered), stage: stageFor(r.role) }
    }))
    await tx.update(shoots).set({ state: step.to }).where(eq(shoots.id, shoot.id))
  })
  return { ok: true }
}

/** The supplier businesses this person belongs to. */
export async function supplierOrgsOf(db: Db, userId: string) {
  const rows = await db
    .select({ id: orgs.id })
    .from(memberships)
    .innerJoin(orgs, eq(orgs.id, memberships.orgId))
    .where(and(eq(memberships.userId, userId), eq(orgs.kind, 'supplier')))
  return rows.map((r) => r.id)
}

export async function lineFor(db: Db, userId: string, lineId: string) {
  const [line] = await db.select().from(contractLines).where(eq(contractLines.id, lineId))
  if (!line || !(await supplierOrgsOf(db, userId)).includes(line.supplierOrgId)) return null
  return line
}

export async function signLine(db: Db, userId: string, lineId: string): Promise<Result> {
  const line = await lineFor(db, userId, lineId)
  if (!line) return { ok: false, status: 404, reason: 'Booking not found.' }
  if (line.status !== 'pending') return { ok: false, status: 409, reason: 'This booking is no longer waiting for you.' }
  const [kyc] = await db.select().from(supplierKyc).where(eq(supplierKyc.orgId, line.supplierOrgId))
  if (kyc?.status !== 'verified') return { ok: false, status: 409, reason: 'Verify your PAN and bank account before you sign.' }
  await db.update(contractLines).set({ status: 'signed', signedAt: new Date(), signedBy: userId }).where(eq(contractLines.id, line.id))
  await advanceIfAllSigned(db, line.shootId)
  return { ok: true }
}

async function advanceIfAllSigned(db: Db, shootId: string) {
  const [shoot] = await db.select().from(shoots).where(eq(shoots.id, shootId))
  const roles = await db.select().from(shootRoles).where(eq(shootRoles.shootId, shootId))
  const active = await db.select().from(contractLines).where(and(eq(contractLines.shootId, shootId), ne(contractLines.status, 'declined')))
  const allSigned = roles.every((r) => r.have || active.some((l) => l.role === r.role && l.supplierOrgId === r.supplierOrgId && l.status === 'signed'))
  const step = transition('shoot', shoot.state, 'all_signed', shootCtx({ allSigned }))
  if (step.ok) await db.update(shoots).set({ state: step.to }).where(eq(shoots.id, shootId))
}

export async function declineLine(db: Db, userId: string, lineId: string): Promise<Result> {
  const line = await lineFor(db, userId, lineId)
  if (!line) return { ok: false, status: 404, reason: 'Booking not found.' }
  if (line.status !== 'pending') return { ok: false, status: 409, reason: 'This booking is no longer waiting for you.' }
  await db.transaction(async (tx) => {
    await tx.update(contractLines).set({ status: 'declined' }).where(eq(contractLines.id, line.id))
    await tx.update(shootRoles).set({ supplierOrgId: null }).where(and(eq(shootRoles.shootId, line.shootId), eq(shootRoles.role, line.role), eq(shootRoles.supplierOrgId, line.supplierOrgId)))
  })
  return { ok: true }
}

/** Picks the best free supplier for a reopened role who has not declined this shoot, and adds their line. */
export async function replaceRole(db: Db, shoot: Shoot, role: string): Promise<Result> {
  if (shoot.state !== 'contract_sent') return { ok: false, status: 409, reason: 'Replacements happen while the contract is out for signing.' }
  const [slot] = await db.select().from(shootRoles).where(and(eq(shootRoles.shootId, shoot.id), eq(shootRoles.role, role as never)))
  if (!slot || slot.have || slot.supplierOrgId) return { ok: false, status: 409, reason: 'That role is not open.' }
  const tried = (await db.select({ id: contractLines.supplierOrgId }).from(contractLines).where(eq(contractLines.shootId, shoot.id))).map((r) => r.id)
  const busy = (await db.select({ id: supplierBusyDates.orgId }).from(supplierBusyDates).where(eq(supplierBusyDates.date, shoot.date))).map((r) => r.id)
  const candidates = (await db.select().from(supplierProfiles).where(and(eq(supplierProfiles.role, role as never), eq(supplierProfiles.city, shoot.city))))
    .filter((p) => p.verified && p.live && !tried.includes(p.orgId) && !busy.includes(p.orgId))
    .sort((a, b) => supplierScore(b) - supplierScore(a))
  const next = candidates[0]
  if (!next) return { ok: false, status: 409, reason: 'No one else is free on that date.' }
  await db.transaction(async (tx) => {
    await tx.update(shootRoles).set({ supplierOrgId: next.orgId }).where(and(eq(shootRoles.shootId, shoot.id), eq(shootRoles.position, slot.position)))
    await tx.insert(contractLines).values({ shootId: shoot.id, role: slot.role, supplierOrgId: next.orgId, fee: next.fee, gst: gstOn(next.fee, next.gstRegistered), stage: stageFor(slot.role) })
  })
  return { ok: true }
}


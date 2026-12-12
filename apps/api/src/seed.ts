import type { Db } from './db'
import { and, eq } from 'drizzle-orm'
import { contractLines, memberships, orgs, shares, shootRoles, shoots, supplierBusyDates, supplierKyc, supplierProfiles, users } from './schema'
import { sendContract } from './contracts'
import { stubEscrow } from './adapters/escrow'
import { stubNbfc } from './adapters/nbfc'
import { approve, checkIn, deliver, receiveFunds, releaseShare, requestFunding, startDay, wrap, type MoneyDeps } from './money'
import { createShoot, matchShoot } from './shoots'

export type RoleId = 'studio' | 'photo' | 'mua' | 'gear' | 'assist'

export interface NewSupplier {
  name: string
  role: RoleId
  /** Day rate in paise. */
  fee: number
  city?: string
  rating?: number
  jobs?: number
  gstRegistered?: boolean
  verified?: boolean
  live?: boolean
  busyDates?: string[]
  /** Resident individual (TDS exemption applies). Defaults to true. */
  individual?: boolean
}

/** Adds a person to an organisation. */
export async function addMember(db: Db, m: { orgId: string; userId: string; role: 'owner' | 'producer' | 'finance' | 'member' }) {
  await db.insert(memberships).values(m).onConflictDoNothing()
}

/** Adds a supplier business with a live, verified profile unless told otherwise. */
export async function addSupplier(db: Db, s: NewSupplier) {
  const city = s.city ?? 'Mumbai'
  const [org] = await db.insert(orgs).values({ kind: 'supplier', name: s.name, city }).returning()
  await db.insert(supplierProfiles).values({
    orgId: org.id,
    role: s.role,
    city,
    fee: s.fee,
    rating: s.rating ?? 4.5,
    jobs: s.jobs ?? 20,
    gstRegistered: s.gstRegistered ?? false,
    verified: s.verified ?? true,
    live: s.live ?? true,
    individual: s.individual ?? true,
  })
  if (s.busyDates?.length) await db.insert(supplierBusyDates).values(s.busyDates.map((date) => ({ orgId: org.id, date })))
  return org
}

const rupees = (n: number) => n * 100

/** Mumbai pilot dataset (spec FND-2): 10 studios, 5 gear houses, 30 crew. Fictional businesses. */
const DEMO: NewSupplier[] = [
  // Studios
  ...([
    ['Bandra Light Studio', 28000, 4.8, 64], ['Andheri Cyc Room', 22000, 4.5, 31], ['Lower Parel Loft', 36000, 4.9, 80],
    ['Juhu Daylight House', 32000, 4.7, 45], ['Goregaon Stage 3', 18000, 4.2, 12], ['Khar Window Studio', 26000, 4.6, 38],
    ['Worli Sea Room', 40000, 4.8, 52], ['Powai White Box', 20000, 4.3, 9], ['Colaba Courtyard', 34000, 4.7, 27],
    ['Malad Prop Floor', 19000, 4.1, 6],
  ] as const).map(([name, fee, rating, jobs]) => ({ name, role: 'studio' as const, fee: rupees(fee), rating, jobs, gstRegistered: true })),
  // Gear houses
  ...([
    ['Lensworks Rentals', 14000, 4.7, 70], ['Grip & Glow', 11000, 4.4, 33], ['Prime Kit Mumbai', 18000, 4.8, 58],
    ['Strobe Street', 9000, 4.2, 15], ['Flag & Frame', 12500, 4.5, 41],
  ] as const).map(([name, fee, rating, jobs]) => ({ name, role: 'gear' as const, fee: rupees(fee), rating, jobs, gstRegistered: true })),
  // Photographers
  ...([
    ['Sameer Rao', 48000, 4.9, 72, true], ['Kavya Iyer', 55000, 4.8, 61, true], ['Arjun Dsouza', 38000, 4.6, 34, true],
    ['Neha Kulkarni', 42000, 4.7, 47, true], ['Rohan Bhatt', 30000, 4.4, 18, false], ['Tara Sethi', 65000, 4.9, 80, true],
    ['Imran Shaikh', 34000, 4.5, 25, false], ['Meera Pillai', 46000, 4.7, 52, true], ['Dev Malhotra', 27000, 4.2, 8, false],
    ['Ananya Ghosh', 40000, 4.6, 29, true], ['Kabir Nair', 52000, 4.8, 66, true, false], ['Pooja Rane', 36000, 4.5, 21, false, false],
  ] as const).map(([name, fee, rating, jobs, gstRegistered, verified = true]) => ({ name, role: 'photo' as const, fee: rupees(fee), rating, jobs, gstRegistered, verified })),
  // Makeup and hair
  ...([
    ['Ira Menon', 16000, 4.8, 58], ['Sana Qureshi', 14000, 4.6, 40], ['Ritu Chawla', 20000, 4.9, 71], ['Nisha Patel', 12000, 4.3, 14],
    ['Farah Khan Studio', 22000, 4.7, 49], ['Leena Joshi', 11000, 4.2, 7], ['Aisha Mirza', 15000, 4.5, 26], ['Gauri Deshpande', 18000, 4.7, 44],
    ['Zoya Ali', 13000, 4.4, 19], ['Priya Sawant', 17000, 4.6, 35],
  ] as const).map(([name, fee, rating, jobs]) => ({ name, role: 'mua' as const, fee: rupees(fee), rating, jobs })),
  // Assistant pairs
  ...([
    ['Two assistants', 8000, 4.7, 55], ['Set Hands Duo', 7000, 4.5, 30], ['Grip Pair Mumbai', 9000, 4.8, 62], ['Light Crew Two', 6000, 4.2, 11],
    ['Run & Rig', 7500, 4.4, 24], ['Second Unit Pair', 10000, 4.9, 77], ['Cable Buddies', 5500, 4.1, 5], ['Frame Assist', 8500, 4.6, 39],
  ] as const).map(([name, fee, rating, jobs]) => ({ name, role: 'assist' as const, fee: rupees(fee), rating, jobs })),
]

/** One-tap logins shown on the login screen in demo mode. */
export const DEMO_ACCOUNTS: { phone: string | null; name: string; role: string }[] = [
  { phone: '+919820000001', name: 'Riya Kapoor', role: 'Producer at Frame & Co.' },
  { phone: '+919820000002', name: 'Sameer Rao', role: 'Photographer · a booking request is waiting' },
  { phone: '+919820000003', name: 'Ira Menon', role: 'Makeup and hair · PAN and bank not verified yet' },
  { phone: '+919820000004', name: 'Neha Joshi', role: 'Crew ops · releases payouts' },
  /** No number: the login screen makes a fresh one each time, so sign-up always starts empty. */
  { phone: null, name: 'New user', role: 'Starts from sign-up' },
]

/** Riya owns Frame & Co. Safe to run again. */
async function seedDemoAccounts(db: Db) {
  const [riya] = await db
    .insert(users)
    .values({ phone: DEMO_ACCOUNTS[0].phone!, name: DEMO_ACCOUNTS[0].name })
    .onConflictDoUpdate({ target: users.phone, set: { name: DEMO_ACCOUNTS[0].name } })
    .returning()
  const [owned] = await db
    .select({ id: orgs.id })
    .from(memberships)
    .innerJoin(orgs, eq(orgs.id, memberships.orgId))
    .where(and(eq(memberships.userId, riya.id), eq(orgs.kind, 'agency')))
  let agencyId = owned?.id
  if (!agencyId) {
    const [agency] = await db
      .insert(orgs)
      .values({ kind: 'agency', name: 'Frame & Co.', city: 'Mumbai', workEmail: 'riya@frameandco.in', typicalBudget: rupees(150000) })
      .returning()
    await db.insert(memberships).values({ orgId: agency.id, userId: riya.id, role: 'owner' })
    agencyId = agency.id
  }

  // A ready-made history: two matched shoots and one draft.
  const [anyShoot] = await db.select({ id: shoots.id }).from(shoots).where(eq(shoots.agencyId, agencyId)).limit(1)
  if (anyShoot) return
  const all: RoleId[] = ['studio', 'photo', 'mua', 'gear', 'assist']
  const base = { agencyId, createdBy: riya.id, city: 'Mumbai' }
  const lumen = await createShoot(db, { ...base, brand: 'Lumen Skin', idea: 'Skincare launch lookbook, 4 looks, 20 retouched images, 6-month social rights', date: '2026-12-17', budget: rupees(150000), roles: all.map((role) => ({ role })) })
  const kora = await createShoot(db, { ...base, brand: 'Kora Jewellery', idea: 'Festive campaign, 6 looks, print and social', date: '2027-01-08', budget: rupees(250000), roles: all.map((role) => ({ role, have: role === 'assist' })) })
  await createShoot(db, { ...base, brand: 'Nimbu Sodas', idea: 'Summer social reels, 3 flavours, studio and props', date: '2027-01-22', budget: rupees(120000), roles: ['studio', 'photo', 'gear'].map((role) => ({ role: role as RoleId })) })
  await matchShoot(db, lumen)
  await matchShoot(db, kora)
}

/** Gives a demo person a login on an existing supplier business. */
async function linkSupplierLogin(db: Db, phone: string, name: string, kyc: boolean) {
  const [user] = await db.insert(users).values({ phone, name }).onConflictDoUpdate({ target: users.phone, set: { name } }).returning()
  const [org] = await db.select({ id: orgs.id }).from(orgs).where(and(eq(orgs.kind, 'supplier'), eq(orgs.name, name)))
  if (!org) return
  await addMember(db, { orgId: org.id, userId: user.id, role: 'owner' })
  if (kyc) await db.insert(supplierKyc).values({ orgId: org.id, status: 'verified', panMasked: 'ABCDE••••F', bankLast4: '6789', ifsc: 'HDFC0001234' }).onConflictDoNothing()
}

/** Lumen Skin's contract is out: studio, gear and assistants have signed; Sameer and Ira have not. */
async function seedDemoContract(db: Db) {
  const [lumen] = await db.select().from(shoots).where(eq(shoots.brand, 'Lumen Skin')).limit(1)
  if (!lumen || lumen.state !== 'matched') return
  if (!(await sendContract(db, lumen, { gap: 0 })).ok) return
  for (const role of ['studio', 'gear', 'assist'] as const) {
    await db.update(contractLines).set({ status: 'signed', signedAt: new Date() }).where(and(eq(contractLines.shootId, lumen.id), eq(contractLines.role, role)))
  }
}

const demoDeps = (db: Db): MoneyDeps => ({ db, escrow: stubEscrow, nbfc: stubNbfc, clock: () => new Date(), demoDates: true })

async function signAll(db: Db, shootId: string) {
  await db.update(contractLines).set({ status: 'signed', signedAt: new Date() }).where(eq(contractLines.shootId, shootId))
  await db.update(shoots).set({ state: 'signed' }).where(eq(shoots.id, shootId))
}

/** Kora Jewellery: everyone signed and the brand funded by bank transfer. Ready for shoot day. */
async function seedFundedKora(db: Db) {
  const [kora] = await db.select().from(shoots).where(and(eq(shoots.brand, 'Kora Jewellery'), eq(shoots.state, 'matched'))).limit(1)
  if (!kora) return
  const deps = demoDeps(db)
  if (!(await sendContract(db, kora, { gap: 0 })).ok) return
  await signAll(db, kora.id)
  const [fresh] = await db.select().from(shoots).where(eq(shoots.id, kora.id))
  const [riya] = await db.select().from(users).where(eq(users.phone, DEMO_ACCOUNTS[0].phone!))
  await requestFunding(deps, fresh, riya.id)
  const [funding] = await db.select().from(shoots).where(eq(shoots.id, kora.id))
  await receiveFunds(deps, funding, { source: 'bank', amount: funding.contractTotal!, utr: 'HDFCN52026121100481' })
}

/** Saanjh Ethnic: a finished shoot from November with Sameer on camera, every supplier paid. */
async function seedCompletedShoot(db: Db) {
  const [riya] = await db.select().from(users).where(eq(users.phone, DEMO_ACCOUNTS[0].phone!))
  const [agency] = await db.select({ id: orgs.id }).from(memberships).innerJoin(orgs, eq(orgs.id, memberships.orgId)).where(and(eq(memberships.userId, riya.id), eq(orgs.kind, 'agency')))
  const [done] = await db.select({ id: shoots.id }).from(shoots).where(and(eq(shoots.agencyId, agency.id), eq(shoots.brand, 'Saanjh Ethnic')))
  const [sameer] = await db.select({ id: orgs.id }).from(orgs).where(and(eq(orgs.kind, 'supplier'), eq(orgs.name, 'Sameer Rao')))
  if (done || !sameer) return
  const deps = demoDeps(db)
  const shoot = await createShoot(db, { agencyId: agency.id, createdBy: riya.id, city: 'Mumbai', brand: 'Saanjh Ethnic', idea: 'Wedding-season lookbook, 8 looks, 40 images', date: '2026-11-20', budget: rupees(130000), roles: (['studio', 'photo', 'mua'] as RoleId[]).map((role) => ({ role })) })
  await matchShoot(db, shoot)
  await db.update(shootRoles).set({ supplierOrgId: sameer.id }).where(and(eq(shootRoles.shootId, shoot.id), eq(shootRoles.role, 'photo')))
  const load = async () => (await db.select().from(shoots).where(eq(shoots.id, shoot.id)))[0]
  if (!(await sendContract(db, await load(), { gap: 0 })).ok) return
  await signAll(db, shoot.id)
  await requestFunding(deps, await load(), riya.id)
  const funding = await load()
  await receiveFunds(deps, funding, { source: 'bank', amount: funding.contractTotal!, utr: 'ICICN52026111500217' })
  await startDay(deps, await load(), riya.id)
  const lines = await db.select().from(contractLines).where(eq(contractLines.shootId, shoot.id))
  for (const l of lines) await checkIn(deps, l.id, riya.id)
  await wrap(deps, await load(), riya.id)
  const photo = lines.find((l) => l.role === 'photo')!
  await deliver(deps, photo.id, riya.id, { link: 'https://drive.example.com/saanjh-final', count: 40 })
  await approve(deps, await load(), 'approval')
  const [neha] = await db.select().from(users).where(eq(users.phone, '+919820000004'))
  for (const sh of await db.select().from(shares).where(and(eq(shares.shootId, shoot.id), eq(shares.state, 'queued')))) await releaseShare(deps, sh.id, neha.id)
}

/** Seeds the Mumbai suppliers into an empty database and makes sure the demo accounts exist. */
export async function seedDemo(db: Db) {
  const [existing] = await db.select({ id: supplierProfiles.orgId }).from(supplierProfiles).limit(1)
  if (!existing) {
    const made = await db.insert(orgs).values(DEMO.map((s) => ({ kind: 'supplier' as const, name: s.name, city: 'Mumbai' }))).returning({ id: orgs.id })
    await db.insert(supplierProfiles).values(DEMO.map((s, i) => ({
      orgId: made[i].id, role: s.role, city: 'Mumbai', fee: s.fee, rating: s.rating ?? 4.5, jobs: s.jobs ?? 20,
      gstRegistered: s.gstRegistered ?? false, verified: s.verified ?? true, live: s.live ?? true,
    })))
  }
  await seedDemoAccounts(db)
  await linkSupplierLogin(db, '+919820000002', 'Sameer Rao', true)
  await linkSupplierLogin(db, '+919820000003', 'Ira Menon', false)
  await seedDemoContract(db)
  await db.insert(users).values({ phone: '+919820000004', name: 'Neha Joshi', staff: true }).onConflictDoUpdate({ target: users.phone, set: { staff: true, name: 'Neha Joshi' } })
  await seedFundedKora(db)
  await seedCompletedShoot(db)
  return { suppliers: existing ? 0 : DEMO.length }
}

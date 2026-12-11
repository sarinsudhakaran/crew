import { bigint, boolean, date, integer, pgEnum, pgTable, primaryKey, real, text, timestamp, uuid } from 'drizzle-orm/pg-core'

const id = () => uuid('id').primaryKey().defaultRandom()
const createdAt = () => timestamp('created_at', { withTimezone: true }).notNull().defaultNow()

export const users = pgTable('users', {
  id: id(),
  phone: text('phone').notNull().unique(),
  name: text('name'),
  createdAt: createdAt(),
})

export const otpChallenges = pgTable('otp_challenges', {
  id: id(),
  phone: text('phone').notNull(),
  codeHash: text('code_hash').notNull(),
  attempts: integer('attempts').notNull().default(0),
  expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
  usedAt: timestamp('used_at', { withTimezone: true }),
  createdAt: createdAt(),
})

export const sessions = pgTable('sessions', {
  /** sha256 of the token in the cookie; the token itself is never stored. */
  tokenHash: text('token_hash').primaryKey(),
  userId: uuid('user_id').notNull().references(() => users.id),
  expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
  createdAt: createdAt(),
})

export const orgKind = pgEnum('org_kind', ['agency', 'supplier'])
export const memberRole = pgEnum('member_role', ['owner', 'producer', 'finance', 'member'])

export const orgs = pgTable('orgs', {
  id: id(),
  kind: orgKind('kind').notNull(),
  name: text('name').notNull(),
  city: text('city').notNull(),
  workEmail: text('work_email'),
  /** Paise. */
  typicalBudget: bigint('typical_budget', { mode: 'number' }),
  createdAt: createdAt(),
})

export const memberships = pgTable(
  'memberships',
  {
    orgId: uuid('org_id').notNull().references(() => orgs.id),
    userId: uuid('user_id').notNull().references(() => users.id),
    role: memberRole('role').notNull(),
    createdAt: createdAt(),
  },
  (t) => [primaryKey({ columns: [t.orgId, t.userId] })],
)

export const roleId = pgEnum('role_id', ['studio', 'photo', 'mua', 'gear', 'assist'])

/** One per supplier business (an org of kind supplier). */
export const supplierProfiles = pgTable('supplier_profiles', {
  orgId: uuid('org_id').primaryKey().references(() => orgs.id),
  role: roleId('role').notNull(),
  city: text('city').notNull(),
  verified: boolean('verified').notNull().default(false),
  live: boolean('live').notNull().default(false),
  rating: real('rating').notNull().default(0),
  jobs: integer('jobs').notNull().default(0),
  /** Day rate in paise. */
  fee: bigint('fee', { mode: 'number' }).notNull(),
  gstRegistered: boolean('gst_registered').notNull().default(false),
})

export const supplierBusyDates = pgTable(
  'supplier_busy_dates',
  {
    orgId: uuid('org_id').notNull().references(() => orgs.id),
    date: date('date', { mode: 'string' }).notNull(),
  },
  (t) => [primaryKey({ columns: [t.orgId, t.date] })],
)

export const shootState = pgEnum('shoot_state', [
  'draft', 'matched', 'contract_sent', 'signed', 'funding_requested', 'funded',
  'live', 'wrapped', 'delivered', 'approved', 'completed', 'cancelled',
])

export const shoots = pgTable('shoots', {
  id: id(),
  agencyId: uuid('agency_id').notNull().references(() => orgs.id),
  createdBy: uuid('created_by').notNull().references(() => users.id),
  brand: text('brand').notNull(),
  idea: text('idea').notNull(),
  date: date('date', { mode: 'string' }).notNull(),
  city: text('city').notNull(),
  /** Paise, compared with the brand total. */
  budget: bigint('budget', { mode: 'number' }).notNull(),
  state: shootState('state').notNull().default('draft'),
  createdAt: createdAt(),
})

export const shootRoles = pgTable(
  'shoot_roles',
  {
    shootId: uuid('shoot_id').notNull().references(() => shoots.id),
    position: integer('position').notNull(),
    role: roleId('role').notNull(),
    /** The producer already has this role covered: no match, nothing in the total. */
    have: boolean('have').notNull().default(false),
    supplierOrgId: uuid('supplier_org_id').references(() => orgs.id),
  },
  (t) => [primaryKey({ columns: [t.shootId, t.position] })],
)

export const kycStatus = pgEnum('kyc_status', ['verified', 'failed'])

/** PAN and bank check result. Only masked values are stored. */
export const supplierKyc = pgTable('supplier_kyc', {
  orgId: uuid('org_id').primaryKey().references(() => orgs.id),
  status: kycStatus('status').notNull(),
  panMasked: text('pan_masked').notNull(),
  bankLast4: text('bank_last4').notNull(),
  ifsc: text('ifsc').notNull(),
  reason: text('reason'),
  checkedAt: timestamp('checked_at', { withTimezone: true }).notNull().defaultNow(),
})

export const payStage = pgEnum('pay_stage', ['wrap', 'approval'])
export const lineStatus = pgEnum('line_status', ['pending', 'signed', 'declined'])

/** One line per supplier on the shoot's single contract. */
export const contractLines = pgTable('contract_lines', {
  id: id(),
  shootId: uuid('shoot_id').notNull().references(() => shoots.id),
  role: roleId('role').notNull(),
  supplierOrgId: uuid('supplier_org_id').notNull().references(() => orgs.id),
  /** Paise. */
  fee: bigint('fee', { mode: 'number' }).notNull(),
  gst: bigint('gst', { mode: 'number' }).notNull(),
  stage: payStage('stage').notNull(),
  status: lineStatus('status').notNull().default('pending'),
  signedAt: timestamp('signed_at', { withTimezone: true }),
  signedBy: uuid('signed_by').references(() => users.id),
  createdAt: createdAt(),
})

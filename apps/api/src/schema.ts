import { bigint, boolean, date, integer, jsonb, pgEnum, pgTable, primaryKey, real, text, timestamp, uuid } from 'drizzle-orm/pg-core'

const id = () => uuid('id').primaryKey().defaultRandom()
const createdAt = () => timestamp('created_at', { withTimezone: true }).notNull().defaultNow()

export const users = pgTable('users', {
  id: id(),
  phone: text('phone').notNull().unique(),
  name: text('name'),
  /** Crew ops: profile review, releases, holds, timelines. */
  staff: boolean('staff').notNull().default(false),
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
  /** Resident individual or HUF: decides the TDS exemption. */
  individual: boolean('individual').notNull().default(true),
  payoutSpeed: text('payout_speed', { enum: ['standard', 'same_day'] }).notNull().default('standard'),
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
  /** Secret for the brand's link; set when funding is requested. */
  brandToken: text('brand_token').unique(),
  /** Paise; fixed when funding is requested. */
  contractTotal: bigint('contract_total', { mode: 'number' }),
  fundingMode: text('funding_mode', { enum: ['bank', 'credit'] }),
  deliveryLink: text('delivery_link'),
  imageCount: integer('image_count'),
  deliveredAt: timestamp('delivered_at', { withTimezone: true }),
  changeRounds: integer('change_rounds').notNull().default(0),
  changeNote: text('change_note'),
  fundingAlertSent: boolean('funding_alert_sent').notNull().default(false),
  /** Open dispute: who raised it (Brand or the supplier's name) and why. Cleared when ops resolves it. */
  disputeBy: text('dispute_by'),
  disputeReason: text('dispute_reason'),
  disputedAt: timestamp('disputed_at', { withTimezone: true }),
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

/** One escrow virtual account per shoot. */
export const escrowAccounts = pgTable('escrow_accounts', {
  shootId: uuid('shoot_id').primaryKey().references(() => shoots.id),
  accountNumber: text('account_number').notNull().unique(),
  ifsc: text('ifsc').notNull(),
  /** Paise credited so far. */
  received: bigint('received', { mode: 'number' }).notNull().default(0),
  /** Paise sent back to the brand (overfunding, refunds). */
  refunded: bigint('refunded', { mode: 'number' }).notNull().default(0),
})

export const inboundPayments = pgTable('inbound_payments', {
  id: id(),
  shootId: uuid('shoot_id').notNull().references(() => shoots.id),
  source: text('source', { enum: ['bank', 'nbfc'] }).notNull(),
  amount: bigint('amount', { mode: 'number' }).notNull(),
  utr: text('utr').notNull(),
  createdAt: createdAt(),
})

export const creditOffers = pgTable('credit_offers', {
  id: id(),
  shootId: uuid('shoot_id').notNull().references(() => shoots.id),
  nbfc: text('nbfc').notNull(),
  gstin: text('gstin').notNull(),
  status: text('status', { enum: ['offered', 'accepted', 'declined'] }).notNull(),
  days: integer('days').notNull(),
  annualRate: real('annual_rate').notNull(),
  amount: bigint('amount', { mode: 'number' }).notNull(),
  interest: bigint('interest', { mode: 'number' }).notNull(),
  totalRepayable: bigint('total_repayable', { mode: 'number' }).notNull(),
  reason: text('reason'),
  createdAt: createdAt(),
})

export const shareState = pgEnum('share_state', ['pending', 'secured', 'queued', 'approved', 'paying', 'paid', 'refunded', 'held'])

/** Each supplier's part of the escrow on one shoot. */
export const shares = pgTable('shares', {
  id: id(),
  shootId: uuid('shoot_id').notNull().references(() => shoots.id),
  lineId: uuid('line_id').notNull().unique().references(() => contractLines.id),
  supplierOrgId: uuid('supplier_org_id').notNull().references(() => orgs.id),
  /** Paise of fee due; can drop to half on a late cancellation. */
  fee: bigint('fee', { mode: 'number' }).notNull(),
  gst: bigint('gst', { mode: 'number' }).notNull(),
  state: shareState('state').notNull().default('pending'),
  checkedInAt: timestamp('checked_in_at', { withTimezone: true }),
  /** Why the share was queued: wrap, approval, auto_approval, cancellation. */
  trigger: text('trigger'),
  holdReason: text('hold_reason'),
  createdAt: createdAt(),
})

export const payouts = pgTable('payouts', {
  id: id(),
  shareId: uuid('share_id').notNull().references(() => shares.id),
  state: text('state', { enum: ['requested', 'processing', 'paid', 'failed'] }).notNull(),
  speed: text('speed', { enum: ['standard', 'same_day'] }).notNull(),
  gross: bigint('gross', { mode: 'number' }).notNull(),
  tds: bigint('tds', { mode: 'number' }).notNull(),
  gstTcs: bigint('gst_tcs', { mode: 'number' }).notNull(),
  speedFee: bigint('speed_fee', { mode: 'number' }).notNull(),
  net: bigint('net', { mode: 'number' }).notNull(),
  utr: text('utr'),
  failure: text('failure'),
  approvedBy: uuid('approved_by').references(() => users.id),
  createdAt: createdAt(),
})

/** Append-only shoot timeline; also the audit log. */
export const shootEvents = pgTable('shoot_events', {
  id: id(),
  shootId: uuid('shoot_id').notNull().references(() => shoots.id),
  actorId: uuid('actor_id').references(() => users.id),
  actor: text('actor').notNull(),
  kind: text('kind').notNull(),
  text: text('text').notNull(),
  detail: jsonb('detail'),
  createdAt: createdAt(),
})

export const ratings = pgTable('ratings', {
  shootId: uuid('shoot_id').notNull().references(() => shoots.id),
  fromOrgId: uuid('from_org_id').notNull().references(() => orgs.id),
  toOrgId: uuid('to_org_id').notNull().references(() => orgs.id),
  stars: integer('stars').notNull(),
  note: text('note'),
  createdAt: createdAt(),
}, (t) => [primaryKey({ columns: [t.shootId, t.fromOrgId, t.toOrgId] })])

export const notifications = pgTable('notifications', {
  id: id(),
  userId: uuid('user_id').notNull().references(() => users.id),
  text: text('text').notNull(),
  link: text('link'),
  readAt: timestamp('read_at', { withTimezone: true }),
  /** When the WhatsApp/SMS copy went out; null while it waits in the outbox. */
  sentAt: timestamp('sent_at', { withTimezone: true }),
  createdAt: createdAt(),
})

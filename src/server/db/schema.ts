import {
  boolean,
  date,
  doublePrecision,
  index,
  integer,
  json,
  numeric,
  pgEnum,
  pgTable,
  text,
  timestamp,
  varchar,
} from 'drizzle-orm/pg-core';

export const USER_ROLES = ['ADMIN', 'USER'] as const;
export const RECOMMENDATION_TYPES = [
  'PAUSE_CAMPAIGN',
  'SCALE_CAMPAIGN',
  'BUDGET_SHIFT',
  'COMPETITOR_PRICE',
  'PROMOTE_ORGANIC',
  'CREATE_BUNDLE',
] as const;
export const RECOMMENDATION_STATUSES = ['NEW', 'VIEWED', 'IN_PROGRESS', 'DONE', 'ARCHIVED'] as const;
export const RECOMMENDATION_PRIORITIES = ['P1', 'P2', 'P3', 'P4'] as const;
export const TASK_TYPES = [
  'QA_CHECK',
  'BUDGET_VERIFICATION',
  'CREATIVE_REVIEW',
  'PERFORMANCE_ANALYSIS',
  'MANUAL_ACTION',
  'OTHER',
] as const;
export const TASK_STATUSES = ['TODO', 'IN_PROGRESS', 'DONE', 'CANCELLED'] as const;
export const BUDGET_RECOMMENDATION_STATUSES = ['PENDING', 'APPROVED', 'REJECTED', 'EXPIRED'] as const;
export const BUDGET_ADJUSTMENT_STATUSES = ['PENDING', 'QUEUED', 'DISPATCHED', 'FAILED'] as const;

export const CLIENT_STATUSES = ['ACTIVE', 'PAUSED'] as const;
export const BILLING_MODES = ['AGENCY_PAYS', 'CLIENT_PAYS'] as const;
export const INVOICE_STATUSES = ['DRAFT', 'SENT', 'VOID'] as const;
export const INVOICE_ITEM_KINDS = ['SPEND', 'FEE', 'OTHER'] as const;
export const PAYMENT_METHODS = ['BANK_TRANSFER', 'CASH', 'CARD', 'CHEQUE', 'OTHER'] as const;

export type ClientStatus = (typeof CLIENT_STATUSES)[number];
export type BillingMode = (typeof BILLING_MODES)[number];
export type InvoiceItemKind = (typeof INVOICE_ITEM_KINDS)[number];
export type PaymentMethod = (typeof PAYMENT_METHODS)[number];

export type UserRole = (typeof USER_ROLES)[number];
export type RecommendationType = (typeof RECOMMENDATION_TYPES)[number];
export type RecommendationStatus = (typeof RECOMMENDATION_STATUSES)[number];
export type RecommendationPriority = (typeof RECOMMENDATION_PRIORITIES)[number];
export type TaskType = (typeof TASK_TYPES)[number];
export type TaskStatus = (typeof TASK_STATUSES)[number];
export type BudgetRecommendationStatus = (typeof BUDGET_RECOMMENDATION_STATUSES)[number];
export type BudgetAdjustmentStatus = (typeof BUDGET_ADJUSTMENT_STATUSES)[number];

export const clientStatusEnum = pgEnum('client_status', CLIENT_STATUSES);
export const billingModeEnum = pgEnum('billing_mode', BILLING_MODES);
export const invoiceStatusEnum = pgEnum('invoice_status', INVOICE_STATUSES);
export const invoiceItemKindEnum = pgEnum('invoice_item_kind', INVOICE_ITEM_KINDS);
export const paymentMethodEnum = pgEnum('payment_method', PAYMENT_METHODS);

export const userRoleEnum = pgEnum('user_role', USER_ROLES);
export const recommendationTypeEnum = pgEnum('recommendation_type', RECOMMENDATION_TYPES);
export const recommendationStatusEnum = pgEnum('recommendation_status', RECOMMENDATION_STATUSES);
export const recommendationPriorityEnum = pgEnum('recommendation_priority', RECOMMENDATION_PRIORITIES);
export const taskTypeEnum = pgEnum('task_type', TASK_TYPES);
export const taskStatusEnum = pgEnum('task_status', TASK_STATUSES);
export const budgetRecommendationStatusEnum = pgEnum(
  'budget_recommendation_status',
  BUDGET_RECOMMENDATION_STATUSES,
);
export const budgetAdjustmentStatusEnum = pgEnum('budget_adjustment_status', BUDGET_ADJUSTMENT_STATUSES);

const id = () =>
  varchar('id', { length: 36 })
    .primaryKey()
    .$defaultFn(() => crypto.randomUUID());
const createdAt = () => timestamp('created_at', { withTimezone: true }).notNull().defaultNow();
const updatedAt = () =>
  timestamp('updated_at', { withTimezone: true })
    .notNull()
    .defaultNow()
    .$onUpdate(() => new Date());
const money = (name: string) => numeric(name, { precision: 14, scale: 2, mode: 'number' });

export const users = pgTable('users', {
  id: id(),
  email: varchar('email', { length: 255 }).notNull().unique(),
  passwordHash: varchar('password_hash', { length: 255 }).notNull().default(''),
  role: userRoleEnum('role').notNull().default('USER'),
  createdAt: createdAt(),
});

export const clients = pgTable('clients', {
  id: id(),
  name: varchar('name', { length: 255 }).notNull(),
  company: varchar('company', { length: 255 }),
  phone: varchar('phone', { length: 50 }),
  email: varchar('email', { length: 255 }),
  address: text('address'),
  currency: varchar('currency', { length: 3 }).notNull(),
  monthlyBudget: money('monthly_budget'),
  status: clientStatusEnum('status').notNull().default('ACTIVE'),
  billingMode: billingModeEnum('billing_mode').notNull().default('AGENCY_PAYS'),
  feeFixed: money('fee_fixed').notNull().default(0),
  feePercent: numeric('fee_percent', { precision: 5, scale: 2, mode: 'number' }).notNull().default(0),
  createdAt: createdAt(),
  updatedAt: updatedAt(),
});

export const campaigns = pgTable('campaigns', {
  clientId: varchar('client_id', { length: 36 }).references(() => clients.id),
  id: id(),
  platform: varchar('platform', { length: 50 }).notNull(),
  name: varchar('name', { length: 255 }).notNull(),
  externalId: varchar('external_id', { length: 255 }).notNull().unique(),
  date: timestamp('date', { withTimezone: true }).notNull(),
  investment: doublePrecision('investment').notNull().default(0),
  revenue: doublePrecision('revenue').notNull().default(0),
  roas: doublePrecision('roas').notNull().default(0),
  impressions: integer('impressions').notNull().default(0),
  clicks: integer('clicks').notNull().default(0),
  conversions: integer('conversions').notNull().default(0),
  spent: doublePrecision('spent').notNull().default(0),
  status: varchar('status', { length: 50 }),
  objective: varchar('objective', { length: 100 }),
  budget: doublePrecision('budget'),
  targetAudience: json('target_audience').$type<unknown[]>(),
  geoTargeting: json('geo_targeting').$type<unknown[]>(),
  conversionTracking: boolean('conversion_tracking').notNull().default(false),
  adSets: json('ad_sets').$type<unknown[]>(),
});

export const products = pgTable('products', {
  id: id(),
  externalId: varchar('external_id', { length: 255 }).notNull().unique(),
  name: varchar('name', { length: 255 }).notNull(),
  price: doublePrecision('price').notNull().default(0),
  conversionRate: doublePrecision('conversion_rate').notNull().default(0),
});

export const sales = pgTable('sales', {
  id: id(),
  externalId: varchar('external_id', { length: 255 }).notNull().unique(),
  productId: varchar('product_id', { length: 36 }).references(() => products.id),
  quantity: integer('quantity').notNull().default(1),
  totalAmount: doublePrecision('total_amount').notNull().default(0),
  date: timestamp('date', { withTimezone: true }).notNull().defaultNow(),
});

export const recommendations = pgTable('recommendations', {
  id: id(),
  type: recommendationTypeEnum('type').notNull(),
  title: varchar('title', { length: 255 }).notNull(),
  description: text('description').notNull(),
  data: json('data').$type<Record<string, unknown>>().notNull().default({}),
  status: recommendationStatusEnum('status').notNull().default('NEW'),
  ownerId: varchar('owner_id', { length: 36 }).references(() => users.id),
  dueDate: date('due_date', { mode: 'string' }),
  priority: recommendationPriorityEnum('priority'),
  outcomeSummary: text('outcome_summary'),
  linkedTaskIds: json('linked_task_ids').$type<string[]>(),
  createdAt: createdAt(),
  updatedAt: updatedAt(),
});

export const recommendationActivities = pgTable(
  'recommendation_activities',
  {
    id: id(),
    recommendationId: varchar('recommendation_id', { length: 36 })
      .notNull()
      .references(() => recommendations.id),
    actorId: varchar('actor_id', { length: 36 }).references(() => users.id),
    fromStatus: varchar('from_status', { length: 50 }),
    toStatus: varchar('to_status', { length: 50 }),
    notes: text('notes'),
    changes: json('changes').$type<Record<string, unknown>>(),
    createdAt: createdAt(),
  },
  (t) => [index('recommendation_activities_rec_idx').on(t.recommendationId)],
);

export const automationPlaybooks = pgTable('automation_playbooks', {
  id: id(),
  name: varchar('name', { length: 255 }).notNull(),
  triggerStatus: varchar('trigger_status', { length: 50 }).notNull(),
  actions: json('actions').$type<unknown[]>(),
  isActive: boolean('is_active').notNull().default(true),
  createdAt: createdAt(),
});

export const tasks = pgTable('tasks', {
  id: id(),
  type: taskTypeEnum('type').notNull().default('OTHER'),
  title: varchar('title', { length: 255 }).notNull(),
  description: text('description'),
  status: taskStatusEnum('status').notNull().default('TODO'),
  ownerId: varchar('owner_id', { length: 36 }).references(() => users.id),
  dueDate: date('due_date', { mode: 'string' }),
  slaMinutes: integer('sla_minutes'),
  relatedRecommendationId: varchar('related_recommendation_id', { length: 36 }).references(
    () => recommendations.id,
  ),
  metadata: json('metadata').$type<Record<string, unknown>>(),
  completedAt: timestamp('completed_at', { withTimezone: true }),
  createdAt: createdAt(),
  updatedAt: updatedAt(),
});

export const aiAnalyses = pgTable(
  'ai_analyses',
  {
    id: id(),
    workspaceId: varchar('workspace_id', { length: 255 }).notNull(),
    analysisType: varchar('analysis_type', { length: 100 }).notNull(),
    provider: varchar('provider', { length: 50 }).notNull(),
    model: varchar('model', { length: 100 }).notNull(),
    prompt: text('prompt').notNull(),
    response: text('response').notNull(),
    inputSnapshot: json('input_snapshot').$type<Record<string, unknown>>().notNull().default({}),
    tokensUsed: integer('tokens_used'),
    latencyMs: integer('latency_ms').notNull().default(0),
    status: varchar('status', { length: 50 }).notNull().default('SUCCESS'),
    errorMessage: text('error_message'),
    createdAt: createdAt(),
    expiresAt: timestamp('expires_at', { withTimezone: true }),
  },
  (t) => [
    index('ai_analyses_workspace_idx').on(t.workspaceId),
    index('ai_analyses_type_idx').on(t.analysisType),
  ],
);

export const aiAnalysisOutcomes = pgTable(
  'ai_analysis_outcomes',
  {
    id: id(),
    analysisId: varchar('analysis_id', { length: 36 })
      .notNull()
      .references(() => aiAnalyses.id),
    implemented: boolean('implemented').notNull().default(false),
    impactMetric: varchar('impact_metric', { length: 100 }),
    impactValue: doublePrecision('impact_value'),
    notes: text('notes'),
    createdAt: createdAt(),
  },
  (t) => [index('ai_analysis_outcomes_analysis_idx').on(t.analysisId)],
);

export const aiAnalysisFeedback = pgTable(
  'ai_analysis_feedback',
  {
    id: id(),
    analysisId: varchar('analysis_id', { length: 36 })
      .notNull()
      .references(() => aiAnalyses.id),
    userId: varchar('user_id', { length: 36 }).notNull(),
    rating: integer('rating'),
    helpful: boolean('helpful'),
    comment: text('comment'),
    feedbackType: varchar('feedback_type', { length: 50 }),
    createdAt: createdAt(),
  },
  (t) => [index('ai_analysis_feedback_analysis_idx').on(t.analysisId)],
);

export const aiRequestLogs = pgTable(
  'ai_request_logs',
  {
    id: id(),
    workspaceId: varchar('workspace_id', { length: 255 }),
    provider: varchar('provider', { length: 50 }).notNull(),
    model: varchar('model', { length: 100 }).notNull(),
    tokensUsed: integer('tokens_used'),
    latencyMs: integer('latency_ms').notNull().default(0),
    status: varchar('status', { length: 50 }).notNull().default('SUCCESS'),
    errorMessage: text('error_message'),
    createdAt: createdAt(),
  },
  (t) => [index('ai_request_logs_workspace_idx').on(t.workspaceId)],
);

/** Unified persistence table for the scaffolded domain feature modules. */
export const featureRecords = pgTable(
  'feature_records',
  {
    id: id(),
    featureSlug: varchar('feature_slug', { length: 120 }).notNull(),
    name: varchar('name', { length: 255 }).notNull().default('Untitled'),
    config: json('config').$type<Record<string, unknown>>(),
    results: json('results').$type<Record<string, unknown>>(),
    isActive: boolean('is_active').notNull().default(true),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [index('feature_records_slug_idx').on(t.featureSlug)],
);

/** Runtime settings entered from the UI (AI keys, ad-platform tokens). Values are AES-GCM encrypted. */
export const appSettings = pgTable('app_settings', {
  key: varchar('key', { length: 120 }).primaryKey(),
  valueEncrypted: text('value_encrypted').notNull(),
  updatedBy: varchar('updated_by', { length: 36 }),
  updatedAt: updatedAt(),
});

/** Platform-level AI budget shift suggestions (feature 001 V1). */
export const budgetRecommendations = pgTable(
  'budget_recommendations',
  {
    id: id(),
    platform: varchar('platform', { length: 50 }).notNull(),
    status: budgetRecommendationStatusEnum('status').notNull().default('PENDING'),
    rationale: text('rationale').notNull(),
    suggestedDelta: doublePrecision('suggested_delta').notNull(),
    confidence: doublePrecision('confidence'),
    campaignId: varchar('campaign_id', { length: 36 }).references(() => campaigns.id),
    expiresAt: timestamp('expires_at', { withTimezone: true }),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [
    index('budget_recommendations_status_idx').on(t.status),
    index('budget_recommendations_platform_idx').on(t.platform),
  ],
);

/** Lifecycle of an approved budget shift (mock-dispatched in V1). */
export const budgetAdjustments = pgTable(
  'budget_adjustments',
  {
    id: id(),
    recommendationId: varchar('recommendation_id', { length: 36 })
      .notNull()
      .references(() => budgetRecommendations.id),
    status: budgetAdjustmentStatusEnum('status').notNull().default('PENDING'),
    autoApproved: boolean('auto_approved').notNull().default(false),
    actualDelta: doublePrecision('actual_delta').notNull(),
    approvedBy: varchar('approved_by', { length: 36 }).references(() => users.id),
    dispatchedAt: timestamp('dispatched_at', { withTimezone: true }),
    failureReason: text('failure_reason'),
    createdAt: createdAt(),
  },
  (t) => [
    index('budget_adjustments_created_idx').on(t.createdAt),
    index('budget_adjustments_recommendation_idx').on(t.recommendationId),
  ],
);

/** Who an invoice is addressed to or from, copied onto it so later edits don't rewrite history. */
export interface Party {
  name: string;
  company?: string | null;
  address?: string | null;
  email?: string | null;
  phone?: string | null;
  logoUrl?: string | null;
  paymentInstructions?: string | null;
}

export const invoices = pgTable(
  'invoices',
  {
    id: id(),
    number: varchar('number', { length: 20 }).notNull().unique(),
    clientId: varchar('client_id', { length: 36 })
      .notNull()
      .references(() => clients.id),
    currency: varchar('currency', { length: 3 }).notNull(),
    status: invoiceStatusEnum('status').notNull().default('DRAFT'),
    issueDate: date('issue_date', { mode: 'string' }).notNull(),
    dueDate: date('due_date', { mode: 'string' }).notNull(),
    discount: money('discount').notNull().default(0),
    taxPercent: numeric('tax_percent', { precision: 5, scale: 2, mode: 'number' }).notNull().default(0),
    notes: text('notes'),
    billTo: json('bill_to').$type<Party>().notNull(),
    /** Agency details, frozen when the invoice is sent. */
    agency: json('agency').$type<Party>(),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [index('invoices_client_idx').on(t.clientId)],
);

export const invoiceItems = pgTable(
  'invoice_items',
  {
    id: id(),
    invoiceId: varchar('invoice_id', { length: 36 })
      .notNull()
      .references(() => invoices.id),
    kind: invoiceItemKindEnum('kind').notNull().default('OTHER'),
    description: varchar('description', { length: 255 }).notNull(),
    quantity: numeric('quantity', { precision: 12, scale: 2, mode: 'number' }).notNull().default(1),
    unitAmount: money('unit_amount').notNull(),
    /** Set on a fee charged as a percent of ad spend; unitAmount is then derived from the spend lines. */
    percent: numeric('percent', { precision: 5, scale: 2, mode: 'number' }),
    /** False for information-only lines (ad spend the client pays the platform directly). */
    billable: boolean('billable').notNull().default(true),
    position: integer('position').notNull().default(0),
  },
  (t) => [index('invoice_items_invoice_idx').on(t.invoiceId)],
);

export const payments = pgTable(
  'payments',
  {
    id: id(),
    invoiceId: varchar('invoice_id', { length: 36 })
      .notNull()
      .references(() => invoices.id),
    amount: money('amount').notNull(),
    paidOn: date('paid_on', { mode: 'string' }).notNull(),
    method: paymentMethodEnum('method').notNull().default('BANK_TRANSFER'),
    reference: varchar('reference', { length: 255 }),
    createdAt: createdAt(),
  },
  (t) => [index('payments_invoice_idx').on(t.invoiceId)],
);

/** Last invoice number issued per year; only ever counts up, so numbers are never reused. */
export const invoiceCounters = pgTable('invoice_counters', {
  year: integer('year').primaryKey(),
  last: integer('last').notNull(),
});

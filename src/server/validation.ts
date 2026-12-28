import { z } from 'zod';
import {
  BILLING_MODES,
  CLIENT_STATUSES,
  RECOMMENDATION_PRIORITIES,
  RECOMMENDATION_STATUSES,
  TASK_STATUSES,
} from '@/server/db/schema';

const dateOnly = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Expected YYYY-MM-DD');

export const registerSchema = z.object({
  email: z.email().max(255),
  password: z.string().min(8, 'Password must be at least 8 characters').max(128),
});
export const loginSchema = z.object({ email: z.email(), password: z.string().min(1).max(128) });

export const periodQuery = z.object({ period: z.string().default('7d'), clientId: z.string().optional() });
export const roasTrendQuery = z.object({ period: z.string().default('30d'), clientId: z.string().optional() });
export const topBottomQuery = z.object({
  period: z.string().default('7d'),
  clientId: z.string().optional(),
  limit: z.coerce.number().int().min(1).max(50).default(5),
});

export const assignOwnerSchema = z.object({ ownerId: z.string(), dueDate: dateOnly.nullish() });
export const updateStatusSchema = z.object({
  status: z.enum(RECOMMENDATION_STATUSES),
  userId: z.string(),
  notes: z.string().nullish(),
});
export const setPrioritySchema = z.object({ priority: z.enum(RECOMMENDATION_PRIORITIES) });
export const updateTaskSchema = z.object({
  status: z.enum(TASK_STATUSES).nullish(),
  title: z.string().nullish(),
  description: z.string().nullish(),
  ownerId: z.string().nullish(),
  dueDate: dateOnly.nullish(),
});
export const taskListQuery = z.object({
  status: z.enum(TASK_STATUSES).optional(),
  ownerId: z.string().optional(),
});

export const listAnalysesQuery = z.object({
  limit: z.coerce.number().int().min(1).max(200).default(50),
  offset: z.coerce.number().int().min(0).default(0),
});
export const searchAnalysesSchema = z.object({
  query: z.string().nullish(),
  analysisType: z.string().nullish(),
  startDate: z.coerce.date().nullish(),
  endDate: z.coerce.date().nullish(),
  limit: z.number().int().default(50),
  offset: z.number().int().default(0),
});
export const feedbackSchema = z.object({
  rating: z.number().int().nullish(),
  helpful: z.boolean().nullish(),
  comment: z.string().nullish(),
  feedbackType: z.string().nullish(),
});

const jsonObject = z.record(z.string(), z.unknown());
export const featureCreateSchema = z.object({
  name: z.string().default('Untitled'),
  config: jsonObject.nullish(),
  results: jsonObject.nullish(),
  isActive: z.boolean().default(true),
});
export const featureUpdateSchema = z.object({
  name: z.string().nullish(),
  config: jsonObject.nullish(),
  results: jsonObject.nullish(),
  isActive: z.boolean().nullish(),
});

export const updateSettingsBody = z.object({
  values: z.record(z.string(), z.string().max(4096).nullable()),
});

/** A non-negative amount that fits numeric(14,2). */
export const moneyAmount = z
  .number()
  .min(0)
  .max(999_999_999_999)
  .transform((n) => Math.round(n * 100) / 100);
export const percent = z.number().min(0).max(100);
const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .nullish()
    .transform((v) => v || null);
const CURRENCIES = new Set(Intl.supportedValuesOf('currency'));

export const clientSchema = z.object({
  name: z.string().trim().min(1, 'Name is required').max(255),
  company: optionalText(255),
  phone: optionalText(50),
  email: optionalText(255),
  address: optionalText(1000),
  currency: z.string().refine((c) => CURRENCIES.has(c), 'Unknown currency code'),
  monthlyBudget: moneyAmount.nullish().transform((v) => v ?? null),
  status: z.enum(CLIENT_STATUSES).default('ACTIVE'),
  billingMode: z.enum(BILLING_MODES).default('AGENCY_PAYS'),
  feeFixed: moneyAmount.default(0),
  feePercent: percent.default(0),
});
export const assignCampaignsSchema = z.object({ campaignIds: z.array(z.string()).max(1000) });

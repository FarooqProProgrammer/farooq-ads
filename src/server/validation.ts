import { z } from 'zod';
import {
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

export const periodQuery = z.object({ period: z.string().default('7d') });
export const roasTrendQuery = z.object({ period: z.string().default('30d') });
export const topBottomQuery = z.object({
  period: z.string().default('7d'),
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

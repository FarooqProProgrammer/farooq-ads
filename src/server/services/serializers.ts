import type { InferSelectModel } from 'drizzle-orm';
import type { aiAnalyses, featureRecords, recommendations, tasks, users } from '@/server/db/schema';

/** Public user shape (never exposes the password hash). */
export const serializeUser = (u: InferSelectModel<typeof users>) => ({
  id: u.id,
  email: u.email,
  role: u.role,
  createdAt: u.createdAt,
});

export const serializeRecommendation = (r: InferSelectModel<typeof recommendations>) => ({ ...r });

export const serializeTask = (t: InferSelectModel<typeof tasks>) => ({ ...t });

export const serializeAnalysis = (a: InferSelectModel<typeof aiAnalyses>) => ({ ...a });

export const serializeFeature = (f: InferSelectModel<typeof featureRecords>) => ({
  id: f.id,
  featureSlug: f.featureSlug,
  name: f.name,
  config: f.config,
  results: f.results,
  isActive: f.isActive,
  createdAt: f.createdAt,
  updatedAt: f.updatedAt,
});

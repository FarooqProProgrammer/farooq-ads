import { z } from 'zod';

const bool = z
  .union([z.boolean(), z.string()])
  .transform((v) => (typeof v === 'boolean' ? v : ['1', 'true', 'yes', 'on'].includes(v.trim().toLowerCase())));

const schema = z.object({
  NODE_ENV: z.string().default('development'),

  // Database
  DATABASE_URL: z.string().optional(),
  DB_DRIVER: z.enum(['postgres', 'pglite']).default('postgres'),
  DB_HOST: z.string().default('localhost'),
  DB_PORT: z.coerce.number().default(5432),
  DB_USERNAME: z.string().default('omniads'),
  DB_PASSWORD: z.string().default('omniads_password'),
  DB_DATABASE: z.string().default('omniads'),
  AUTO_MIGRATE: bool.default(true),

  // Session signing secret (AUTH_SECRET; legacy JWT_SECRET is accepted).
  AUTH_SECRET: z.string().default(''),
  JWT_SECRET: z.string().default(''),
  // Comma-separated emails that always get the ADMIN role (they get the ADMIN role when they register).
  ADMIN_EMAILS: z.string().default(''),

  // AI provider
  AI_PROVIDER: z.string().default('anthropic'),
  ANTHROPIC_API_KEY: z.string().default(''),
  OPENAI_API_KEY: z.string().default(''),
  ANTHROPIC_MODEL: z.string().default('claude-3-5-sonnet-20241022'),
  OPENAI_MODEL: z.string().default('gpt-4o-mini'),
  AI_MAX_REQUESTS_PER_HOUR: z.coerce.number().default(10),
  AI_CACHE_TTL_SECONDS: z.coerce.number().default(3600),
  AI_REQUEST_TIMEOUT_MS: z.coerce.number().default(30000),
  AI_MAX_RETRIES: z.coerce.number().default(3),
  AI_MOCK_MODE: bool.default(false),
});

export type Settings = z.infer<typeof schema> & { databaseUrl: string };

/** Reads settings from process.env on every call so tests can override env vars. */
export function getSettings(env: Record<string, string | undefined> = process.env): Settings {
  const parsed = schema.parse(env);
  const databaseUrl =
    parsed.DATABASE_URL ??
    `postgresql://${encodeURIComponent(parsed.DB_USERNAME)}:${encodeURIComponent(parsed.DB_PASSWORD)}` +
      `@${parsed.DB_HOST}:${parsed.DB_PORT}/${parsed.DB_DATABASE}`;
  return { ...parsed, databaseUrl };
}

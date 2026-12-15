# Plan: Next.js unification

## Stack
Next.js 16 (App Router, `output: standalone`), React 19, TypeScript strict, pnpm, Tailwind 3 + shadcn/ui (Radix), Zustand, Recharts, Drizzle ORM + `postgres` driver, jose (JWT) + bcryptjs, zod, Vitest + Testing Library, pglite for in-memory Postgres in tests.

## Layout
- `src/app/api/v1/**/route.ts` - thin handlers wrapped by `route()` (auth, DB, error mapping) in `src/server/http`.
- `src/server/` - config, auth, DB schema/connection/migrations/seed, services (AI client, dashboard maths, data sync).
- `src/app/(app)/**` - authenticated pages behind a client-side session guard; `src/app/login`.
- `drizzle/` - generated SQL migrations, applied automatically on first DB access (`AUTO_MIGRATE`) or via `pnpm db:migrate`.

## Database
Neon project `omniads` (aws-us-east-1, PG17) created and migrated through the Neon MCP server; Drizzle's `__drizzle_migrations` row recorded so the app's migrator is a no-op there. Neon pooled hosts disable prepared statements.

## Testing
Route handlers are invoked directly against pglite; components/pages run in jsdom with a mocked API client. Verified manually against real Postgres 16 with the production standalone build and a Playwright login/navigation run.

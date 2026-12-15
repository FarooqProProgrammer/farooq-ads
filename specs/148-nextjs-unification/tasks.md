# Tasks: Next.js unification

- [x] T1 Scaffold Next.js + pnpm, Tailwind, shadcn config, ESLint, Vitest
- [x] T2 Drizzle schema + initial migration (13 tables, 6 enums)
- [x] T3 Auth (bcrypt + JWT), config, `route()` wrapper, zod validation
- [x] T4 Port auth, health, sync, dashboard routes
- [x] T5 Port recommendations/workflow, opportunities, ai-analyses routes
- [x] T6 Generic feature CRUD (146 slugs)
- [x] T7 AI client (Anthropic/OpenAI, cache, rate limit, mock fallback)
- [x] T8 Port UI: layout/guard, login, 8 pages, typed API client, Zustand auth store
- [x] T9 Backend + frontend unit tests (coverage gates met)
- [x] T10 Seed script, Dockerfile, compose, `.env.example`
- [x] T11 Remove `backend/` and `frontend/`; update hook + CI workflows
- [x] T12 Provision Neon project and apply schema via Neon MCP
- [ ] T13 Update remaining docs (README deep-dive, DOCKER.md details, constitution stack table) for the new stack
- [ ] T14 Build the Docker image in an environment with a Docker daemon
- [x] T15 In-app Settings: `app_settings` table + migration 0001, encrypted store, `/api/v1/settings`, `/settings` page, AI client override, tests
- [x] T16 Install shadcn components via CLI; replace raw select/button/p-alert with shadcn components
- [x] T17 Replace JWT auth with Clerk (proxy, sign-in/up, local user mapping, migrations 0002/0003, tests)

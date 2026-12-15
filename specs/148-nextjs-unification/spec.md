# Feature 148: Unify OmniAds into a single Next.js app

## Summary
Replace the FastAPI backend (`backend/`) and the Vite/React frontend (`frontend/`) with one Next.js (App Router) application managed with pnpm. Next.js Route Handlers (`/api/v1/**`) serve the API; shadcn/ui + Tailwind render the UI. PostgreSQL (Neon in production) stays the datastore.

## User stories
1. As a user I can sign in and use the dashboard, action items, opportunities and workflow pages exactly as before.
2. As an integrator, every previously available `/api/v1/*` endpoint keeps its path, method and response shape.
3. As a developer I run one process (`pnpm dev`) and one test command (`pnpm test:run`).
4. As an operator I deploy one container, backed by Neon or any PostgreSQL.

## Acceptance criteria
- All FastAPI endpoints are ported (auth, dashboard, recommendations/workflow, opportunities, ai-analyses, sync, health, generic feature CRUD for 146 slugs).
- Errors keep the `{ "detail": ... }` shape; validation errors return 422.
- UI pages render real API shapes (no `any`), unauthenticated users are redirected to `/login`.
- Coverage >= 80% statements/lines/functions, 75% branches; lint and type-check clean; `next build` succeeds.

## Intentional behaviour changes
- Generic feature CRUD (`/api/v1/<slug>`) now requires authentication (it was open before).
- Feature slugs that were mounted at the site root (e.g. `/budget-rebalancer`) are served only under `/api/v1/` to avoid clashing with UI pages.
- AI analysis feedback/outcome endpoints return 404 for analyses outside the caller's workspace.
- Redis (configured but unused) is removed.

## Out of scope
Domain endpoints the old UI pages call but the old backend never implemented (budget-rebalancer, anomaly-alerts, creative-workbench, whatsapp specifics) - the pages degrade to empty states as before.

## Addendum: In-app Settings (credentials from the UI)

Admins can enter AI keys and ad-platform tokens (Google Ads, Meta Ads, TikTok Ads, WhatsApp) from `/settings`
instead of Vercel/Docker env vars. `DATABASE_URL` and the Clerk keys stay env-only (needed before the DB is reachable).

- Storage: `app_settings` table, values AES-256-GCM encrypted (key = `SETTINGS_ENCRYPTION_KEY`, falling back to legacy `JWT_SECRET`;
  rotating the key makes saved values unreadable and they are ignored).
- API: `GET/PUT /api/v1/settings`, ADMIN only. Secrets are never returned, only `configured`, `source` (`ui|env|unset`) and a masked hint.
  Only keys in `src/server/settings-registry.ts` are accepted (422 otherwise). Empty/null clears a value.
- Precedence: UI value > environment variable > default. The AI client reads the effective settings per request.
- Ad-platform tokens are stored and shown but no ad-sync consumes them yet.

## Addendum: Clerk authentication + shadcn-only UI

- Auth is Clerk only (`@clerk/nextjs`): `<ClerkProvider>`, `src/proxy.ts` (`clerkMiddleware`, protects pages; `/api`, `/health`, `/sign-in`, `/sign-up` are public at the proxy and API routes answer 401 JSON themselves),
  `/sign-in` and `/sign-up` pages, `<UserButton>` in the navbar. The custom JWT/bcrypt stack, `/auth/register|login`, the login page and the Zustand auth store are removed.
- `route()` resolves the Clerk session (`auth()`) to a local `users` row (`clerk_user_id`, created/linked on first sight, 60s cache). Role = ADMIN when
  Clerk `publicMetadata.role === "ADMIN"` or the email is in `ADMIN_EMAILS`. This also closes the old open ADMIN self-registration hole.
- Migrations 0002/0003 drop `users.password_hash` and add `users.clerk_user_id` (unique).
- UI uses shadcn/ui components only (installed via the shadcn CLI: alert, alert-dialog, avatar, badge, button, card, checkbox, dialog, dropdown-menu, input, label,
  progress, scroll-area, select, separator, sheet, skeleton, switch, table, tabs, textarea, tooltip). Mobile nav is a shadcn `Sheet`; the settings page uses `Select`, `Alert`, `Button`.

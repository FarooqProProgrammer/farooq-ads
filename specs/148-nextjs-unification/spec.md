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
instead of Vercel/Docker env vars. `DATABASE_URL` and `AUTH_SECRET` stay env-only (needed before the DB is reachable).

- Storage: `app_settings` table, values AES-256-GCM encrypted (key = `SETTINGS_ENCRYPTION_KEY`, falling back to legacy `JWT_SECRET`;
  rotating the key makes saved values unreadable and they are ignored).
- API: `GET/PUT /api/v1/settings`, ADMIN only. Secrets are never returned, only `configured`, `source` (`ui|env|unset`) and a masked hint.
  Only keys in `src/server/settings-registry.ts` are accepted (422 otherwise). Empty/null clears a value.
- Precedence: UI value > environment variable > default. The AI client reads the effective settings per request.
- Ad-platform tokens are stored and shown but no ad-sync consumes them yet.

## Addendum: Custom auth (supersedes the short-lived Clerk integration) + shadcn UI + "Ledger" redesign

- Auth is built in: `POST /api/v1/auth/{register,login,logout}`, `GET /auth/me`. Passwords are bcrypt-hashed (min 8 chars). The session is an HS256 JWT in an
  `omniads_session` httpOnly, SameSite=Lax (Secure in production) cookie, 7 days, signed with `AUTH_SECRET` (legacy `JWT_SECRET` accepted). The token is re-checked against
  the `users` table on every request, so deleted users and role changes apply immediately.
- Roles: register always creates a USER unless the email is in `ADMIN_EMAILS` (the payload cannot ask for a role). Register the admin account first.
- Hardening: one generic login error, 8 failed logins / 15 min per email -> 429 (in-memory, per instance), cross-origin writes carrying the cookie are rejected (403),
  `src/proxy.ts` redirects page requests without a cookie to `/login` (the API still verifies the token itself).
- Migrations 0002-0005 net effect: `users.password_hash` kept (default ''), no `clerk_user_id`.
- UI: shadcn/ui components only (installed with the CLI); `/login` and `/register` use `(auth)` layout; mobile nav is a shadcn `Sheet`; account menu is a shadcn `DropdownMenu`.
- Design: "Ledger" system recorded in `.tastemaker/style-lock.md` (Fraunces + Albert Sans, forest green + terracotta signal, tabular numerals, hairline borders),
  designed empty/loading states, `rise`/`shimmer` motion gated by `prefers-reduced-motion`. Taste score 98/100 (mechanical checks only).

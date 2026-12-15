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

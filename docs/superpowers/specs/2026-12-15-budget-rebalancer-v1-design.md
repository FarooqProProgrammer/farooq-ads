# Design: AI Budget Rebalancer V1 (Next.js port)

**Date:** 2026-12-15  
**Status:** Approved (Approach A)  
**Sequence:** First item in agreed functionality backlog (001 → 002 → 003 → 005 → ad-sync → AI quality)

## Intent

Make `/budget-rebalancer` a working product surface: marketing leads can review AI-suggested platform budget shifts, approve or reject them, and see recent adjustments — backed by real API + DB, not empty stubs.

## Why now

UI and README already advertise these endpoints; after Next.js unification they were out of scope and 404’d. Local DB + admin + seed data are ready. This is the highest-leverage unfinished shell.

## Goals

- Generate platform-level recommendations from existing `campaigns` (ROAS / spend)
- List pending recommendations and recent adjustments
- Approve → create a persisted adjustment (queued / mock-dispatched)
- Reject → archive so it is not re-shown as pending
- Wire the existing page back to real `/api/v1/budget-rebalancer/*` routes
- Tests for service + API + page happy paths

## Non-goals (V1)

- Auto-approval rules / AutomationRule UI (spec P2)
- History charts, CSV export, ROAS-before/after analytics (spec P3)
- Email / in-app notifications
- Live Meta / Google / TikTok budget API writes (mock/log dispatch only)
- Edit-delta before approve (approve uses suggested delta as-is)
- Replacing generic `featureRecords` CRUD for slug `budget-rebalancer` (leave it; domain routes are separate)

## Anti-goals

- Calling missing routes again without implementing them
- Storing budget domain data only in generic `featureRecords` JSON
- Blocking the rest of the backlog on full original Nest/TypeORM spec

## Constraints

- Stack: Next.js App Router route handlers, Drizzle + Postgres, Vitest (constitution)
- Auth required on domain routes (same as other `/api/v1` features post-148)
- Response errors keep `{ detail }` shape
- Page contract already fixed:
  - `GET .../recommendations` → `{ id, platform, status, rationale, suggestedDelta }[]`
  - `GET .../adjustments` → `{ id, status, autoApproved, actualDelta, createdAt }[]`
  - `POST .../recommendations/:id/approve` body `{ userId }`
  - `POST .../recommendations/:id/reject`
- Generation may use deterministic heuristics from campaign ROAS/spend (AI optional); mock-friendly when no AI key

## Approaches considered

| Approach | Trade-off |
|----------|-----------|
| **A. V1 slice matching live UI (chosen)** | Real tables + domain APIs + wire page; mock dispatch; defer P2/P3 |
| B. Full original spec 001 | Completeness; too large before 002–005 |
| C. Reuse `recommendations` / Action Items | Less schema; poor fit for adjustments lifecycle and URL shape |

**Picked:** A.

## Design

### Data

New Drizzle tables (migration):

1. **`budget_recommendations`**
   - `id`, `platform`, `status` (`PENDING` | `APPROVED` | `REJECTED` | `EXPIRED`), `rationale`, `suggestedDelta` (number, signed), `confidence` (optional float), `campaignId` (nullable FK), `expiresAt` (nullable), `createdAt`, `updatedAt`
2. **`budget_adjustments`**
   - `id`, `recommendationId` (FK), `status` (`PENDING` | `QUEUED` | `DISPATCHED` | `FAILED`), `autoApproved` (boolean, always false in V1), `actualDelta`, `approvedBy` (nullable user id), `dispatchedAt` (nullable), `failureReason` (nullable), `createdAt`

Indexes: pending-by-status; adjustments by `createdAt` desc.

### Generation

`generateBudgetRecommendations(db)`:

- Aggregate active campaigns by `platform` (sum spent / investment, weighted or avg ROAS)
- Propose moving spend from low-ROAS platforms toward high-ROAS (simple rule: e.g. platforms with ROAS &lt; 2 decrease; ROAS ≥ 3.5 increase; delta capped as % of platform spend)
- Skip if &lt; 1 campaign or insufficient data → leave list empty (page empty state)
- Idempotent for “current period”: do not recreate PENDING rows for same platform while one is still PENDING
- **Period = UTC calendar day:** on create set `expiresAt` to end of current UTC day; after APPROVED/REJECTED do not create another PENDING for that platform until that day ends; sync expires any PENDING with `expiresAt` in the past to `EXPIRED`
- **Independent platforms:** deltas are not zero-sum pairs; each row can be approved alone
- **Money base = `spent`:** aggregate and cap deltas from campaign `spent` (not investment/budget)
- Hook: call from `runFullSync` (or a dedicated seed path) so `pnpm db:seed` / sync produces sample pending items

### API (Next route handlers)

Under `src/app/api/v1/budget-rebalancer/`:

| Method | Path | Behavior |
|--------|------|----------|
| GET | `/recommendations` | Auth; list `status = PENDING` (and not expired), shape per page |
| GET | `/adjustments` | Auth; recent adjustments (limit ~50), newest first |
| POST | `/recommendations/[id]/approve` | Auth; PENDING → APPROVED; insert adjustment `QUEUED`/`DISPATCHED` with `actualDelta = suggestedDelta`, `approvedBy` from session (ignore spoofed body userId for authz; may accept body for compat); mock dispatch sets DISPATCHED |
| POST | `/recommendations/[id]/reject` | Auth; PENDING → REJECTED; no adjustment row |

404 if id missing / wrong status transitions → 409 or 404 with `{ detail }`.

**Note:** Dynamic segment `budget-rebalancer` must not be captured only by `[feature]` — dedicated folders win in App Router; place explicit routes so they take precedence over generic CRUD.

### UI

Restore fetch/approve/reject in `budget-rebalancer/page.tsx` (previous behavior). Keep empty states when arrays are empty. On API error, log + empty (or toast if project pattern exists — prefer existing page pattern).

### Tests

- Unit: generation heuristics; approve/reject transitions
- API: list/approve/reject auth + shapes
- Page: restore tests that mock API and assert approve/reject calls + empty state

## Left to the builder

- Exact ROAS thresholds and delta % (document constants in service)
- Whether approve immediately marks adjustment `DISPATCHED` vs `QUEUED` then sync flips it (prefer `DISPATCHED` + log for V1 mock)
- Migration filename / drizzle generate vs hand SQL (follow repo convention)

## Size

**Project** (schema + services + 4 routes + UI + tests). Plan next after approval; implement on a feature branch / worktree, not ad-hoc on `main`.

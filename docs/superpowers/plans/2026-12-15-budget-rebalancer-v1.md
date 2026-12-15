# AI Budget Rebalancer V1 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Ship working Budget Rebalancer APIs + UI: generate platform spend deltas from campaign `spent`/ROAS, list pending recommendations and recent adjustments, approve/reject with persistence and mock dispatch.

**Architecture:** Dedicated Drizzle tables + service module; Next.js route handlers under `src/app/api/v1/budget-rebalancer/**` (explicit paths, not `[feature]` CRUD); page restored to call those APIs; generation hooked from `runFullSync`.

**Tech Stack:** Next.js App Router, Drizzle ORM, Postgres, Vitest, existing `route()` / `call()` helpers

**Spec:** `docs/superpowers/specs/2026-12-15-budget-rebalancer-v1-design.md`

## Global Constraints

- Auth required (`route()` default) on all budget-rebalancer endpoints; errors `{ detail }`
- Page JSON shapes fixed: recommendation `{ id, platform, status, rationale, suggestedDelta }`; adjustment `{ id, status, autoApproved, actualDelta, createdAt }`
- Period = UTC calendar day; money base = `spent`; platforms independent (not zero-sum pairs)
- V1: no AutomationRule UI, no history charts/CSV, no live ad API writes, no edit-delta
- Approve sets adjustment status `DISPATCHED` immediately (mock); `autoApproved` always `false`
- Heuristic constants (builder lock-in): decrease if platform avg ROAS &lt; 2; increase if ≥ 3.5; `|delta| = 0.2 * platformSpent`; skip platform if spent ≤ 0; skip generation if no campaigns

## Review Focus

- Expired PENDING still listed → must filter `expiresAt > now` and/or status PENDING only after expire pass
- Approve uses body `userId` for authz → must use session `user.userId` as `approvedBy`
- Same-day re-propose after reject → generation must skip platform with APPROVED/REJECTED/PENDING today
- `resetDb` omits new tables → cross-test pollution; truncate must include both new tables
- Route shadowed by `[feature]/[id]` → dedicated folders under `budget-rebalancer/` must exist

## File map

| File | Role |
|------|------|
| `src/server/db/schema.ts` | Enums + `budgetRecommendations` + `budgetAdjustments` |
| `drizzle/0006_budget_rebalancer.sql` + `drizzle/meta/_journal.json` | Migration |
| `src/server/services/budget-rebalancer.ts` | generate / list / approve / reject |
| `src/app/api/v1/budget-rebalancer/recommendations/route.ts` | GET list |
| `src/app/api/v1/budget-rebalancer/adjustments/route.ts` | GET list |
| `src/app/api/v1/budget-rebalancer/recommendations/[id]/approve/route.ts` | POST |
| `src/app/api/v1/budget-rebalancer/recommendations/[id]/reject/route.ts` | POST |
| `src/server/services/data-sync.ts` | Call generate after seed campaigns |
| `src/app/(app)/budget-rebalancer/page.tsx` | Restore API client calls |
| `src/test/api-helpers.ts` | Truncate new tables |
| `src/server/__tests__/budget-rebalancer.test.ts` | Service + API tests |
| `src/app/__tests__/pages.test.tsx` | Page tests restored |

---

### Task 1: Schema, migration, test truncate

**Files:**
- Modify: `src/server/db/schema.ts`
- Create: `drizzle/0006_budget_rebalancer.sql`
- Modify: `drizzle/meta/_journal.json`
- Modify: `src/test/api-helpers.ts` (`resetDb` TRUNCATE list)
- Test: `src/server/__tests__/budget-rebalancer.test.ts` (smoke: tables usable via insert/select)

**Interfaces:**
- Produces: tables `budgetRecommendations`, `budgetAdjustments` and enums:
  - `BUDGET_RECOMMENDATION_STATUSES = ['PENDING','APPROVED','REJECTED','EXPIRED']`
  - `BUDGET_ADJUSTMENT_STATUSES = ['PENDING','QUEUED','DISPATCHED','FAILED']`
- Columns per design doc (recommendation: platform, status, rationale, suggestedDelta, confidence nullable, campaignId nullable FK to campaigns, expiresAt nullable, timestamps; adjustment: recommendationId FK, status, autoApproved, actualDelta, approvedBy nullable FK users, dispatchedAt, failureReason, createdAt)

- [ ] **Step 1: Write failing smoke test** in `src/server/__tests__/budget-rebalancer.test.ts`

```ts
it('persists a budget recommendation row', async () => {
  const db = await getDb();
  // insert minimal PENDING row via schema; expect select by id to return platform 'meta'
});
```

- [ ] **Step 2: Run test — expect FAIL** (table/schema missing)

Run: `pnpm exec vitest run src/server/__tests__/budget-rebalancer.test.ts -t "persists a budget recommendation"`

- [ ] **Step 3: Add schema + SQL migration `0006_budget_rebalancer` + journal entry; extend `resetDb` TRUNCATE with `budget_recommendations, budget_adjustments`**

Follow existing `id()` / `createdAt()` helpers and pgEnum patterns in `schema.ts`. Hand-write SQL consistent with prior migrations if `drizzle-kit generate` is awkward on Windows.

- [ ] **Step 4: Run test — expect PASS** (pglite/AUTO_MIGRATE applies 0006)

- [ ] **Step 5: Commit**

```bash
git add src/server/db/schema.ts drizzle/0006_budget_rebalancer.sql drizzle/meta/_journal.json src/test/api-helpers.ts src/server/__tests__/budget-rebalancer.test.ts
git commit -m "feat(budget-rebalancer): add schema and migration for recommendations/adjustments"
```

---

### Task 2: Service — generate, list, approve, reject

**Files:**
- Create: `src/server/services/budget-rebalancer.ts`
- Modify: `src/server/__tests__/budget-rebalancer.test.ts`
- Modify: `src/server/services/data-sync.ts` (call generate at end of `runFullSync`)

**Interfaces:**
- Consumes: `Db`, `campaigns`, new tables
- Produces:
  - `endOfUtcDay(d?: Date): Date`
  - `expireStaleRecommendations(db: Db): Promise&lt;number&gt;`
  - `generateBudgetRecommendations(db: Db): Promise&lt;{ created: number }&gt;`
  - `listPendingRecommendations(db: Db): Promise&lt;Array&lt;{ id, platform, status, rationale, suggestedDelta }&gt;&gt;`
  - `listAdjustments(db: Db, limit?: number): Promise&lt;Array&lt;{ id, status, autoApproved, actualDelta, createdAt: string }&gt;&gt;`
  - `approveRecommendation(db: Db, id: string, approvedBy: string): Promise&lt;{ recommendation, adjustment }&gt;`
  - `rejectRecommendation(db: Db, id: string): Promise&lt;{ recommendation }&gt;`

Generation rules: group campaigns by platform; avg ROAS weighted by spent or simple avg if spent&gt;0; apply thresholds from Global Constraints; set `expiresAt = endOfUtcDay()`; skip platform if any row exists with same platform and (`status=PENDING` or (`status` in APPROVED|REJECTED and `createdAt` ≥ start of UTC day)); call `expireStaleRecommendations` first.

Approve: only `PENDING` → else `notFound('Item')` or HttpError 409; set APPROVED; insert adjustment `DISPATCHED`, `actualDelta=suggestedDelta`, `autoApproved=false`, `approvedBy`, `dispatchedAt=now`.
Reject: only `PENDING` → `REJECTED`; no adjustment.

- [ ] **Step 1: Write failing tests** covering:
  - `generateBudgetRecommendations` creates increase for high-ROAS and decrease for low-ROAS from seeded campaigns
  - does not duplicate PENDING for same platform
  - after reject, same-day generate does not recreate that platform
  - `approveRecommendation` creates DISPATCHED adjustment and uses `approvedBy`
  - `rejectRecommendation` sets REJECTED without adjustment
  - approve/reject on missing id throws not-found style error

- [ ] **Step 2: Run tests — expect FAIL**

Run: `pnpm exec vitest run src/server/__tests__/budget-rebalancer.test.ts`

- [ ] **Step 3: Implement `src/server/services/budget-rebalancer.ts` and hook `generateBudgetRecommendations` from `runFullSync`**

- [ ] **Step 4: Run tests — expect PASS**

- [ ] **Step 5: Commit**

```bash
git add src/server/services/budget-rebalancer.ts src/server/services/data-sync.ts src/server/__tests__/budget-rebalancer.test.ts
git commit -m "feat(budget-rebalancer): generate, approve, and reject budget shifts"
```

---

### Task 3: API routes + page + page tests

**Files:**
- Create: four route files under `src/app/api/v1/budget-rebalancer/` (see file map)
- Modify: `src/app/(app)/budget-rebalancer/page.tsx`
- Modify: `src/app/__tests__/pages.test.tsx` (restore BudgetRebalancerPage describe)
- Modify: `src/server/__tests__/budget-rebalancer.test.ts` (API `call()` cases)

**Interfaces:**
- Consumes: service functions from Task 2; `route`, `json`, `parseBody` optional
- GET recommendations → `listPendingRecommendations`
- GET adjustments → `listAdjustments(db, 50)`
- POST approve → `approveRecommendation(db, params.id, user.userId)` (ignore body userId for authz; body may be parsed loosely for compat)
- POST reject → `rejectRecommendation(db, params.id)`

- [ ] **Step 1: Write failing API tests** with `call()` + `signUp`:
  - unauthenticated GET recommendations → 401
  - after generate/sync, GET recommendations returns array with `suggestedDelta`
  - approve then GET adjustments includes new row; recommendation leaves pending list
  - reject returns 200 and leaves pending list

- [ ] **Step 2: Run API-focused tests — expect FAIL**

- [ ] **Step 3: Implement the four route handlers**

- [ ] **Step 4: Restore page fetch/approve/reject** (previous client behavior); restore page tests:
  - approves and rejects with mocked routes
  - empty state when API unavailable / empty arrays
  - action failure logs errors

- [ ] **Step 5: Run** `pnpm exec vitest run src/server/__tests__/budget-rebalancer.test.ts src/app/__tests__/pages.test.tsx -t "BudgetRebalancer"` — expect PASS

- [ ] **Step 6: Commit**

```bash
git add src/app/api/v1/budget-rebalancer src/app/(app)/budget-rebalancer/page.tsx src/app/__tests__/pages.test.tsx src/server/__tests__/budget-rebalancer.test.ts
git commit -m "feat(budget-rebalancer): wire API routes and Budget Rebalancer page"
```

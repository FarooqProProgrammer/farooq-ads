# Agency Clients and Invoicing Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans. Steps use checkbox (`- [ ]`) syntax.

**Goal:** Keep each client's campaigns separate and issue invoices that say exactly what a client owes.

**Architecture:** New Drizzle tables and `/api/v1/clients` and `/api/v1/invoices` route handlers. Money maths lives in one pure module used by server and browser. Paid and overdue states are derived, never stored.

**Tech Stack:** Next.js route handlers, Drizzle/PostgreSQL (pglite in tests), zod, shadcn/ui, Vitest.

**Spec:** `docs/superpowers/specs/2026-12-28-agency-clients-invoicing-design.md`

## Global Constraints

- Money is `numeric`, computed in integer cents.
- Numbers look like `INV-2026-0001` and are never reused; invoices are voided, never deleted.
- Ledger style (`.tastemaker/style-lock.md`), usable at 390px, never print stored values raw.
- No new runtime dependency. Coverage thresholds unchanged. Tests first.

## Review Focus

- Two invoices or two payments submitted at once: distinct numbers, no overpayment.
- Discount larger than subtotal, negative or three-decimal amounts: rejected or rounded, never a negative total.
- Client details changed after an invoice was sent: the sent invoice does not change.
- Voiding an invoice that has payments: refused.
- Client-pays-platform invoice: spend line shown, not added to the total.

---

### Task 1: Registration limited to the team

**Files:** `src/app/api/v1/auth/register/route.ts`, `src/test/api-helpers.ts`, `src/server/__tests__/api.test.ts`
**Produces:** `signUp(email, role)` keeps its signature (USER accounts are inserted directly).

- [ ] Test: an email not in `ADMIN_EMAILS` gets 403 and no user row; a listed one gets 201 ADMIN. Run, see fail.
- [ ] Implement, update helper and old tests, run, commit.

### Task 2: Invoice maths

**Files:** create `src/lib/invoice-math.ts`, `src/lib/__tests__/invoice-math.test.ts`; `formatMoney(amount, currency)` in `src/lib/utils.ts`.
**Produces:** `computeTotals({items, discount, taxPercent, payments}) -> {subtotal, discount, tax, total, paid, balance}`; `deriveStatus(stored, totals, dueDate, today) -> InvoiceDisplayStatus`.

- [ ] Tests: cents rounding, non-billable lines, tax after discount, all six statuses, due today is not overdue. Fail, implement, pass, commit.

### Task 3: Schema and clients API

**Files:** `src/server/db/schema.ts`, new `drizzle/0007_*.sql`, `src/server/validation.ts`, `src/app/api/v1/clients/route.ts`, `clients/[id]/route.ts`, `clients/[id]/campaigns/route.ts`, `src/server/services/dashboard.ts`, dashboard routes, `src/server/__tests__/clients.test.ts`
**Produces:** tables `clients`, `invoices`, `invoiceItems`, `payments`, `invoiceCounters`, `campaigns.clientId`. `GET/POST /clients`, `GET/PUT /clients/:id` (detail has `campaigns` and `spent`), `PUT /clients/:id/campaigns {campaignIds}`; dashboard GETs accept `?clientId=`.

- [ ] Tests for create/validate/update, assignment (unknown id 404), filter. Fail, implement, generate migration, pass, commit.

### Task 4: Invoices and payments API

**Files:** `src/server/services/invoices.ts`, `src/app/api/v1/invoices/route.ts`, `invoices/[id]/route.ts`, `[id]/send`, `[id]/void`, `[id]/payments`, `[id]/payments/[paymentId]`, `src/server/settings-registry.ts` (group `agency`), `src/server/__tests__/invoices.test.ts`
**Produces:** `GET ?clientId=`, `POST {clientId}` pre-filled draft (spend line, fee lines), `GET/PUT :id` (PUT draft only, 409 otherwise), `POST :id/send|void|payments`, `DELETE :id/payments/:paymentId`. Responses carry `totals`, `status`, `billTo`, `agency`.

- [ ] Tests covering every Review Focus line. Fail, implement, pass, commit.

### Task 5: Screens

**Files:** pages under `src/app/(app)/clients` and `src/app/(app)/invoices` (list and `[id]`), `Sidebar.tsx`, dashboard page client filter, `api-client.ts` (`delete`), `src/app/__tests__/agency-pages.test.tsx`

- [ ] Tests: add a client, create invoice from client page, edit lines, send, record payment, filter dashboard. Fail, implement, pass, commit.

### Task 6: Verify and document

**Files:** `README.md`, `CLAUDE.md`, `AGENTS.md`

- [ ] `pnpm lint && pnpm typecheck && pnpm test:coverage && pnpm build`.
- [ ] Run the app, walk the flow in Playwright at desktop and 390px, check the print view.
- [ ] Update docs, commit, push.

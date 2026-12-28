# Design: Agency clients and invoicing (phase 1)

**Date:** 2026-12-28
**Status:** Draft, waiting for approval

## Intent

OmniAds is used by one independent ad agency that runs ads for its clients. The agency needs to keep each client's work separate and tell each client exactly what they owe.

## Roadmap

1. **Clients and invoicing** (this document)
2. Read Meta and Google Ads (includes YouTube ads) into the app: accounts linked to clients, daily spend and results
3. Manage from the app: pause, resume, change budgets
4. Create campaigns from the app
5. Client portal, budget alerts, monthly reports

Phases 2 to 5 each get their own design.

## Goals

- Client records: name, company, phone, email, address, currency, monthly budget, status (active or paused)
- Assign each campaign to one client; filter the dashboard by client
- Fee per client: fixed monthly, percent of ad spend, or both
- Billing mode per client: agency pays the platforms and re-bills the spend, or the client pays the platforms and is billed the fee only
- Invoices: number (`INV-2026-0001`), issue and due dates, line items, discount, tax percent, notes
- Status: draft, sent, partially paid, paid, overdue, void
- Record payments (amount, date, method, reference); show each client's balance
- Print or save as PDF, with agency name, logo URL, address and payment instructions from Settings
- Registration limited to emails in `ADMIN_EMAILS`

## Non-goals

- Online card or bank payment collection
- Sending invoices by email or WhatsApp (the user saves the PDF and sends it)
- Recurring invoices created automatically
- Client login
- Any live ad platform call

## Rules

- A draft can be edited. A sent invoice cannot; void it and make a new one.
- Invoice numbers are never reused.
- One invoice has one currency, taken from the client. No exchange rate conversion.
- When the client pays the platforms, ad spend may be shown for information but is not added to the total.
- Money is stored as exact decimals (`numeric`), not floating point.
- Overdue means the due date has passed and a balance remains.

## Limit of phase 1

Campaign rows hold one running total of spend, not a daily history. A new invoice therefore pre-fills the spend line from that total and the user edits it to the month's figure. Phase 2 adds daily spend, so the line can be exact.

## Approaches

**Invoicing**
- A. Built into the app (chosen): invoices sit beside clients and campaigns. We maintain it.
- B. Connect an accounting product (Xero, Zoho Books, QuickBooks): stronger accounting, but a subscription and a second place to work.

**Ad connections (phase 2, to confirm then)**
- A. Official Meta and Google Ads APIs (recommended): allows control from the app; needs platform approval.
- B. Paid data connector: quicker reporting, limited or no control.
- C. CSV import: no approval needed, manual work every time.

## Platform approval the agency must apply for

- Meta: managing clients' ad accounts needs Business Verification and App Review for Advanced Access.
- Google Ads: API access is applied for on a Google Cloud project. Developer tokens were retired in September 2026, so the "Developer token" field in Settings needs review in phase 2.

Sources: [Meta authorization](https://developers.facebook.com/docs/marketing-api/get-started/authorization), [Google Ads API access levels](https://developers.google.com/google-ads/api/docs/access-levels).

## Constraints

- Next.js, Drizzle, PostgreSQL, shadcn/ui; Ledger style (`.tastemaker/style-lock.md`); usable at 390px.
- New migration only; existing campaigns stay unassigned until the user assigns them.
- Tests written first; coverage thresholds unchanged.

## Left to the builder

PDF through the browser's print view (no new library), table and route names, page layout.

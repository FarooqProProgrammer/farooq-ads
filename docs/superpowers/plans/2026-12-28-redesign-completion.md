# Plan: finish the Ledger redesign

Shared formatters go in `src/lib/utils.ts`; pages call them. shadcn components and existing tokens only.
The campaign table stays one DOM and restacks below `md` with CSS. Tests are written first.

- [x] T1 `formatLabel`, `platformName`, `formatDate` with tests
- [x] T2 Use them in campaigns, budget rebalancer, anomaly alerts, workflow, WhatsApp, creative workbench, ROAS chart
- [x] T3 Campaign table stacked layout on phones
- [x] T4 `src/app/not-found.tsx`, `src/app/error.tsx`, `src/app/icon.svg`, with tests
- [x] T5 Record the conventions (style lock, CLAUDE.md, README)
- [x] T6 typecheck, lint, tests, build, before/after screenshots

# Finish the "Ledger" redesign

## Why
The Ledger redesign (specs/148, T19) covers all 12 screens, but an inspection of the running app on
desktop (1440px) and phone (390px) found gaps, several on screens added or changed after it.

## What
1. Phones: the campaign table shows every figure without sideways scrolling.
2. No raw stored values on screen (`tiktok`, `PENDING`, `OPEN`, `SCALE_CAMPAIGN`, `IN_PROGRESS`, `OUTBOUND`).
3. Budget Rebalancer money uses the same currency format as the rest of the app.
4. Dates read in English, like the rest of the UI.
5. The "not found" and crash screens use the Ledger design.
6. The browser tab shows the OmniAds mark.

## Not in scope
- Any new visual direction, palette or type change (see .tastemaker/style-lock.md).
- Currency stays ARS with es-AR number formatting.
- Missing APIs behind Anomaly Alerts, Creative Workbench and WhatsApp (already out of scope in specs/148).

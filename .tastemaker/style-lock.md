# Style lock: OmniAds "Ledger"

Surface: authenticated app shell (data views, forms, settings) + sign-in/up (transactional). No marketing page, so Step 2.5 macrostructure rotation is skipped.
Design read: ad-ops analysts scanning numbers daily. Calm, ledger-like, editorial numerals, one green, one terracotta signal. Reference board: inferred, not viewed (no search tools used this session).
Components: shadcn/ui only (Radix + Tailwind 3), restyled via tokens in `src/app/globals.css`.

## Color contract (hand-picked, verified with check_contrast.py --matrix)
text #1b1f1a · bg #f6f3ec · surface #fffdf9 · primary #1f5e4b · on-primary #ffffff · secondary #e3ece6 · accent/signal #b4501c · border #d9d4c6 · muted-foreground #5c6157
- Text-safe: text/{bg,surface,secondary,on-primary-ish}, primary/{on-primary,bg,surface,secondary}, signal/{bg,surface,on-primary}, muted-foreground/{bg,surface,muted}
- UI-safe: signal/secondary, signal/border, text/signal
- Never: ink text on a primary fill (2.2:1). Positive = primary green, negative = signal terracotta, always with an arrow/sign (color is never the only cue).

## Type
Fraunces Variable (display: page titles, KPI numbers) + Albert Sans Variable (UI). Tabular numerals (`.num`) for all data.

## Shape / density
Radius 6px, hairline borders, no shadows except overlays. Cards `p-5`, gaps `gap-4`..`gap-6`; section rhythm `space-y-8`.

## Motion (app-shell track)
`.rise` entrance (260ms ease-out, 45ms stagger) on route/data load, `.shimmer` skeletons, all gated by prefers-reduced-motion. No hero timeline (not a marketing page).

## Palette
- Text: #1b1f1a
- Background: #f6f3ec
- Surface: #fffdf9
- Primary: #1f5e4b
- On-primary: #ffffff
- Secondary: #e3ece6
- Accent: #b4501c
- Border: #d9d4c6

## Data on screen
Never print a stored value raw: use `formatLabel` / `platformName` / `formatDate` (English) / `formatCurrency` from `src/lib/utils.ts`. Tables must show every column on a 390px screen (restack below `md`).

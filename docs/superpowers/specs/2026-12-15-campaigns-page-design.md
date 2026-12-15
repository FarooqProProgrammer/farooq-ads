# Campaigns page (Approach B)

**Date:** 2026-12-15  
**Status:** Implemented

## Goal

Dedicated `/campaigns` page listing every campaign in the selected period with platform, spend metrics, ROAS, and **status** (active/paused/etc.).

## API

- `GET /api/v1/dashboard/campaigns?period=7d|30d|90d` — auth required; returns `CampaignListItem[]` ordered by ROAS desc.

## UI

- Sidebar link under Overview.
- Period toggle (7d / 30d / 90d).
- Reuses `CampaignTable` with `showStatus`.

## Data

Same `campaigns` rows and period filter as dashboard top/bottom; seed/sync unchanged. Live ad platforms remain future work (Settings tokens).

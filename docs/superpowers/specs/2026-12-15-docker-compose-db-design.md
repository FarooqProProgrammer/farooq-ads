# Design: DB-only Docker Compose

**Date:** 2026-12-15  
**Status:** Approved (Approach A)

## Intent

Provide a focused way to run only local PostgreSQL for OmniAds development, so the Next.js app can run on the host (`pnpm`) against `localhost:5432` without starting the app container.

## Why

Root `docker-compose.yml` already includes `db` + `app`. Operators who only need the database want an obvious, low-risk command that cannot accidentally build/start the app.

## Goals

- Add `docker-compose.db.yml` with a Postgres-only service matching existing `db` settings
- Document how to start/stop it in `DOCKER.md`
- Keep root `docker-compose.yml` unchanged for full-stack runs

## Non-goals

- No app/Redis/other services in the new file
- No rewrite or split of the existing full compose
- No Neon/cloud DB changes

## Anti-goals

- Diverging credentials/ports/volume names from the existing `db` service (would break local apps mid-switch)

## Constraints

- Stack: PostgreSQL via Docker (constitution: Postgres / Neon in prod)
- Match existing defaults: `postgres:17-alpine`, DB/user `omniads`, password from `DB_PASSWORD` (default `omniads_password`), port `5432`, volume `postgres_data`, healthcheck via `pg_isready`
- Env vars from `.env` / `.env.example`: `DB_DATABASE`, `DB_USERNAME`, `DB_PASSWORD`, `DB_PORT`

## Approaches considered

| Approach | Trade-off |
|----------|-----------|
| **A. Separate `docker-compose.db.yml` (chosen)** | Clear DB-only workflow; small duplication of the `db` service block |
| B. Document `docker compose up -d db` only | Zero new files; easy to start `app` by mistake |
| C. Split full compose into profiles/files | Bigger churn; more habit change |

**Picked:** A — explicit file for DB-only local work without touching full-stack compose.

## Design

1. Create `docker-compose.db.yml` containing only the `db` service + `postgres_data` volume, copied from root compose semantics.
2. Add a short `DOCKER.md` section: start with `docker compose -f docker-compose.db.yml up -d`, stop with `down`, connect via existing `DB_*` / constructed `DATABASE_URL`.
3. Leave root `docker-compose.yml` as the full-stack path.

## Left to the builder

- Exact YAML formatting (match project style)
- Whether to name the volume the same (`postgres_data`) so data is shared with full compose (preferred: same name so switching modes keeps data)

# DB-only Docker Compose Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add a Postgres-only Compose file and document how to run it for local Next.js development.

**Architecture:** Duplicate the existing `db` service from `docker-compose.yml` into `docker-compose.db.yml` with the same image, env, ports, volume name, and healthcheck so data and credentials stay compatible with full-stack compose. Update `DOCKER.md` with the `-f` commands.

**Tech Stack:** Docker Compose, PostgreSQL 17 Alpine

**Spec:** `docs/superpowers/specs/2026-12-15-docker-compose-db-design.md`

## Global Constraints

- Match root compose `db` service: `postgres:17-alpine`, container `omniads-db`, `restart: unless-stopped`
- Env defaults: `DB_DATABASE`/`DB_USERNAME` → `omniads`; `DB_PASSWORD` → `omniads_password`; `DB_PORT` → `5432`
- Volume name must remain `postgres_data` (shared with full compose)
- Do not modify root `docker-compose.yml` app service or add non-DB services to the new file

## Review Focus

- Wrong password/user vs `.env.example` → app on host cannot connect; expect same `DB_*` names as root compose
- Different volume name → empty DB when switching between files; expect `postgres_data`
- Port already in use → compose fails or binds wrong; expect `${DB_PORT:-5432}:5432`
- Healthcheck user/db mismatch → `depends_on` patterns break; expect `pg_isready` with same `DB_USERNAME`/`DB_DATABASE`
- Accidental app build when intending DB-only → file must contain only `db`

---

### Task 1: Add `docker-compose.db.yml` and DOCKER.md note

**Files:**
- Create: `docker-compose.db.yml`
- Modify: `DOCKER.md`

**Interfaces:**
- Consumes: Existing `db` service semantics from `docker-compose.yml`
- Produces: `docker compose -f docker-compose.db.yml up -d` starts healthy Postgres on `${DB_PORT:-5432}`

- [ ] **Step 1: Create `docker-compose.db.yml`**

Copy the `db` service + `postgres_data` volume from `docker-compose.yml`. Header comment: DB-only local Postgres for host Next.js. No `app` service.

- [ ] **Step 2: Update `DOCKER.md`**

After the full-stack section, add a short “Database only” section with:

```bash
docker compose -f docker-compose.db.yml up -d
docker compose -f docker-compose.db.yml down
```

Note that credentials match `DB_*` in `.env` / `.env.example`, and the app on the host uses `localhost` (same volume as full compose).

- [ ] **Step 3: Validate compose file**

Run: `docker compose -f docker-compose.db.yml config`
Expected: Valid config; only service `db`; image `postgres:17-alpine`

- [ ] **Step 4: Commit**

```bash
git add docker-compose.db.yml DOCKER.md docs/superpowers/specs/2026-12-15-docker-compose-db-design.md docs/superpowers/plans/2026-12-15-docker-compose-db.md
git commit -m "chore: add Postgres-only docker-compose.db.yml for local dev"
```

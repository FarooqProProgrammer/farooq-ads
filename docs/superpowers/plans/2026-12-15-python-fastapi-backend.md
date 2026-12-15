# OmniAds Python (FastAPI) Backend Migration Plan

**Goal:** Replace the NestJS/TypeScript backend in `backend/` with a Python 3.13 + FastAPI backend preserving API contract compatibility with the React frontend, PostgreSQL schema, environment variables, and Docker Compose setup.

**Architecture:**
- **Framework:** FastAPI + Uvicorn (port 3000) with Pydantic v2 settings & schemas.
- **Database:** SQLAlchemy 2.0 (sync/async compatible with PostgreSQL `psycopg` in production and SQLite in tests) + Alembic-ready models matching existing TypeORM tables (`users`, `campaigns`, `products`, `sales`, `recommendations`, `recommendation_activities`, `automation_playbooks`, `tasks`, `ai_analyses`, `ai_analysis_outcomes`, `ai_analysis_feedback`, `ai_request_logs`, plus a generic JSONB feature model factory for the 100+ scaffolded domain modules).
- **Auth:** PyJWT + `bcrypt` (`HS256`, `sub`, `email`, `role`) with `/api/v1/auth/register`, `/api/v1/auth/login`, `/api/v1/auth/me` and role-based dependencies (`ADMIN`, `USER`).
- **AI & Services:** `AICoreClient` supporting Anthropic (`anthropic`), OpenAI (`openai`), `AI_MOCK_MODE`, in-memory/Redis caching, and hourly rate limiting.
- **Verification:** `pytest` + `httpx` (`TestClient`) covering health, auth, dashboard, recommendations/workflow, opportunities, AI analyses, sync, and generic feature CRUD routes.

## Tasks
1. **Project & Config Setup:** `backend/pyproject.toml`, `backend/app/core/config.py`, `backend/app/core/database.py`, `backend/app/core/security.py`.
2. **Database Models:** `backend/app/models/` covering core tables (`users`, `campaigns`, `products`, `sales`, `recommendations`, `tasks`, `recommendation_activities`, `automation_playbooks`, `ai_analyses`, `ai_analysis_outcomes`, `ai_analysis_feedback`, `ai_request_logs`) and `FeatureRecord` for scaffolded feature endpoints.
3. **Core Routers & Services:**
   - `app/routers/health.py` (`/`, `/health`, `/api/v1/health`, `/api/v1/sync`)
   - `app/routers/auth.py` (`/api/v1/auth/register`, `/api/v1/auth/login`, `/api/v1/auth/me`)
   - `app/routers/dashboard.py` (`/api/v1/dashboard/kpis`, `/roas-trends`, `/platform-summary`, `/campaigns/top`, `/campaigns/bottom`, `/insight`)
   - `app/routers/recommendations.py` (`/api/v1/recommendations/*`, `/api/v1/workflow/*`, `/api/v1/opportunities/*`)
   - `app/routers/ai_analyses.py` (`/api/v1/ai-analyses/*`)
   - `app/services/ai_core.py` (Anthropic/OpenAI/mock + rate limiting + cache)
4. **Scaffolded Feature Router Registry:** `app/routers/features.py` providing standard CRUD (`GET`, `GET /{id}`, `POST`, `PUT /{id}`, `PATCH /{id}`, `DELETE /{id}`) for all scaffolded feature slugs.
5. **Cleanup, Docker & Verification:** Remove legacy NestJS source/config from `backend/`, update `backend/Dockerfile`, `.husky/pre-commit`, `CLAUDE.md`, and run `pytest` + `uvicorn` smoke check.

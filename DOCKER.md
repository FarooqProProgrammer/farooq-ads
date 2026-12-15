# Docker

OmniAds is one container (Next.js UI + API) plus PostgreSQL.

```bash
cp .env.example .env     # set JWT_SECRET (required) and passwords
docker compose up -d --build
```

- App: http://localhost:3000 (health: `/health`)
- Using Neon instead of the bundled Postgres: set `DATABASE_URL` in `.env`, then `docker compose up -d --build app --no-deps`.
- Migrations apply automatically on first request (`AUTO_MIGRATE=true`).
- Create the first admin: run `pnpm db:seed` (with `SEED_ADMIN_EMAIL`/`SEED_ADMIN_PASSWORD`) from a checkout using the same `DATABASE_URL`.

Note: the image build has not been exercised in CI yet (see specs/148-nextjs-unification/tasks.md T14).

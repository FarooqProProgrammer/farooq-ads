# Docker

OmniAds is one container (Next.js UI + API) plus PostgreSQL.

```bash
cp .env.example .env     # set AUTH_SECRET (required), ADMIN_EMAILS and passwords
docker compose up -d --build
```

- App: http://localhost:3000 (health: `/health`)
- Using Neon instead of the bundled Postgres: set `DATABASE_URL` in `.env`, then `docker compose up -d --build app --no-deps`.
- Migrations apply automatically on first request (`AUTO_MIGRATE=true`).
- Accounts are created at `/register`. Emails listed in `ADMIN_EMAILS` get the admin role when they register, so register the admin account first.
- Optional sample data: run `pnpm db:seed` from a checkout using the same `DATABASE_URL`.

Note: the image build has not been exercised in CI yet (see specs/148-nextjs-unification/tasks.md T14).

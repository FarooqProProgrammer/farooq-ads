# Docker

OmniAds is one container (Next.js UI + API) plus PostgreSQL.

```bash
cp .env.example .env     # set the Clerk keys (required), ADMIN_EMAILS and passwords
docker compose up -d --build
```

- App: http://localhost:3000 (health: `/health`)
- Using Neon instead of the bundled Postgres: set `DATABASE_URL` in `.env`, then `docker compose up -d --build app --no-deps`.
- Migrations apply automatically on first request (`AUTO_MIGRATE=true`).
- Sign-in is handled by Clerk. Emails listed in `ADMIN_EMAILS` (or users whose Clerk `publicMetadata.role` is `ADMIN`) get the admin role on first sign-in.
- Optional sample data: run `pnpm db:seed` from a checkout using the same `DATABASE_URL`.

Note: the image build has not been exercised in CI yet (see specs/148-nextjs-unification/tasks.md T14).

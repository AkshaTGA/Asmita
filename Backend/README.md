# Asmita 2026 Backend Service

The Asmita 2026 Backend is built with Node.js, Express.js, and PostgreSQL (`pg`). It follows the **Routes → Controllers → Services → Repositories → PostgreSQL** architecture.

## Commands

```bash
# Install dependencies
npm install

# Run database migrations
npm run migrate

# Seed reference/demo content (creates no user accounts)
npm run seed

# Create an administrator (hidden password prompt or ADMIN_PASSWORD env, min. 12 chars)
npm run admin:create -- --email you@example.com --name "Your Name"

# Run automated tests (in-memory, no database needed)
npm test

# Live tournament tests against a disposable dev branch (set TEST_DATABASE_URL in the shell)
npm run test:live

# Start development server
npm run dev

# Start production server
npm start
```

## Environment Variables (.env)
Never commit real values. All secrets come from the environment.

| Variable | Notes |
|---|---|
| `NODE_ENV` | `production` enforces the checks below |
| `PORT` | default `5000` |
| `DATABASE_URL` | PostgreSQL / Neon connection string. **Used only when `NODE_ENV=production`.** Local runs ignore it. |
| `DEV_DATABASE_URL` | Local development/test database (a Neon dev branch). Set it in your shell for the run; never put it in a file. Without it, local runs use the in-memory sandbox. It is refused if it points at the same host as `DATABASE_URL` in `.env`. |
| `JWT_SECRET`, `COOKIE_SECRET` | **required** when `NODE_ENV=production`; the server refuses to start without them |
| `JWT_EXPIRES_IN` | e.g. `24h` |
| `FRONTEND_URL` | exact origin of the deployed frontend (allowed by CORS) |
| `ALLOWED_ORIGINS` | optional comma-separated extra exact origins (e.g. a preview deployment) |
| `ALLOW_LOCALHOST` | `true`/`false`; localhost dev origins are allowed by default outside production |
| `USE_MOCK_STORAGE` | in-memory adapter for local sandboxes/tests only; rejected in production |
| `ADMIN_EMAIL`, `ADMIN_PASSWORD` | used by `npm run admin:create`; also create a sandbox admin in the in-memory adapter |

CORS is an exact-match allowlist (no wildcards). Methods: GET, POST, PUT, PATCH, DELETE.

## Media
Media is URL-only: administrators register direct public image URLs (`POST /api/v1/media/register-url`). There is no file upload endpoint.

## Migrations
SQL files in `src/database/migrations` run in order at server start and are recorded in `schema_migrations`.
Each new migration should ship with a rollback script in `migrations/down/`, which the runner ignores.
Admin accounts are never created by migrations or seeds.

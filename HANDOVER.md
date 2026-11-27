# ASMITA '26: project handover

Written 2026-11-08 so work can be paused and resumed safely. Contains **no secrets**.

## 1. Read this first: the safety rules

1. **Production database is off-limits until you approve each operation.** Nothing in this project touches it by accident any more (see §3).
2. **Only `main` is ever pushed to GitHub** (remote `origin`, `asmita-iiita/asmita-26`). Feature branches stay local.
3. **All development and testing uses only the Neon branch `dev/backend-redesign`.**
4. Do not edit `.env` files. They are untouched.
5. The old `production` branch and the snapshot `production-before-promotion-1` must be kept.

## 2. Where things stand

| Area | State |
|---|---|
| Git | Branch `feature/backend_redesign`, clean tree, not pushed. Last commits: `288a483` backend hardening, `ec1e360` first admin rebuild, `7d44dc0` tournament engine, `872e9d5` homepage wiring, `423714b` admin sections, plus the commit that adds this file and the DB isolation guard. |
| Neon project | `asmita-2026` (`fancy-dawn-34018882`, ap-southeast-1, Postgres 18) |
| Branch `production` (`br-aged-frost-aodq00k4`) | **Primary.** Live data. Already has migrations 001-010 (see §6). |
| Branch `dev/backend-redesign` (`br-frosty-star-aotr10i9`) | Development copy. Same schema as production. Holds test leftovers (§7). No expiry set. |
| Snapshot `production-before-promotion-1` (`snap-bitter-wave-aohdd5ow`) | Full production backup taken 2026-11-08 08:42 UTC. Verified: restored copy matched production table-for-table. The plan allows only one snapshot. |
| `pg_dump` backup | `C:\Users\kisha\AsmitaBackups\asmita-production-20261108-095659Z.dump`, taken 2026-11-08 09:57 UTC, outside the repo (it contains password hashes, so keep it private). Verified: readable, 27 tables, 616 rows, every table matches live production. Restore with `pg_restore --clean --if-exists -d <url> <file>`. |
| Production database integrity | Verified read-only 2026-11-08: schema identical to dev, 172/172 constraints valid, 0 orphan rows across 26 foreign keys, 8/8 new indexes, migrations 001-010 applied, 0 dev test records. Nothing was copied from dev. |
| Real-browser testing | Done 2026-11-08: 39 steps over the whole admin against the dev branch, all passing; it found and fixed a deadlock in tournament saves, a stale-winner bug in the result dialog and an unsafe gallery preview. |
| Branch promotion (dev becomes primary) | **Cancelled** by you. Production stays primary. |
| Running processes | None. Backend and frontend dev servers are stopped. |

## 3. How to run the backend safely

Local runs (anything except `NODE_ENV=production`) **ignore** `DATABASE_URL` from `Backend/.env`. They use only `DEV_DATABASE_URL`, and fall back to an in-memory sandbox when it is missing. A `DEV_DATABASE_URL` that points at the same host as `.env` is refused. Implemented in `Backend/src/config/databaseTarget.js`; Render (production) is unaffected.

```powershell
# 1. Get the dev-branch connection string from the Neon console (branch dev/backend-redesign), then in THIS terminal only:
$env:DEV_DATABASE_URL = "<paste dev-branch connection string>"
# 2. Backend (watches files; applies migrations and seed to the DEV branch only)
cd D:\asmita\Backend; npm run dev
# 3. Frontend
cd D:\asmita\Frontend; npm run dev
```

If you forget step 1 the server prints a note and runs on the in-memory sandbox; it cannot reach production.

Tests:

```powershell
cd D:\asmita\Backend
npm test                      # 54 tests, in-memory, no database
$env:TEST_DATABASE_URL = "<dev-branch connection string>"; npm run test:live   # 3 tournament tests on the dev branch (they clean up after themselves)
```

Last results: `npm test` 54/54 pass; `npm run test:live` 3/3 pass.

## 4. What was built

**Backend** (Express, unchanged stack)
- Security: secrets required in production, exact-match env-driven CORS (+PATCH), `includeUnpublished` honoured for admins only, URL-only media (no uploads), no built-in admin passwords. Create admins with `npm run admin:create -- --email you@example.com`.
- Tournament engine (`Backend/src/features/tournament/`): stages are any number/any names per sport; fixtures can have TBD slots or rules (winner/loser of a match, rank in a group); entering a result is one transaction that updates standings and moves teams forward; editing or reopening re-routes downstream slots and is blocked (409) once a later match has been played.
- Standings = derived from completed matches + manual adjustments; points follow the scoring rules unless set by hand; medals manual; college ranks can be pinned; reset needs typed `RESET`.
- Visibility flags (`is_published`) on teams, matches, schedule slots; ordering on events and slots.
- Homepage content API: `GET /content/home` (public), `PUT /content/home/:key` (admin).
- Migrations 006-010 in `Backend/src/database/migrations/` (rollback scripts in `down/`).

**Public frontend**: only homepage wiring (hero/dates/countdown/banner text, gallery, FAQs read from the API; built-in values are the defaults). Changed files: `features/home/components/{AsmitaBanner,CountdownSection,DatesTimeline,GallerySection,HeroSection}.jsx`, `features/home/pages/HomePage.jsx`, new `features/home/hooks/useHomeContent.jsx`, `services/content.service.js`. No CSS, layout or asset files changed. Verified: server-rendered HTML of each changed component is byte-identical to the original.

**Admin panel** (`Frontend/src/features/admin/`): Overview · Fixtures & Bracket · Leaderboard · Schedule · Teams & Players · Sports · Homepage · Announcements · People, Venues & Stay · Users & Activity. Uses the site's CSS design tokens. Removed the Site text, Info cards and Media tabs (public site never reads them; tables and APIs kept). `timeline_events` untouched.

## 5. What is verified, and what is not

Verified: unit/API tests; live tournament flow on the dev branch; 48 public GET endpoints show no removed or changed fields versus the original code; every admin section and the full page render without errors (server-side render); homepage components identical to the original.

**Browser testing**: done, see the table in section 2 (39 real-browser steps pass).

## 6. What happened to production (for your records)

Your Backend dev server (nodemon) was started against production twice. It applies pending migrations on startup, so:
- 06/07 were applied to production at 07:53 UTC and 08/09/10 at 08:30 UTC. All are additive; no data was lost; the schema of production and dev is now identical.
- Production real changes since the branch point: one event deleted (event #2), logins by users 1 and 11.
- No other production operation was performed. The DB isolation guard (§3) prevents this recurring locally.

## 7. Dev branch leftovers (not copied anywhere)

`dev/backend-redesign` still has ~130 test audit-log rows, one soft-deleted test media row (`zz-smoke.png`), and event #2, which was deleted on production. Do not copy these to production. If you ever promote the dev branch, reconcile those first.

## 8. Open items and decisions (nothing is urgent)

1. **Deploying**: pushing to GitHub (needs your approval) deploys the new code to Render. Migrations 001-010 are already on production, so the deploy will not re-run them. Set `JWT_SECRET`, `COOKIE_SECRET`, `FRONTEND_URL`, `DATABASE_URL` on Render; add preview URLs to `ALLOWED_ORIGINS`.
2. **Old demo admin accounts may still exist in production** with the password that used to be in the repo (`osc@iiita.ac.in`, possibly `admin@asmita.fest`). Reset them with `npm run admin:create -- --email <address> --reset` (this is a production operation; needs your approval). Treat the old password as public; it remains in git history and `backup_asmita_db_pre_overhaul.sql`.
3. **Hidden content is still readable via the API** for sponsors, speakers, coordinators, sports and venues (the public pages hide them client-side). Teams, matches and schedule slots are now filtered server-side.
4. **Public bracket limits**: the existing bracket component draws only stages named like Round of 16, Quarter-final, Semi-final, Final and Bronze Final. Other stage names still appear in fixtures and results. Changing that means changing the public bracket UI; not done.
5. **Homepage editing limits**: the layout has 3 date slots and 7 gallery tiles, so those counts are fixed; FAQs are free-length.
6. The dev connection string was pasted in the earlier session log; rotate it if that log is shared.
7. Consider a second backup (`pg_dump`) before any future production operation: only one Neon snapshot is allowed on this plan.

## 9. If you want to continue

Suggested order: (1) manual browser pass on the admin against the dev branch; (2) decide on item 2 above; (3) approve a push to GitHub and a Render deploy; (4) reconcile and retire the dev branch when finished.

# MongoDB verification report

## Fresh verification

Baseline was main at `a32b2fa01c1727f785e00062e4791b49026b0b1e` (PR #4 merge). The release-readiness branch adds a local environment initialization fix and a regression test.

| Check | Result |
| --- | --- |
| Backend `npm test` after fix | 79 passed, 0 failed, 0 skipped |
| Frontend `npm test` | 42 passed, 0 failed, 0 skipped |
| Frontend `npm run build` | Passed with the staging HTTPS API URL |
| Main GitHub Actions run 151 | Successful for the merge commit |
| PR #4 GitHub Actions run 150 | Successful |
| Atlas Free deployment | Created in a separate staging project, application connection pending |
| Render staging build | Failed at PostgreSQL migration authentication |
| Live Atlas and PostgreSQL integration | Not run, staging credentials pending |
| Desktop and mobile staging browser workflows | Sign-in screen loaded at 1366 × 768 and 390 × 844. Dark mode persisted after refresh at mobile width. Authenticated flows not run |
| Production deployment | Not performed or verified by this work |

The first local backend test run encountered sandbox loopback permission errors. The full suite passed with local listener access. Existing tests use fake database dependencies and local HTTP listeners. Frontend theme and responsive checks include automated rendering and CSS checks, which do not establish visual browser behavior.

## Coverage and outstanding checks

Automated tests cover connection lifecycle and failures with fakes, optional storage, activity events, user-scoped queries, pagination, metadata filtering and financial route behavior. A new subprocess test covers loading the local environment before MongoDB initialization.

Remaining work requires an isolated PostgreSQL database and a dedicated Atlas staging database. Verify real connection and shutdown, all financial mutations and their history, multiple synthetic users, pagination, MongoDB outage behavior, and desktop/mobile workflows including CSV and both themes. Do not use production data.

## Staging attempt

- API [https://expenseiq-staging-api.onrender.com](https://expenseiq-staging-api.onrender.com) failed to deploy because the PostgreSQL migration could not authenticate. API and database health remain unverified.
- Preview [https://expense-gn27rqlwn-zunaid-s-projects1.vercel.app](https://expense-gn27rqlwn-zunaid-s-projects1.vercel.app) loaded the sign-in screen at desktop and mobile sizes. The mobile dark theme survived refresh. No authenticated data flows were tested.
- Atlas Free was created in a dedicated project. The application connection, real event writes, outage/recovery and pagination remain unverified.
- No production configuration or data was changed. Release readiness remains **not approved**.

## Latest staging attempt

The manual Render staging redeploy of `aec5ee6` failed during the PostgreSQL migration with a password authentication error. `DATABASE_URL` was listed in the staging service variables, while `MONGODB_URI` was not listed there. Values were not viewed. The public API health request remained on Render's loading page during verification, so neither database health endpoint could be confirmed.

The fresh local regression run passed 79 backend and 39 frontend tests with zero failures or skips. The frontend production build passed with the staging API URL. [PR CI run](https://github.com/MohammadZunaid03/ExpenseIQ/actions/runs/52521108826) completed successfully. These automated tests use mocked databases.

Live event creation, retrieval, pagination, user isolation, MongoDB outage/recovery and authenticated browser workflows remain unexecuted. No production release is ready. [PR #5](https://github.com/MohammadZunaid03/ExpenseIQ/pull/5) remains a draft.

## Report export follow-up

The frontend now fetches current analytics and category names when exporting. A failed or incomplete response prevents a misleading partial CSV. Three new tests cover fresh data, request failures and incomplete responses. The 42-test frontend suite and production build passed locally. CI for this follow-up is recorded separately on PR #5.

## Release review follow-up

Commit `37a32e130aba5140ab7d751542ee91f51dde2c19` passed [GitHub Actions](https://github.com/MohammadZunaid03/ExpenseIQ/actions/runs/52523690323). Its [Vercel preview](https://expense-fxpkdlcob-zunaid-s-projects1.vercel.app) loaded the sign-in screen at 1366 × 768 and 390 × 844 without horizontal overflow. Dark mode persisted after refresh, the language selector switched to Hindi and back, and registration navigation opened the form. No console errors or warnings were captured on the sign-in screen.

The staging API remains blocked by the last observed PostgreSQL migration authentication failure. Authenticated workflows, live database operations, CSV download and MongoDB failure/recovery remain unverified. The preview shell does not establish API connectivity. PR #5 remains a draft and must not merge while these checks are pending.

## Latest staging redeploy

The manual staging deploy of `51919117f6e827c1a757e0a097f2bbf6ad0d10a9` failed during migration with PostgreSQL password authentication rejected. The Render staging variable list showed `DATABASE_URL` and did not show `MONGODB_URI`. No values were viewed. The three public health requests timed out after 15 seconds each, so API, PostgreSQL and MongoDB health could not be confirmed.

The [CI rerun](https://github.com/MohammadZunaid03/ExpenseIQ/actions/runs/52523997091) succeeded. Fresh local runs passed 79 backend tests, 42 frontend tests and the frontend production build. All tests passed without skips. Live CRUD, activity pagination and isolation, CSV download, and MongoDB outage/recovery were not executed because the staging API did not deploy. No production deployment or merge was performed.

## Autonomous staging recovery audit (2026-12-29)

- **Code fixes pushed (`8407ec0efc493a4b97af7940583bb98cbfc56e6d`):**
  - Loaded `dotenv/config` before PostgreSQL pool initialization (`backend/src/config/database.js`) and moved `dotenv/config` to line 1 of `backend/src/server.js`.
  - Sanitized invalid `DATABASE_URL` errors and redacted PostgreSQL URIs while logging `{ name, code, message }` in `backend/src/db/migrate.js`.
  - Guarded `validateRegistration` against null/non-object payloads, fixed the undefined `setRefreshVersion` crash on the TransactionManager Retry button, localized delete labels, guarded `ActivityHistory` `result?.events?.length`, and aligned `frontend/.env.example` to port `5000`.
  - Added regression tests (`backend/tests/databaseEnvironment.test.js` and `backend/tests/validateRegistration.test.js`).
  - Local verification passed: **82/82 backend tests**, **42/42 frontend tests**, frontend production build with the staging API URL.
  - [GitHub Actions CI run #158](https://github.com/MohammadZunaid03/ExpenseIQ/actions/runs/52546767167) passed on `8407ec0`.
- **PostgreSQL root cause diagnosis (`expenseiq-staging-api` / `srv-dckbdv2fngtc738bb090`):**
  - Structural boolean checks confirmed the existing Render `DATABASE_URL` is well-formed (`postgresql://`, no `psql` prefix, no quotes/whitespace, `ep-snowy-boat-borc381v-pooler`, `/neondb`, `neondb_owner`, query params `sslmode` and `channel_binding`).
  - Neon staging (`gentle-wind-78397831`, AWS US East 2, PostgreSQL 18) already contains all 7 expected tables (`users`, `categories`, `transactions`, `budgets`, `savings_goals`, `savings_goal_contributions`, `schema_migrations`).
  - Role `neondb_owner` was created `2026-12-21 10:45 AM GMT+5:30` and last updated `2026-12-22 11:46 AM GMT+5:30`, consistent with a stale password in Render staging causing `password authentication failed for user 'neondb_owner'`.
  - No native Neon-to-Render secret-sync integration exists in Neon's Integrations catalog (Render is docs-only).
- **Non-secret staging updates completed on Render `expenseiq-staging-api`:**
  - Updated `CLIENT_ORIGIN` to `https://expense-iq-git-fix-mongodb-release-readiness-zunaid-s-projects1.vercel.app` (replacing the stale `codex-app-audit-dark-mode` preview URL).
  - Added `TRUST_PROXY_HOPS=1`.
  - Set Health Check Path to `/api/health` (which triggered `dep-dcpsdlqvcj2c73ck4emg` on `036e8c3`; failed in 7s with the same stale-password error, as expected).
  - No further deploys were triggered against the unchanged invalid `DATABASE_URL`.
- **MongoDB Atlas staging (`expenseiq-staging`, AWS `ap-south-1`, Free / MongoDB 8.0.40, Active):**
  - Added Render staging's exact Oregon outbound IP CIDRs (`74.220.48.0/24` and `74.220.56.0/24`) to Atlas **Network Access**; both entries show **Active** alongside the pre-existing `139.5.197.148/32`. `0.0.0.0/0` was **not** enabled.
  - Database Access currently has `corecompile03_db_user` with `atlasAdmin@admin`; a least-privilege `readWrite` user scoped to `expenseiq_staging` is recommended.
  - Atlas's default Drivers URI omits the database name path; include `/expenseiq_staging` when configuring `MONGODB_URI`.
  - Only `sample_mflix` (~153 MB / 28% of 512 MB) exists in Browse Collections; no ExpenseIQ database exists yet.
- **Unauthenticated Vercel preview QA (`8nyML2ZQJ` @ `036e8c3`):**
  - Both `expense-5k5c37lb7-zunaid-s-projects1.vercel.app` and `expense-iq-git-fix-mongodb-release-readiness-zunaid-s-projects1.vercel.app` passed desktop (`1366×768`) and mobile (`390×844`) sign-in load, zero horizontal overflow, Hindi/English toggle, dark mode reload persistence, registration form navigation, and zero app console errors.
- **Remaining blockers (requiring secret entry outside agent clipboard/chat):**
  - Entering the current Neon staging `DATABASE_URL` (direct host `ep-snowy-boat-borc381v.c-11.us-east-2.aws.neon.tech`, pooling OFF) and Atlas staging `MONGODB_URI` (including `/expenseiq_staging`) into Render staging `expenseiq-staging-api` and triggering **Save, rebuild, and deploy**.
  - Live `/api/health/database`, `/api/health/activity`, auth, CRUD, report CSV, activity pagination/isolation, MongoDB outage/recovery, and authenticated desktop/mobile browser testing remain blocked until that deploy succeeds.
  - Production services (`expenseiq-api`, `expenseiq-postgres`, production Vercel) were completely untouched. PR #5 remains draft and unmerged.

## Live staging verification (2026-12-29, deploy `dep-dcpttgtckfvc73csi440`)

After staging secrets were updated and `dep-dcpttgtckfvc73csi440` succeeded on `expenseiq-staging-api`:

| Check | Result |
| --- | --- |
| `GET /api/health` | **PASS** — HTTP 200, `success: true`, `environment: "production"` (because `NODE_ENV=production` is required for TLS/env guards; fixed via optional `APP_ENV`) |
| `GET /api/health/database` | **PASS** — HTTP 200, `{ configured: true, connected: true }` |
| `GET /api/health/activity` | **PASS** — HTTP 200, `{ configured: true, connected: true }` |
| Live API integration suite (43 checks) | **43 passed, 0 failed** — CORS allow/reject/preflight, 401 on all 9 protected routes, invalid JWT 401, register (2 users), duplicate 409, wrong password 401, login, `/auth/me`, categories/transactions/budgets/savings goals/contributions CRUD + cross-user isolation + SQL LIKE `%` escape + overflow 400, overview/weekly/category analytics, live `prepareReport` + CSV export, MongoDB activity (all 12 `entity.action` types, zero sensitive fields/`userId` leaked, pagination non-overlap/descending/invalid 400, strict user isolation), and cleanup verification |
| MongoDB outage & recovery test (local real `MongoClient` against closed port `127.0.0.1:1`) | **5 passed, 0 failed** — `health()` returns `{ configured: true, connected: false }` in ~2s, non-blocking `record()`, `/api/activity` returns 503, `activity_write_failed` warning, retry recovery succeeds |
| Authenticated desktop (`1366×768`) & mobile (`390×844`) Chrome CDP QA (real bundled staging frontend via local `/api` proxy to live staging API) | **20 passed, 0 failed** — registration, dashboard load, session persistence, authenticated dark mode persistence, Hindi/English toggle, UI category/transaction/budget/savings goal/contribution creation, live CSV export trigger, live MongoDB Activity History rendering, Overview totals, zero horizontal overflow (desktop & mobile `390px`), mobile menu open/close, cleanup, logout, 0 console errors, 0 failed network requests |
| Visual screenshot audit | **Defect found & fixed** — dark mode had low contrast on `.savings-contribution-history > strong`, `.savings-contribution-row`, `.savings-contribution-row small`, and `.expense` in `frontend/src/styles.css` |

### Fixes added in this follow-up

- `backend/src/app.js` + `backend/.env.example` + `backend/tests/healthEnvironment.test.js`: Added `getDeploymentEnvironment()` preferring `APP_ENV` over `NODE_ENV` so staging can set `APP_ENV=staging` while keeping `NODE_ENV=production` for PostgreSQL TLS enforcement and strict env validation.
- `frontend/src/styles.css` + `frontend/tests/darkModeContrast.test.js`: Added dark-mode contrast overrides for contribution history text, transaction `.expense` / `.income` amounts, and muted sub-labels.

### Not yet verified directly

- **Exact deployed commit SHA on Render `dep-dcpttgtckfvc73csi440`:** Browser subagent hit quota exhaustion (`RESOURCE_EXHAUSTED` 429) on Render dashboard after staging went live; not verified directly via Render UI/API from this session.
- **Hosted Vercel preview authenticated flow:** `https://expense-iq-git-fix-mongodb-release-readiness-zunaid-s-projects1.vercel.app` is behind Vercel SSO Deployment Protection (302), so authenticated browser QA ran the same bundled branch frontend against the live staging API via a local `/api` proxy.
- **Live Render staging MongoDB outage toggle:** Not performed directly on the hosted staging service because modifying `MONGODB_URI` requires manual secret entry in Render; outage/recovery was verified with a real `MongoClient` against an unreachable local endpoint.
- Production services (`expenseiq-api`, `expenseiq-postgres`, `expense-iq-kappa.vercel.app`) were untouched. PR #5 remains draft and unmerged.

## Final least-privilege staging verification (2026-12-29, deploy `dep-dcpvdsuk1f9s738145ag`, commit `eaf4606`)

### Root cause & fix for least-privilege Atlas user failure

- Switching Render staging `MONGODB_URI` from `corecompile03_db_user` (`atlasAdmin@admin`) to least-privilege `expenseiq_staging_app` initially produced a false-positive `200 OK` on `/api/health/activity` (from `ping: 1`) while `GET /api/activity` returned `503`.
- Commit `eaf4606` updated `backend/src/config/mongodb.js` to verify actual `activity_history` read access in `health()`, trim `MONGODB_URI`, support optional `MONGODB_DB_NAME`, and log credential-free `{ stage, name, code, codeName }` diagnostics.
- Live Render logs then pinpointed `MongoServerError { code: 8000, codeName: "AtlasError" }` on both `health` and `activity_index_failed`.
- Atlas inspection revealed the `expenseiq_staging_app` Specific Privilege had the literal string `"Leave blank"` entered in the Collection field (`readWrite@expenseiq_staging.Leave blank`).
- With explicit approval, the Collection field was cleared to `""` so the role became `readWrite@expenseiq_staging` (no password or `MONGODB_URI` change, no redeploy required, `corecompile03_db_user` left intact).

### Final verified results

| Check | Result |
| --- | --- |
| `GET /api/health` | **PASS** — HTTP 200, `environment: "staging"` |
| `GET /api/health/database` | **PASS** — HTTP 200, `{ configured: true, connected: true }` |
| `GET /api/health/activity` (real `findOne` read check) | **PASS** — HTTP 200, `{ configured: true, connected: true }` |
| Live staging integration suite (against `expenseiq_staging_app`) | **43 passed, 0 failed** — CORS, 401 on 9 protected routes, auth, PostgreSQL CRUD/math/isolation, reports/CSV, all 12 MongoDB `entity.action` types, pagination (`p1=5`, `p2=5`, `overlap=0`, `desc=true`), invalid pagination 400, zero sensitive fields/`userId`, user isolation (`leaked_from_A=0`), cleanup verified (`0` residuals) |
| Authenticated desktop (`1366×768`) & mobile (`390×844`) Chrome QA | **20 passed, 0 failed** (0 console errors, 0 failed network requests, zero horizontal overflow; dark-mode contrast fix verified visually) |
| MongoDB outage & recovery test (real `MongoClient` against closed port) | **5 passed, 0 failed** |
| Backend `npm test` | **86 passed, 0 failed, 0 skipped** |
| Frontend `npm test` | **43 passed, 0 failed, 0 skipped** |
| Frontend production build (staging HTTPS API URL) | **PASS** |
| `npm audit --omit=dev` (backend & frontend) | **0 vulnerabilities** (backend: 0, frontend: 0) |
| GitHub Actions CI #161 (`eaf4606`) | **PASS** (`Validate project` + `Vercel Preview Comments`) |

### Production release checklist (pending separate explicit approval)

- Keep `NODE_ENV=production` on production `expenseiq-api` (required for PostgreSQL TLS & env guards) and set `APP_ENV=production` and `TRUST_PROXY_HOPS=1`.
- Provision a **separate production** MongoDB Atlas cluster/database (e.g. `expenseiq_production`) with a least-privilege `readWrite@expenseiq_production` user (**leave Collection field completely empty**), strict Render outbound IP allowlist (no `0.0.0.0/0`), and set `MONGODB_URI` + `MONGODB_DB_NAME=expenseiq_production` privately on `expenseiq-api`.
- Verify `DATABASE_URL` points exclusively to production PostgreSQL and confirm migrations (`001_initial_schema`, `002_savings_goal_contributions`) are idempotent (`CREATE TABLE/INDEX IF NOT EXISTS`).
- **Rollback plan:** If MongoDB fails in production, clearing `MONGODB_URI` disables optional activity history cleanly with zero impact on PostgreSQL financial records; if an API deploy fails, roll back to the previous Render deploy commit (`a32b2fa`).
- **Post-fix Render staging logs (`after 18:25Z`):** **0** occurrences of `mongodb_operation_failed`, `activity_index_failed`, `activity_write_failed`, `activity_initialization_failed`, or `ExpenseIQ API error`.
- **Stray Render env key finding:** `expenseiq-staging-api` contains an unused env var key literally named `expenseiq_staging_app` holding a duplicate `mongodb+srv://` URI (`startsWithMongodb: true`). Recommend removing the stray key and rotating the `expenseiq_staging_app` password in Atlas + `MONGODB_URI` in Render staging as a precaution (never print secrets).
- **Approval boundary:** PR #5 remains **open, draft, and unmerged**; production (`expenseiq-api`, `expenseiq-postgres`, `expense-iq-kappa.vercel.app`) and `corecompile03_db_user` remain untouched.

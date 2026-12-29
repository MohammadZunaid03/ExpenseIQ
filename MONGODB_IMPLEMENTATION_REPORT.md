# MongoDB implementation report

## Release-readiness follow-up

PR #4 is merged at `a32b2fa01c1727f785e00062e4791b49026b0b1e`. The follow-up loads the local environment before the MongoDB module captures its configuration, and adds `backend/tests/mongoEnvironment.test.js` to cover initialization in a fresh process. Hosted environment variables continue to work as before.

The current repository uses PostgreSQL through `pg` and SQL migrations, and the official MongoDB Node.js driver for activity history. Drizzle and Tailwind are not installed. No production environment or database changes were made. Live staging verification remains pending. See the test report and setup guide for current results and requirements.

An Atlas Free staging deployment was created and the Render staging service was pointed at the release-readiness branch. Its build failed during PostgreSQL authentication. The Vercel preview sign-in screen loaded, including persistent dark mode. Live activity writes and authenticated workflows remain unverified.

The latest manual redeploy failed at the same PostgreSQL authentication step. The staging service did not list `MONGODB_URI` among its saved variables. Fresh local regression suites and the frontend build passed. No application code changes were made for this attempt.

The subsequent release-readiness follow-up refreshes analytics and category names during CSV preparation and reports incomplete responses. `frontend/src/lib/prepareReport.js` and `frontend/tests/prepareReport.test.js` contain the preparation logic and regression tests. The frontend suite now has 42 passing tests. Live staging verification remains blocked.

The latest staging redeploy failed during PostgreSQL authentication. `MONGODB_URI` was not present in the displayed service-variable list. The CI rerun and local regression suites passed. No live database integration or production release was verified.

The file list below describes the original PR #4 implementation.

## Architecture

PostgreSQL remains authoritative for all financial data. The official MongoDB driver provides a pooled, optional store for financial activity history. Successful PostgreSQL mutations schedule best-effort writes. No authentication events are recorded. See docs/ACTIVITY_HISTORY.md for the schema, indexes, API and limitations.

## Changes

- backend/package.json and package-lock.json add the MongoDB driver.
- backend/src/config/mongodb.js manages the shared connection and health.
- backend/src/services/activityHistory.js creates events, indexes and paginated queries.
- backend/src/routes/activityHistory.js adds the user-scoped history endpoint.
- Existing financial routes record successful changes, and app.js and server.js manage the new service.
- frontend/src/ActivityHistory.jsx and activity.css add the history view. App, API, navigation translations, budget and savings components, and main.jsx connect it to the interface.
- backend/.env.example, README.md and docs/ACTIVITY_HISTORY.md document configuration.
- backend/tests/activityHistory.test.js covers the optional store and history behavior.

## Limitations

History writes can be lost during outages or shutdown. No production configuration, deployment, database migration or backfill is performed. Live MongoDB integration requires an isolated URI.

## Complete file list

- MONGODB_IMPLEMENTATION_REPORT.md
- MONGODB_SETUP_GUIDE.md
- MONGODB_TEST_REPORT.md
- README.md
- backend/.env.example
- backend/package-lock.json
- backend/package.json
- backend/src/app.js
- backend/src/config/mongodb.js
- backend/src/routes/activityHistory.js
- backend/src/routes/budgets.js
- backend/src/routes/categories.js
- backend/src/routes/savingsGoals.js
- backend/src/routes/transactions.js
- backend/src/server.js
- backend/src/services/activityHistory.js
- backend/tests/activityHistory.test.js
- backend/tests/activityRoutes.test.js
- docs/ACTIVITY_HISTORY.md
- frontend/src/ActivityHistory.jsx
- frontend/src/App.jsx
- frontend/src/BudgetManager.jsx
- frontend/src/SavingsGoals.jsx
- frontend/src/activity.css
- frontend/src/lib/api.js
- frontend/src/lib/translations.js
- frontend/src/main.jsx
- frontend/tests/activityHistory.test.js
- frontend/vercel.json

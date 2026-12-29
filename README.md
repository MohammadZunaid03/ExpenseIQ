# ExpenseIQ

**Smart Expense & Budget Manager** — a full-stack personal finance application focused on helping people track income, understand spending, manage budgets, and build healthier financial habits.

> ExpenseIQ includes account authentication, income and expense tracking, categories, budgets, financial reports, savings goals and optional MongoDB activity history. Live MongoDB staging verification remains pending.

## Release status

- [PR #1](https://github.com/MohammadZunaid03/ExpenseIQ/pull/1) is open. [PR #3](https://github.com/MohammadZunaid03/ExpenseIQ/pull/3) is merged.
- [PR #4](https://github.com/MohammadZunaid03/ExpenseIQ/pull/4) merged into main at `a32b2fa01c1727f785e00062e4791b49026b0b1e`.
- [PR #5](https://github.com/MohammadZunaid03/ExpenseIQ/pull/5) is a draft for release-readiness fixes and verification. Its staging database checks remain blocked.
- [Main CI run 151](https://github.com/MohammadZunaid03/ExpenseIQ/actions) completed successfully for that merge. See the test report for the fresh local regression results.
- Financial activity history is implemented with best-effort writes. Live MongoDB integration and desktop/mobile staging browser tests have not yet been verified.
- Production deployment readiness for MongoDB is pending staging verification and explicit release approval. A Vercel preview of main was visible, but production deployment of this feature was not verified.

### Staging verification in progress

An Atlas Free deployment was created in a dedicated ExpenseIQ staging project. The latest [Render staging API](https://expenseiq-staging-api.onrender.com) redeploy failed at PostgreSQL migration authentication. `MONGODB_URI` was not listed among the service's saved variables. The [Vercel preview](https://expense-gn27rqlwn-zunaid-s-projects1.vercel.app) rendered its sign-in screen and retained the dark theme on refresh at mobile width. Authenticated workflows and live database integration remain unverified. See [the test report](MONGODB_TEST_REPORT.md). Production release is not ready.

## Technology stack

| Layer | Technology |
| --- | --- |
| Frontend | React 19, Vite, CSS with light/dark themes |
| Backend | Node.js, Express 5 |
| Databases | PostgreSQL for financial records, MongoDB for optional activity history |
| Database drivers | node-postgres (pg), official MongoDB Node.js driver |
| Hosting configuration | Vercel frontend, Render backend and PostgreSQL |
| Authentication | bcryptjs password hashing, JWT access tokens |
| API style | REST |
| CI | GitHub Actions |

The current implementation uses SQL migrations and `pg` directly. Drizzle ORM and Tailwind CSS are not installed.

## Architecture

```text
React → Express → PostgreSQL (users, financial records, calculations)
                └→ MongoDB (best-effort financial activity history)
```

PostgreSQL is authoritative. MongoDB history is supplementary and may omit events during an outage. See [activity architecture](docs/ACTIVITY_HISTORY.md) and the [MongoDB setup guide](MONGODB_SETUP_GUIDE.md).

## Preview and staging deployment

The Vercel project uses `frontend` as its root, `npm ci` to install and `npm run build` to build. For a preview, set `VITE_API_BASE_URL` for the staging branch to the staging API URL ending in `/api`, then create a Preview deployment from that branch. Do not change the Production environment.

The separate Render staging web service uses `backend` as its root. Install with `npm ci`, apply the existing migrations against the isolated staging PostgreSQL database, and start with `npm start`. Configure `DATABASE_URL`, `MONGODB_URI`, `CLIENT_ORIGIN`, `JWT_SECRET` and `NODE_ENV` privately in that staging service. Check `/api/health`, `/api/health/database` and `/api/health/activity` after deployment. The root `render.yaml` describes the existing Render blueprint and should not be applied to staging without reviewing its resource names and database bindings.

The [verified preview](https://expense-fxpkdlcob-zunaid-s-projects1.vercel.app) for commit `37a32e1` loaded its sign-in screen at desktop and mobile widths. Theme persistence, language switching and registration navigation were checked. Staging API deployment remains blocked at PostgreSQL authentication, so full browser workflows and live MongoDB integration have not passed. See the [test report](MONGODB_TEST_REPORT.md) for results.

The latest staging redeploy at `5191911` again failed PostgreSQL password authentication during migration. `MONGODB_URI` was not listed in the staging service variables. The CI rerun passed, as did 79 backend and 42 frontend tests and the frontend build. Live staging verification remains pending and PR #5 must stay unmerged.

## Repository structure

~~~text
ExpenseIQ/
├── .github/workflows/ci.yml
├── frontend/
│   ├── src/
│   │   ├── lib/
│   │   │   ├── api.js
│   │   │   ├── fetchAllTransactions.js
│   │   │   ├── reportCsv.js
│   │   │   └── transactionValidation.js
│   │   ├── AuthScreen.jsx
│   │   ├── TransactionManager.jsx
│   │   ├── BudgetManager.jsx
│   │   ├── App.jsx
│   │   ├── main.jsx
│   │   └── styles.css
│   ├── tests/fetchAllTransactions.test.js
│   ├── tests/reportCsv.test.js
│   ├── tests/transactionValidation.test.js
│   ├── index.html
│   └── package.json
├── backend/
│   ├── db/migrations/001_initial_schema.sql
│   ├── db/migrations/002_savings_goal_contributions.sql
│   ├── src/
│   │   ├── config/database.js
│   │   ├── db/migrate.js
│   │   ├── middleware/requireAuth.js
│   │   ├── routes/auth.js
│   │   ├── routes/transactions.js
│   │   ├── routes/categories.js
│   │   ├── routes/budgets.js
│   │   ├── utils/
│   │   │   ├── formatCurrency.js
│   │   │   ├── tokens.js
│   │   │   ├── validateRegistration.js
│   │   │   ├── validateTransaction.js
│   │   │   ├── validateCategory.js
│   │   │   └── validateBudget.js
│   │   ├── app.js
│   │   └── server.js
│   ├── tests/
│   ├── .env.example
│   └── package.json
└── README.md
~~~

## Prerequisites

- Node.js 22.24 or later (Node.js 24 in CI)
- npm
- PostgreSQL 14 or later

## Run the frontend

~~~bash
cd frontend
npm install
npm run dev
~~~

Open http://127.0.0.1:5176.

## Run the backend

In another terminal:

~~~bash
cd backend
npm install
cp .env.example .env
~~~

Set DATABASE_URL in backend/.env to your PostgreSQL connection string. Replace the example JWT_SECRET with a unique random value of at least 32 bytes. Generate one with:

~~~bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
~~~

Then apply the schema and start the API:

~~~bash
npm run db:migrate
npm run dev
~~~

The API starts at http://localhost:5000.

## Database

The initial migration creates:

- users — account identity and password hash storage
- categories — default and user-owned income and expense categories
- transactions — user income and expense records with an optional category assignment
- budgets — category or general spending limits over a date range
- savings_goals — target and current savings amounts
- schema_migrations — applied migration history

Migration 002 adds savings_goal_contributions, which records individual deposits with an amount, optional note, owner and timestamp. Contributions update the associated goal total.

The transactions table stores a positive NUMERIC(12, 2) amount, an income/expense type, an optional category, title, optional description and payment method, transaction date, and timestamps. Each record belongs to one user through user_id.

The migration runner uses a database transaction and records each applied version, so rerunning the command does not apply the same migration twice.

~~~bash
npm run db:migrate
~~~

## Authentication API

| Method | Endpoint | Purpose |
| --- | --- | --- |
| POST | /api/auth/register | Create an account and return an access token |
| POST | /api/auth/login | Verify credentials and return an access token |
| GET | /api/auth/me | Return the signed-in user; requires a bearer token |
| GET | /api/health | Check API availability |
| GET | /api/health/database | Check PostgreSQL connectivity |

## Financial overview API

| Method | Endpoint | Purpose |
| --- | --- | --- |
| GET | /api/overview | Return the signed-in user's all-time net balance, current-month income and expenses, and percentage changes versus the previous month |

The overview endpoint requires a bearer token and scopes its aggregate query to the authenticated user. Percentage change is returned as null when the previous month has no activity but the current month does, because a percentage increase from zero is undefined.

## Weekly spending analytics API

| Method | Endpoint | Purpose |
| --- | --- | --- |
| GET | /api/overview/weekly-spending | Return expense totals for the current week and previous three weeks |

The weekly spending endpoint requires a bearer token. It returns four calendar-week buckets, including zero-value weeks, and aggregates only expense transactions belonging to the authenticated user. Weeks begin on Monday according to PostgreSQL's week truncation rules.

## Reports and category analytics API

| Method | Endpoint | Purpose |
| --- | --- | --- |
| GET | /api/overview/category-spending | Return current-month expense totals grouped by category and six calendar months of income/expense totals |

The endpoint requires authentication and scopes all transaction aggregates to the signed-in user. The dashboard displays the monthly cash-flow comparison and current-month category breakdown. The Reports panel exports monthly cash-flow totals, category summaries and the full transaction ledger to a UTF-8 CSV file. The exporter retrieves every transaction page (up to the API pagination limit), shows a preparation state, and reports failures instead of silently producing a partial ledger. Text cells are quoted and formula-like values are neutralised for spreadsheet safety.

Example response:

~~~json
{
  "success": true,
  "weeks": [
    { "weekStart": "2026-11-16", "totalSpent": "125.00" },
    { "weekStart": "2026-11-23", "totalSpent": "0.00" },
    { "weekStart": "2026-11-30", "totalSpent": "90.50" },
    { "weekStart": "2026-12-07", "totalSpent": "20.00" }
  ]
}
~~~

The dashboard uses this endpoint for its weekly spending chart and refreshes the chart and financial summary after a transaction is created, edited, or deleted.

## Categories and budgets API

All category and budget endpoints require the Authorization: Bearer <access-token> header and are scoped to the signed-in user.

| Method | Endpoint | Purpose |
| --- | --- | --- |
| GET | /api/categories | List default and user-owned categories |
| POST | /api/categories | Create an income or expense category |
| PUT | /api/categories/:id | Update an owned category |
| DELETE | /api/categories/:id | Delete an owned category |
| GET | /api/budgets | List budgets with calculated spending totals |
| POST | /api/budgets | Create a budget |
| PUT | /api/budgets/:id | Update an owned budget |
| DELETE | /api/budgets/:id | Delete an owned budget |

Budgets can apply to all expense categories or one expense category. Each budget stores a name, positive amount limit, start date and end date. The list endpoint calculates spent, remaining amount and percentage used from the signed-in user's expense transactions within the budget date range. A category-specific budget includes only transactions assigned to that category.

## Transaction API

All transaction endpoints require the Authorization: Bearer <access-token> header. The authenticated user ID is taken from the verified JWT; clients cannot choose a user_id. List, update and delete queries are scoped to that user, and a transaction belonging to another account is returned as not found.

| Method | Endpoint | Purpose |
| --- | --- | --- |
| GET | /api/transactions | List the signed-in user's transactions |
| POST | /api/transactions | Create an income or expense |
| PUT | /api/transactions/:id | Replace an owned transaction |
| DELETE | /api/transactions/:id | Delete an owned transaction |

GET supports these optional query parameters:

| Parameter | Accepted values | Default |
| --- | --- | --- |
| type | income or expense | all types |
| startDate | YYYY-MM-DD | no lower date bound |
| endDate | YYYY-MM-DD | no upper date bound |
| search | Up to 100 characters; matches title or description | no search |
| limit | Whole number from 1 to 100 | 20 |
| offset | Whole number from 0 to 100,000 | 0 |

Example:

~~~http
GET /api/transactions?type=expense&startDate=2026-11-01&endDate=2026-11-30&search=food&limit=20&offset=0
Authorization: Bearer <access-token>
~~~

POST and PUT accept the same JSON fields:

~~~json
{
  "type": "expense",
  "amount": "850.00",
  "title": "Grocery shopping",
  "description": "Weekly groceries",
  "paymentMethod": "UPI",
  "transactionDate": "2026-11-23"
}
~~~

Validation requires type to be income or expense, an amount greater than zero with at most two decimal places, a title up to 160 characters, a valid YYYY-MM-DD date, an optional description up to 2,000 characters, and an optional payment method up to 30 characters. Invalid payloads and filters return HTTP 400. Missing or invalid bearer tokens return HTTP 401. A record that does not belong to the signed-in user returns HTTP 404.

## Frontend transaction experience

The signed-in dashboard includes a transaction form and live transaction list connected to the API. Users can:

- Add income and expense records
- Edit or delete their own records
- Search title and description
- Filter by all transactions, income, or expenses
- See loading, API error, retry, and empty states

The dashboard also includes live budget management, weekly spending, monthly cash-flow analytics and a category-wise expense breakdown. Savings goals support deposits and a dated contribution history. The Reports panel exports the displayed monthly and category analytics as a CSV file. The overview cards and charts are calculated from the signed-in user's saved transactions.

## Run tests and build

Backend tests:

~~~bash
cd backend
npm test
~~~

The transaction and budget route tests use injected in-memory pools to verify authentication, validation, filtering, calculated budget totals, category checks, and user-scoped create/update/delete behavior. They do not connect to PostgreSQL.

Frontend utility and validation tests (including full-pagination retrieval and CSV ledger formatting) and production build:

~~~bash
cd frontend
npm test
npm run build
~~~

GitHub Actions runs frontend tests/build and backend tests for pushes to main and develop and for pull requests targeting those branches.

## Environment variables

Copy backend/.env.example to backend/.env and configure:

- PORT: API server port (default: 5000)
- NODE_ENV: runtime environment
- CLIENT_ORIGIN: allowed frontend origin
- DATABASE_URL: PostgreSQL connection string
- JWT_SECRET: unique secret used to sign access tokens (at least 32 bytes)
- JWT_EXPIRES_IN: token lifetime accepted by jsonwebtoken (default: 1h)
- TRUST_PROXY_HOPS: number of trusted reverse proxies in front of the API (default: 0; set to the hosting provider's documented hop count)
- DATABASE_SSL_MODE: leave unset for normal certificate verification; `require` is only for the private internal Render PostgreSQL URL and keeps TLS encryption while skipping certificate identity verification for that connection
- MONGODB_URI: optional connection URI for the activity history database

For the frontend, VITE_API_BASE_URL can override the default API base URL (http://localhost:5000/api).

The app stores the chosen light or dark theme in browser local storage. Transaction changes refresh the dashboard, reports, budgets, and transaction list from the API without a page reload. Authentication requests are rate limited at the API.

Never commit real credentials or .env files.

## Development workflow

- Pushes to main and develop trigger GitHub Actions.
- Pull requests targeting those branches run the same validation workflow.
- CI checks available lint, test, and build scripts.
- Keep commits small, descriptive, and tied to real project progress.

## Planned milestones

1. Project foundation and responsive dashboard
2. PostgreSQL schema and database migrations
3. User authentication and protected routes
4. Income and expense transaction management — implemented
5. Category management and live budget tracking — implemented
6. Reports and analytics with CSV export — implemented
7. Savings goals and contribution history — implemented
8. Final integration testing, production configuration and deployment

## Disclaimer

ExpenseIQ is a learning and portfolio project. The dashboard is not connected to a bank or payment account. Transaction records are entered manually by the signed-in user.


## Financial activity history

PostgreSQL remains the source of truth for financial records and reports. Optional MongoDB storage records financial changes for the Activity History view. The application continues to work if MongoDB is unavailable.

See [the architecture and API documentation](docs/ACTIVITY_HISTORY.md) and [the setup guide](MONGODB_SETUP_GUIDE.md) for isolated local and staging configuration.

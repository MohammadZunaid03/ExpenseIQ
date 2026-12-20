# ExpenseIQ

**Smart Expense & Budget Manager** — a full-stack personal finance application focused on helping people track income, understand spending, manage budgets, and build healthier financial habits.

> Current status: ExpenseIQ includes account authentication, user-scoped income and expense tracking, category and budget management, a live financial overview, weekly spending, six-month cash-flow and category analytics, and savings goals with contribution history. Reports can be exported as CSV. Automated frontend and backend checks run through GitHub Actions.

## Technology stack

| Layer | Technology |
| --- | --- |
| Frontend | React 19, Vite, CSS |
| Backend | Node.js, Express 5 |
| Database | PostgreSQL |
| Database driver | node-postgres (pg) |
| Authentication | bcryptjs password hashing, JWT access tokens |
| API style | REST |
| CI | GitHub Actions |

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

- Node.js 22 or later
- npm
- PostgreSQL 14 or later

## Run the frontend

~~~bash
cd frontend
npm install
npm run dev
~~~

Open http://localhost:5176. Vite binds to loopback and fails instead of silently choosing another port.

## Run the backend

In another terminal:

~~~bash
cd backend
npm install
Copy-Item .env.example .env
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

The API starts at http://localhost:5001. The development origins are paired: Vite at `http://localhost:5176`, API at `http://localhost:5001`, `CLIENT_ORIGIN=http://localhost:5176`, and `VITE_API_BASE_URL=http://localhost:5001/api`.

## Deploy to Vercel and Render (free tier)

The frontend is configured for Vercel in `frontend/vercel.json`. Import this repository and set the Vercel project Root Directory to `frontend`. Set the production environment variable `VITE_API_BASE_URL` to the public Render API origin followed by `/api`, for example `https://expenseiq-api.onrender.com/api`. Production builds reject a missing, non-HTTPS, localhost, or non-`/api` URL rather than silently shipping a browser bundle that calls the developer's machine.

The root `render.yaml` defines a Render free Node web service and free managed PostgreSQL database in the same region. It generates `JWT_SECRET`, reads the database connection string from Render's private database resource, and asks for `CLIENT_ORIGIN` so the exact Vercel origin can be entered after Vercel assigns it. Do not use `*` for `CLIENT_ORIGIN`. The Render service runs the idempotent, transaction-wrapped migrations before starting the API; it does not drop or reset tables. A newly provisioned database is blank; no local data is copied.

The Blueprint sets `DATABASE_SSL_MODE=require` only for the internal Render database connection. This keeps TLS encryption enabled while skipping certificate identity verification because Render's private PostgreSQL endpoint uses a self-signed certificate. This trades protection against a certificate-spoofing intermediary on that private connection for compatibility. Other production database connections keep strict certificate verification unless this Render-specific setting is explicitly configured. Never use this mode with a public database URL.

Deployment order: provision the Render Blueprint and blank database, deploy the Vercel project with the generated Render API URL, then set Render `CLIENT_ORIGIN` to the exact Vercel production URL and redeploy the API. If Render requests the Vercel origin during Blueprint setup, use the final production domain you selected in Vercel. Keep the backend and database in the same region and use the database's private connection string reference from the Blueprint.

Render's free web service sleeps after 15 minutes of inactivity and can take about a minute to wake on the next request. Free Render Postgres is limited to 1 GB, expires 30 days after creation, and has no backups; after expiry it is inaccessible and can be deleted after the grace period. This setup is suitable for a temporary demonstration, not dependable long-term production. Set a reminder to export or upgrade before the database expires. These limits are documented by [Render](https://render.com/docs/free).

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

- PORT: API server port (default: 5001)
- NODE_ENV: runtime environment
- CLIENT_ORIGIN: single allowed frontend origin (development default: `http://localhost:5176`)
- DATABASE_URL: PostgreSQL connection string. On Render, use the private internal URL.
- DATABASE_SSL_MODE: Leave unset for strict production certificate verification. Set to `require` only for Render's private internal PostgreSQL endpoint; TLS stays enabled, but certificate verification is skipped.
- JWT_SECRET: unique secret used to sign access tokens (at least 32 bytes)
- JWT_EXPIRES_IN: token lifetime accepted by jsonwebtoken (default: 1h)
- TRUST_PROXY_HOPS: trusted reverse proxy count (default: 0; set only when the deployment proxy topology is known)

For the frontend, `VITE_API_BASE_URL` defaults to `http://localhost:5001/api`. In production set it to the deployed API URL and set `CLIENT_ORIGIN` to the exact deployed frontend origin. Production PostgreSQL connections verify TLS certificates.

Registration is limited to five attempts per source IP per hour, and login to ten attempts per source IP per fifteen minutes. Limits use an in-process store, so a multi-instance deployment should put a shared rate-limit store at the trusted edge or use a shared store before scaling horizontally. Behind a reverse proxy, set `TRUST_PROXY_HOPS` to the exact number of trusted proxy hops; leave it at `0` for direct local access. Production startup requires a valid `JWT_SECRET`, `DATABASE_URL`, and explicit `CLIENT_ORIGIN`.

If a port is occupied, select another backend `PORT` and make `VITE_API_BASE_URL` point to it; set `CLIENT_ORIGIN` to the exact Vite origin. Do not use wildcard CORS. The default 5001/5176 pair avoids the older ExpenseIQ checkout on 5000/5173.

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

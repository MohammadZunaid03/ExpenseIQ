# Financial activity history

## Verification status

The merged implementation is available on main. Automated tests exercise the activity service with fake dependencies. Live Atlas integration and desktop/mobile staging browser verification remain pending. See [the verification report](../MONGODB_TEST_REPORT.md) and [the setup guide](../MONGODB_SETUP_GUIDE.md) for the current staging requirements.

The MongoDB connection module loads the local environment before reading `MONGODB_URI`. Hosted services can supply that variable directly. A missing URI leaves activity storage disabled while PostgreSQL financial workflows continue.

The staging Atlas Free deployment has been created. The staging API build failed during PostgreSQL authentication, and the Atlas URI has not yet been configured in the staging service. See the [staging test report](../MONGODB_TEST_REPORT.md) for the preview URL and pending checks.

The latest manual staging redeploy also failed during PostgreSQL authentication. The service's saved variable list did not show `MONGODB_URI`. Live event and recovery checks remain pending.

The subsequent redeploy at `5191911` failed at the same migration step. The three public health requests timed out. No live activity event, pagination or outage/recovery checks were completed.

PostgreSQL remains the source of truth for users, transactions, categories, budgets, savings goals and contributions. All calculations and reports continue to use PostgreSQL.

```text
Browser → Express → PostgreSQL (financial records and reports)
              └──→ MongoDB (best-effort financial activity history)
Browser ← Express ← MongoDB (current user's history)
```

The official MongoDB Node.js driver provides a shared connection pool without introducing another object mapping layer. The application starts without MongoDB. Financial writes return after PostgreSQL succeeds, while activity writes run asynchronously. Missing configuration, connection failures, process shutdown and a full pending queue can cause history entries to be lost. This history is not a durable ledger. No backfill is performed.

## Collection

The `activity_history` collection contains `_id`, `eventType` (for example `transaction.created`), `userId` (PostgreSQL UUID), `entityType`, `entityId`, `timestamp`, `metadata` and an optional `requestId` when supplied to the service. Metadata only includes a supported income or expense type for transactions and categories. Names, amounts, notes and descriptions are excluded. Savings contributions appear as savings goal updates.

Indexes cover user and descending time and ID, event type and time, and entity type and ID. There is no automatic expiry. Establish a retention policy before adding any TTL index.

## API and UI

`GET /api/activity?page=1&limit=20` returns the signed-in user's events, total, page and limit. Limits range from 1 to 100 and pages from 1 to 10000. Ordering is by descending timestamp and ID. The Activity History section supports pagination, refresh, the existing theme and mobile layouts. `GET /api/health/activity` reports whether activity storage is configured and connected.

## Local setup

Use Node.js 22.24 or later, or Node.js 24 as used in CI. Configure an isolated local PostgreSQL database using the existing DATABASE_URL instructions. Apply the existing SQL migrations with `npm run db:migrate` in backend. Set MONGODB_URI in your private backend environment to a separate MongoDB database URI. The URI must include the database name. Leave it blank to run without activity storage. Never commit environment files.

Run `npm ci` and `npm run dev` in backend and frontend separately. Use the existing frontend API URL setting. The driver creates the collection and indexes on first use. The MongoDB account needs read, write and index creation access to this database.

## Tests

Run `npm test` in backend and frontend and `npm run build` in frontend. The activity tests use in-memory fakes and do not connect to external databases. For manual integration testing, use isolated PostgreSQL and MongoDB databases and synthetic accounts only. Create, edit and delete each financial record, then open Activity History and check pagination and theme layouts.

## Staging configuration

For a separate staging service, set MONGODB_URI privately in that service's environment and point it to a dedicated staging database. Keep DATABASE_URL set to the separate staging PostgreSQL database. Use the existing PostgreSQL migration process only against staging. Restart the staging service after updating its environment and check its activity health endpoint. No deployment or environment changes are made by this feature.

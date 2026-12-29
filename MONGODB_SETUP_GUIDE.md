# MongoDB setup guide

## Staging status

An Atlas Free deployment named `expenseiq-staging` was created in a separate ExpenseIQ staging project. Connection to the application is pending private URI entry. The existing Render staging API was switched to `fix/mongodb-release-readiness`, but its build failed because PostgreSQL rejected the configured credentials during migration. No production settings were changed.

The [staging API](https://expenseiq-staging-api.onrender.com) and [preview](https://expense-fxpkdlcob-zunaid-s-projects1.vercel.app) are separate from the production services. The preview API variable was set for the release-readiness branch only. The preview sign-in screen loads, but authenticated workflows have not been verified.

For the next staging attempt, enter the current isolated Neon staging direct connection string (`ep-snowy-boat-borc381v.c-11.us-east-2.aws.neon.tech`, pooling OFF, database `neondb`, role `neondb_owner`) as `DATABASE_URL` and the Atlas staging connection string (including `/expenseiq_staging`) as `MONGODB_URI` directly in the Render staging environment editor (`expenseiq-staging-api`, `srv-dckbdv2fngtc738bb090`). Non-secret staging settings (`CLIENT_ORIGIN`, `TRUST_PROXY_HOPS=1`, Health Check Path `/api/health`) and Render Oregon outbound CIDRs in Atlas Network Access (`74.220.48.0/24`, `74.220.56.0/24`) are already configured. Save and rebuild only the staging service. Alternatively, use Render's single-key REST API (`PUT https://api.render.com/v1/services/srv-dckbdv2fngtc738bb090/env-vars/{DATABASE_URL|MONGODB_URI}`) followed by `POST /v1/services/srv-dckbdv2fngtc738bb090/deploys`. Never share either URI in chat.

The latest manual redeploy still failed with PostgreSQL password authentication rejected. `MONGODB_URI` was not listed in the service's saved variables. Check that both entries are saved on `expenseiq-staging-api`, then rebuild and inspect the deployment result before testing the health endpoints.

The subsequent deploy of `5191911` produced the same PostgreSQL authentication failure. The service variable list still did not display `MONGODB_URI`. Confirm the saved entries on the staging service before retrying. Credential values were not inspected.

Use a dedicated Atlas Free deployment and a separate staging database name if the free option is available in your account. Confirm the deployment is free before creating it. Configure the Atlas URI privately as `MONGODB_URI` in the isolated staging API service. Keep the existing `DATABASE_URL` pointed only at isolated staging PostgreSQL. Do not copy either URI into source files or reports.

After staging configuration, check `/api/health/database` and `/api/health/activity` on the staging API. Use a separately configured frontend preview that points to that API. Verify both themes, financial workflows and activity pagination with synthetic accounts. Check financial operations with MongoDB unavailable in staging only, then restore the staging configuration. Record the actual staging URLs and results in the test report.

The local configuration module now loads `backend/.env` before initializing MongoDB. Hosted services can supply `MONGODB_URI` directly in their environment. Do not commit `.env` files.

1. Create a dedicated local or staging MongoDB database. Keep production databases out of development and testing.
2. Set MONGODB_URI privately in the backend environment. Include the database name. Use the provider's TLS connection settings for hosted MongoDB.
3. Configure the existing DATABASE_URL separately for isolated PostgreSQL. Apply existing migrations only to that isolated database.
4. Install dependencies with npm ci in backend and frontend. Start both development servers using npm run dev.
5. Check /api/health/activity and open Activity History after making synthetic financial changes.

Leaving MONGODB_URI blank disables activity storage. Financial operations continue. MongoDB creates indexes on startup or on the next history operation after a connection becomes available.

For staging, configure the URI in the staging service environment only, then restart that service. Keep `NODE_ENV=production` on hosted staging so PostgreSQL TLS verification and required env-var enforcement remain active, and set `APP_ENV=staging` so `/api/health` reports `"staging"` instead of `"production"`. Any future production rollout requires separate approval and environment configuration. This change does not deploy anything.

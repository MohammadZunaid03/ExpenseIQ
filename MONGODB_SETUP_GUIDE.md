# MongoDB setup guide

1. Create a dedicated local or staging MongoDB database. Keep production databases out of development and testing.
2. Set MONGODB_URI privately in the backend environment. Include the database name. Use the provider's TLS connection settings for hosted MongoDB.
3. Configure the existing DATABASE_URL separately for isolated PostgreSQL. Apply existing migrations only to that isolated database.
4. Install dependencies with npm ci in backend and frontend. Start both development servers using npm run dev.
5. Check /api/health/activity and open Activity History after making synthetic financial changes.

Leaving MONGODB_URI blank disables activity storage. Financial operations continue. MongoDB creates indexes on startup or on the next history operation after a connection becomes available.

For staging, configure the URI in the staging service environment only, then restart that service. Any future production rollout requires separate approval and environment configuration. This change does not deploy anything.

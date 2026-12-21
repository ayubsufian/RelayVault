# RelayVault

A secure app for time-limited handoffs and scheduled safety check-ins. Missed check-ins trigger reminders, a configurable grace period, then fresh links for confirmed contacts.

## Repository layout

- `backend/` — Express API, services, persistence models, security middleware, and API documentation.
- `frontend/` — independently buildable React + TypeScript + Vite web application.
- `backend/test/` — backend unit and opt-in integration tests.
- `DEPLOYMENT.md` — single-host production deployment and database upgrade steps.

The backend and frontend are npm workspaces. Run `npm install` once in the
repository root; use the root `package-lock.json` for both applications. Do not
install dependencies from `frontend/` or create a frontend lockfile.

Local environment files live with their owning application: `backend/.env` for
server secrets and `frontend/.env` for browser-safe `VITE_*` values. Production
deployments should inject environment variables through the deployment platform.

## Existing database upgrades

Back up the database and stop the backend before applying an upgrade migration.
Check that `backend/.env` points to the intended database before running a local
migration from the repository root.

- If the existing `users` documents still use `username`, run:

      npm run migrate:username-to-name --workspace backend -- --confirm

- To enable per-recipient handoff links on an existing database, run:

      npm run migrate:handoff-recipient-tracking --workspace backend -- --confirm

  Existing active handoffs need to be resent so recipients receive unique,
  tracked links. The production commands are in [DEPLOYMENT.md](./DEPLOYMENT.md).

## Backend tests

Run the default backend tests with `npm run test:backend`. The opt-in integration
suite runs separately with `npm run test:integration` and requires dedicated test
services. Copy `backend/.env.test.example` to `backend/.env.test`, then set
`TEST_MONGODB_URI` to a replica-set MongoDB test deployment separate from the
deployment in `backend/.env`, and `TEST_REDIS_URL` to a separate Redis endpoint
or logical database. The MongoDB URI's database path must be `relayvault_test`;
the test user must be able to create and drop the runner's temporary test database.
Never point either test URI at a production database or the same Redis database
used by `backend/.env`.

Start the separate MongoDB replica set and Redis service used by the example
test endpoints with:

    docker compose -p relayvault-test -f compose.test.yaml up -d

After the integration run, stop and remove those test services with:

    docker compose -p relayvault-test -f compose.test.yaml down

The integration runner creates a uniquely named test database for each run,
serializes the suites, mocks Brevo requests, clears only the selected test Redis
database, and drops the temporary MongoDB database afterward. Integration app
servers run without the background email worker; tests that exercise delivery
call the outbox service directly against the mocked provider.

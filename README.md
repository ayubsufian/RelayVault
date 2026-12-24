# RelayVault

A secure app for time-limited handoffs and scheduled safety check-ins. Missed check-ins trigger reminders, a configurable grace period, then fresh links for confirmed contacts.

## Repository layout

- `backend/` — Express API, services, persistence models, security middleware, and API documentation.
- `frontend/` — independently buildable React + TypeScript + Vite web application.
- `backend/test/` — backend unit and opt-in integration tests.

The backend and frontend are npm workspaces. Run `npm install` once in the
repository root; use the root `package-lock.json` for both applications. Do not
install dependencies from `frontend/` or create a frontend lockfile.

## Environment files

For local development, copy `backend/.env.example` to `backend/.env` and
`frontend/.env.development.local.example` to
`frontend/.env.development.local`. Update an existing file in place instead of
overwriting local values. Never put backend credentials in a frontend env file;
Vite values are bundled into browser code.

Start the local MongoDB replica set and Redis services with:

    docker compose -f compose.dev.yaml up -d --wait --wait-timeout 120

The backend reads `backend/.env` during local development. The frontend reads
`frontend/.env.development.local` through Vite.

## Production deployment

The backend runs on Railway using `Dockerfile.railway-api`. Set
`RAILWAY_DOCKERFILE_PATH=Dockerfile.railway-api` in the Railway service settings
and configure the backend runtime values as Railway service variables. The API
reads those values from the process environment; production credentials do not
belong in repository env files. The image sets `NODE_ENV=production` and
`PORT=8000`.

Configure Railway's HTTP healthcheck path as `/health/ready`. It returns `2xx`
only while MongoDB, Redis, and both background workers are available. Set
`RAILWAY_DEPLOYMENT_DRAINING_SECONDS=30` so Railway gives the process time to
stop accepting requests, finish active work, and close its database connections
after sending `SIGTERM`. Set `TRUST_PROXY` to the finite proxy-hop count for the
production request path; do not use `true` unless every possible route to the
service passes through trusted proxies.

The Vercel project should use the repository root. `vercel.json` defines a
clean install that includes frontend build dependencies, the frontend build
command, output directory, and production API rewrite. The API rewrite only
applies on `relayvault-theta.vercel.app`, so preview deployments do not send
requests to the production backend. Give preview deployments a separate staging
API before using them for end-to-end testing.

Set a unique `METRICS_TOKEN` of at least 32 characters in Railway. Production
startup fails if it is missing or too short; it protects `/health/metrics`.
Production also requires TLS for MongoDB (`mongodb+srv://` with TLS enabled, or
`mongodb://` with `tls=true`) and Redis (`rediss://`). `CLIENT_URL` and the Google
OAuth callback URLs must match the public frontend origin.

Generate separate random token secrets with:

    node -e "console.log(require('node:crypto').randomBytes(48).toString('base64url'))"

Generate each 32-byte encryption key separately with:

    node -e "console.log(require('node:crypto').randomBytes(32).toString('base64'))"

Keep the two encryption keys stable and backed up securely because replacing
one makes data encrypted with the old key unreadable. Local backend and frontend
env files are ignored by Git. Store production values in Railway service
variables, not in this repository.

## Existing database upgrades

Back up the database and stop the backend before applying an upgrade migration.
Check that `backend/.env` points to the intended database before running a local
migration from the repository root.

- If the existing `users` documents still use `username`, run:

      npm run migrate:username-to-name --workspace backend -- --confirm

- To enable per-recipient handoff links on an existing database, run:

      npm run migrate:handoff-recipient-tracking --workspace backend -- --confirm

  Existing active handoffs need to be resent so recipients receive unique,
  tracked links.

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

    docker compose -p relayvault-test -f compose.test.yaml up -d --wait --wait-timeout 120

After the integration run, stop and remove those test services with:

    docker compose -p relayvault-test -f compose.test.yaml down --volumes

The integration runner creates a uniquely named test database for each run,
serializes the suites, mocks Brevo requests, clears only the selected test Redis
database, and drops the temporary MongoDB database afterward. Integration app
servers run without the background email worker; tests that exercise delivery
call the outbox service directly against the mocked provider.

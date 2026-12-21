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

If the local files do not already exist, copy `backend/.env.example` to
`backend/.env` for API settings and `frontend/.env.development.local.example` to
`frontend/.env.development.local` for the development API URL. Update an
existing file in place instead of overwriting its local values. Never put
backend credentials in a frontend environment file; Vite values are bundled
into browser code.

The production Compose setup uses two files with different roles. If
`.env.compose` does not exist, copy `.env.compose.example` to `.env.compose`;
otherwise add `APP_DOMAIN` to the existing file. Set it to the public hostname
without a scheme. Because `.env.compose` is a custom filename, pass it explicitly
to every production Compose command with `--env-file .env.compose`. Compose uses
it for interpolation and passes only `APP_DOMAIN` to Caddy; it does not
automatically pass other values from the file into containers. The hostname must
match `CLIENT_URL` and the Google callback URLs in the API configuration. Create
`backend/.env.production` from
`backend/.env.production.example` for API settings and secrets, or update an
existing file without overwriting its values. Compose loads it into the API
service. The API image sets `NODE_ENV=production` and `PORT=8000`.
Set a unique `METRICS_TOKEN` of at least 32 characters. Production startup fails
if it is missing or too short; it protects `/health/metrics`. Production also
requires TLS for MongoDB (`mongodb+srv://` with TLS enabled, or `mongodb://` with
`tls=true`) and Redis (`rediss://`).

Replace every secret placeholder with a different random value. Generate token
secrets with:

    node -e "console.log(require('node:crypto').randomBytes(48).toString('base64url'))"

Generate each encryption key separately with:

    node -e "console.log(require('node:crypto').randomBytes(32).toString('base64'))"

Keep the two encryption keys stable and backed up because replacing one makes
data encrypted with the old key unreadable. Local backend and frontend `.env`
files, the root Compose `.env`, and `backend/.env.production` are ignored by Git.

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

    docker compose -p relayvault-test -f compose.test.yaml up -d

After the integration run, stop and remove those test services with:

    docker compose -p relayvault-test -f compose.test.yaml down

The integration runner creates a uniquely named test database for each run,
serializes the suites, mocks Brevo requests, clears only the selected test Redis
database, and drops the temporary MongoDB database afterward. Integration app
servers run without the background email worker; tests that exercise delivery
call the outbox service directly against the mocked provider.

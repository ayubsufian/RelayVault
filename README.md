# RelayVault

RelayVault is a web app for preparing private instructions for people you trust. You can email a time-limited handoff directly, or schedule recurring check-ins that can notify confirmed contacts with temporary links if you miss a check-in and its grace period ends.

RelayVault is not an emergency-response service. A missed check-in is not proof of an emergency.

## Features

- Email and password accounts, Google sign-in, email verification, password recovery, and multi-factor authentication with recovery codes.
- Handoffs with multiple recipients, recipient-specific sections, optional attachments, opening limits, expiration, delivery status, resend, and revocation.
- Daily or weekly safety check-ins with time-zone-aware schedules, reminders, grace periods, confirmed contacts, pause and resume controls, and scheduled release links.
- Encrypted instruction and attachment storage, plus an API documented with OpenAPI and served through Swagger UI.

## Architecture

This is an npm workspaces monorepo. The React frontend and Express API run as separate processes during local development. Docker Compose provides the local data services; it does not start the app itself.

| Area | Implementation |
| --- | --- |
| Frontend | React, TypeScript, Vite, Tailwind CSS |
| API | Node.js, Express, Mongoose |
| Database | MongoDB replica set; transactions are used by the API |
| Rate limits and shared state | Redis |
| Email delivery | Brevo API, with a database-backed outbox worker |
| Scheduled check-ins | Background worker in the API process |

```text
backend/       Express API, models, services, OpenAPI document, and backend tests
frontend/      React app, pages, components, and frontend tests
compose.dev.yaml   Local MongoDB replica set and Redis
compose.test.yaml  Isolated MongoDB replica set and Redis for integration tests
Dockerfile.railway-api  Production API container definition
vercel.json    Frontend build and deployment routing
```

## Requirements

- Node.js **26.13.0** (the version used by CI and the API container)
- npm
- Docker with the Docker Compose plugin, for local MongoDB and Redis
- Google OAuth credentials and a Brevo API key to use Google sign-in and real email delivery

## Local development

### 1. Install dependencies

From the repository root:

```sh
npm ci
```

### 2. Create local environment files

Copy `backend/.env.example` to `backend/.env` and `frontend/.env.development.local.example` to `frontend/.env.development.local`. These local files are ignored by Git.

The frontend example points to `http://localhost:8000/api/v1`; the backend example points email links to `http://localhost:3000`. Keep those values aligned with the local ports below.

Generate independent values for the backend secrets and encryption keys with Node.js:

```sh
node -e "const c=require('node:crypto'); for (const n of ['ACCESS_TOKEN_SECRET','REFRESH_TOKEN_SECRET','MFA_REAUTH_SECRET']) console.log(n+'='+c.randomBytes(32).toString('base64url')); for (const n of ['MFA_ENCRYPTION_KEY','HANDOFF_ENCRYPTION_KEY']) console.log(n+'='+c.randomBytes(32).toString('base64'))"
```

Paste the generated values into `backend/.env`. The three token secrets must each be at least 32 characters; the two encryption keys must each decode from Base64 to exactly 32 bytes. Keep the keys private and backed up: losing an encryption key makes data encrypted with it unreadable.

The backend requires the variables listed in `backend/.env.example` to be present. Valid provider credentials are needed for the related flows: configure a verified Brevo sender and register these Google OAuth redirect URIs for local development:

```text
http://localhost:8000/api/v1/auth/google/callback
http://localhost:8000/api/v1/auth/google/link/callback
http://localhost:8000/api/v1/auth/google/mfa-reauth/callback
```

### 3. Start MongoDB and Redis

```sh
docker compose -f compose.dev.yaml up -d --wait
```

This starts MongoDB on `127.0.0.1:27017` as replica set `rs0` and Redis on `127.0.0.1:6379`. The replica set is required because the API uses MongoDB transactions.

### 4. Start the API and frontend

Run each command in a separate terminal from the repository root:

```sh
npm run dev
```

```sh
npm run dev --workspace frontend
```

Open <http://localhost:3000>. The API listens on port `8000` by default.

To stop the local data services, run `docker compose -f compose.dev.yaml down`. Add `--volumes` only when you also want to delete the local MongoDB data volume.

## Configuration

Use the checked-in examples as the source of truth for variable names and local defaults:

- [Backend environment example](backend/.env.example)
- [Integration-test environment example](backend/.env.test.example)
- [Frontend environment example](frontend/.env.development.local.example)

The frontend variable `VITE_API_BASE_URL` is bundled into browser code and must never contain a secret. Backend credentials and encryption keys belong only in backend runtime environment variables.

Production startup has stricter validation than local development. Set `NODE_ENV=production`, `METRICS_TOKEN`, and `TRUST_PROXY`; use HTTPS for the client and OAuth callback URLs, TLS for MongoDB, and `rediss://` for Redis. `TRUST_PROXY` must be a positive hop count matching the deployed proxy path. The metrics endpoint requires `Authorization: Bearer <METRICS_TOKEN>` in production.

## Commands

Run these from the repository root:

| Command | Purpose |
| --- | --- |
| `npm run start` | Start the API without the development file watcher |
| `npm run dev` | Start the API with Nodemon |
| `npm run dev --workspace frontend` | Start the Vite frontend dev server |
| `npm run build:frontend` | Type-check and build the frontend into `frontend/dist` |
| `npm test` | Run frontend tests, OpenAPI route validation, and backend unit tests |
| `npm run test:integration` | Run backend integration tests against isolated services |
| `npm run test:production-config` | Check production environment validation |
| `npm run docs:validate` | Verify documented OpenAPI operations match Express routes |
| `npm run audit` | Run `npm audit` across workspaces at high severity or above |

`npm test` does not run the integration suite. The integration runner uses a uniquely named MongoDB database and flushes the Redis database selected by `TEST_REDIS_URL`; only point it at disposable, isolated test services.

### Integration tests

Copy `backend/.env.test.example` to `backend/.env.test`. Keep `TEST_MONGODB_URI` on a dedicated MongoDB replica set and use the base database name `relayvault_test`; the runner creates a unique database for each run. `TEST_REDIS_URL` must select a Redis endpoint or logical database different from the normal `REDIS_URL`.

Start the isolated test services, run the test command, then stop the services:

```sh
docker compose -p relayvault-test -f compose.test.yaml up -d --wait --wait-timeout 120
npm run test:integration
docker compose -p relayvault-test -f compose.test.yaml down --volumes --remove-orphans
```

The test compose file uses MongoDB port `27018` and Redis port `6380`. The integration runner removes its generated MongoDB database and clears the selected test Redis database. Never configure these test endpoints to use production data.

## API and health endpoints

- API routes use the `/api/v1` prefix.
- API documentation:
  - Local: [Swagger UI](http://localhost:8000/api/docs/) · [OpenAPI JSON](http://localhost:8000/api/docs/openapi.json)
  - Production (Railway): [Swagger UI](https://relayvault-production.up.railway.app/api/docs/) · [OpenAPI JSON](https://relayvault-production.up.railway.app/api/docs/openapi.json)
- Liveness: `/health/live`
- Readiness: `/health/ready` (checks MongoDB, Redis, and both background workers)
- Metrics: `/health/metrics`

The OpenAPI source is maintained in [`backend/src/docs/openapi.js`](backend/src/docs/openapi.js). Run `npm run docs:validate` after changing API routes or the contract.

## Deployment

The repository includes a Vercel frontend configuration and a Railway API container definition. The Vercel configuration contains a hostname-specific API rewrite; update the rewrite and OAuth callback URLs when deploying under different domains. Configure the production environment requirements above in the API host, and provide the frontend with the production API base URL at build time.

## Security and privacy

Instruction text and attachments are encrypted before storage with AES-256-GCM. RelayVault can decrypt that data to provide the service, so this is **not end-to-end encryption**. Keep encryption keys outside source control, restrict access to them, and plan key rotation together with the encrypted data.

Email and redemption links grant access to sensitive workflows or content. Share them only with intended recipients. Safety check-ins can send reminders and alert confirmed contacts after the grace period, but they do not verify a person's condition or contact emergency services.

## License

There is no repository-root `LICENSE` file. The backend package metadata lists ISC, but that alone does not define a license for the full monorepo.

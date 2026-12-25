# RelayVault

RelayVault is a web app for preparing private instructions for people you trust. You can email a time-limited handoff directly, or schedule recurring check-ins that can notify confirmed contacts with temporary links if you miss a check-in and its grace period ends.

RelayVault is not an emergency-response service. A missed check-in is not proof of an emergency.

## Features

- Email and password accounts, Google sign-in, email verification, password recovery, and multi-factor authentication with recovery codes.
- Handoffs with multiple recipients, recipient-specific sections, optional attachments, opening limits, expiration, delivery status, resend, and revocation.
- Daily or weekly safety check-ins with time-zone-aware schedules, reminders, grace periods, confirmed contacts, pause and resume controls, and scheduled release links.
- Encrypted storage for instructions and attachments.

## Architecture

This is an npm workspaces monorepo. The React frontend and Express API run as separate processes during local development. Docker Compose provides MongoDB and Redis.

| Area | Implementation |
| --- | --- |
| Frontend | React, TypeScript, Vite, Tailwind CSS |
| API | Node.js, Express, Mongoose |
| Database | MongoDB replica set; transactions are used by the API |
| Rate limits and shared state | Redis |
| Email delivery | Brevo API, with a database-backed outbox worker |
| Scheduled check-ins | Background worker in the API process |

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

Copy [`backend/.env.example`](backend/.env.example) to `backend/.env` and [`frontend/.env.development.local.example`](frontend/.env.development.local.example) to `frontend/.env.development.local`. These local files are ignored by Git. Replace the backend placeholders before starting the API.

The frontend example points to `http://localhost:8000/api/v1`; the backend example points email links to `http://localhost:3000`. Keep those values aligned with the local ports below.

Generate independent values for the backend secrets and encryption keys with Node.js:

```sh
node -e "const c=require('node:crypto'); for (const n of ['ACCESS_TOKEN_SECRET','REFRESH_TOKEN_SECRET','MFA_REAUTH_SECRET']) console.log(n+'='+c.randomBytes(32).toString('base64url')); for (const n of ['MFA_ENCRYPTION_KEY','HANDOFF_ENCRYPTION_KEY']) console.log(n+'='+c.randomBytes(32).toString('base64'))"
```

Paste the generated values into `backend/.env`. Back up the encryption keys securely; losing a key makes data encrypted with it unreadable.

Configure a verified Brevo sender for email delivery. Register these Google OAuth redirect URIs for local development:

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

## Commands

Run these from the repository root:

| Command | Purpose |
| --- | --- |
| `npm run start` | Start the API without the development file watcher |
| `npm run dev` | Start the API with Nodemon |
| `npm run dev --workspace frontend` | Start the Vite frontend dev server |
| `npm run build:frontend` | Type-check and build the frontend into `frontend/dist` |
| `npm test` | Run frontend tests, OpenAPI route validation, and backend unit tests |
| `npm run test:production-config` | Check production environment validation |
| `npm run docs:validate` | Verify documented OpenAPI operations match Express routes |
| `npm run audit` | Run `npm audit` across workspaces at high severity or above |

`npm test` does not run the integration suite; see the setup below.

### Integration tests

Copy [`backend/.env.test.example`](backend/.env.test.example) to `backend/.env.test`. Point `TEST_MONGODB_URI` at a dedicated MongoDB replica set and `TEST_REDIS_URL` at a disposable Redis endpoint or database that is separate from `REDIS_URL`. The runner creates a unique MongoDB database and clears the selected Redis database, so never use production or data you need.

Start the isolated test services, run the test command, then stop the services:

```sh
docker compose -p relayvault-test -f compose.test.yaml up -d --wait --wait-timeout 120
npm run test:integration
docker compose -p relayvault-test -f compose.test.yaml down --volumes --remove-orphans
```

## API and health endpoints

- API routes use the `/api/v1` prefix.
- API documentation:
  - Local: [Swagger UI](http://localhost:8000/api/docs/) · [OpenAPI JSON](http://localhost:8000/api/docs/openapi.json)
  - Production (Railway): [Swagger UI](https://relayvault-production.up.railway.app/api/docs/) · [OpenAPI JSON](https://relayvault-production.up.railway.app/api/docs/openapi.json)
- Liveness: `/health/live`
- Readiness: `/health/ready` (checks MongoDB, Redis, and both background workers)
- Metrics: `/health/metrics`

To view production metrics in a browser, open the [production Swagger UI](https://relayvault-production.up.railway.app/api/docs/), select **Authorize**, and enter the Railway `METRICS_TOKEN` under `metricsToken` without the `Bearer ` prefix. Then execute `GET /health/metrics`. Swagger UI sends the token in the `Authorization` header.

The OpenAPI source is maintained in [`backend/src/docs/openapi.js`](backend/src/docs/openapi.js).

## Deployment

Vercel builds the frontend and Railway runs the API. The checked-in Vercel configuration rewrites `/api/*` and `/health/*` only for `relayvault-theta.vercel.app`. For another domain, update those rewrites, `CLIENT_URL`, `VITE_API_BASE_URL`, and the Google OAuth redirect URIs. `VITE_API_BASE_URL` is public browser configuration and must not contain secrets.

Set backend variables from [`backend/.env.example`](backend/.env.example). Production also requires `NODE_ENV=production`, `METRICS_TOKEN`, and a positive `TRUST_PROXY` value matching the proxy path. Use HTTPS for the client and OAuth URLs, TLS for MongoDB, and `rediss://` for Redis.

## Security and privacy

Instruction text and attachments are encrypted before storage with AES-256-GCM. RelayVault can decrypt that data to provide the service, so this is **not end-to-end encryption**. Keep encryption keys outside source control, restrict access to them, and plan key rotation together with the encrypted data.

Email and redemption links grant access to sensitive workflows or content. Share them only with intended recipients.

## License

The backend package declares ISC, but the repository has no root `LICENSE` file.

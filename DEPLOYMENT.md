# Production deployment

This repository includes a Docker Compose recipe for one Linux host. Caddy
terminates HTTPS, NGINX serves the frontend and proxies the API on the private
Compose network, and the API connects to managed MongoDB and Redis services.
The recipe does not run databases on the application host.

## Requirements

- Docker Engine with Docker Compose v2.
- A public domain whose DNS points to the host, with inbound TCP ports 80 and
  443 available. Caddy obtains and renews the HTTPS certificate.
- A MongoDB replica set and Redis service with authentication and TLS enabled.
- A production Brevo sender and Google OAuth client configured for the app's
  public domain.

The frontend and API share one origin. This is required by the API's strict
session cookies and keeps the API private to the Compose network.

## Configure

Copy `.env.compose.example` to the repository root as `.env` and set
`APP_DOMAIN` to the public app hostname. Copy
`backend/.env.production.example` to `backend/.env.production`; replace every
placeholder with the production value. Keep both files out of source control.
The backend file contains secrets, so restrict access to the deployment
operator. Prefer your host's secret manager when it can inject the required
environment variables directly.

Generate separate token secrets with:

    node -e "console.log(require('node:crypto').randomBytes(48).toString('base64url'))"

Generate each encryption key with:

    node -e "console.log(require('node:crypto').randomBytes(32).toString('base64'))"

Use a new output for every secret. Keep the two encryption keys backed up and
stable: replacing either key makes data encrypted with the old key unreadable.

Set `MONGODB_URI` to the managed replica-set URI and `REDIS_URL` to its TLS
endpoint using `rediss://`. Use TLS for MongoDB as well; managed `mongodb+srv://`
services normally enable it by default. Set `CLIENT_URL` and all three Google
callback URLs to the same public origin, and register those exact callback URLs
with Google. Verify the sender domain with Brevo before enabling real email.

`TRUST_PROXY=2` matches the included Caddy through NGINX to API path. If you add a CDN
or another trusted proxy, update the value to the exact number of trusted hops
and configure the proxy to overwrite forwarded headers. The API service has no
host port published.

## Start the app

Validate the Compose configuration, build the production images, and start the
services:

    docker compose -f compose.production.yaml config -q
    docker compose -f compose.production.yaml build
    docker compose -f compose.production.yaml up -d

Check the services and public readiness endpoint:

    docker compose -f compose.production.yaml ps
    curl -fsS https://app.example.com/health/ready

Replace `app.example.com` with the value of `APP_DOMAIN`. The API readiness
check requires MongoDB, Redis, and the email worker to be available. Caddy's
certificate data is held in the `caddy_data` volume; retain it with the host's
backups.

## Upgrade an existing database

Take and verify a database backup before migrations. Build the new app version,
then stop the running app before changing the schema:

    docker compose -f compose.production.yaml build
    docker compose -f compose.production.yaml stop api web

Run only the migrations that apply to the existing schema:

    docker compose -f compose.production.yaml run --rm --no-deps api node backend/scripts/migrate-username-to-name.js --confirm
    docker compose -f compose.production.yaml run --rm --no-deps api node backend/scripts/migrate-handoff-recipient-tracking.js --confirm

The username migration is for databases that still store `username` in user
documents. The recipient-tracking migration enables unique recipient links;
existing active handoffs must be resent after the migration. Start the new app
version after the required migrations finish:

    docker compose -f compose.production.yaml up -d

The migrations change existing data and have no automatic rollback. Keep the
verified backup available until the upgraded app is confirmed healthy.

## Maintenance

Schedule and test MongoDB backups and restores, monitor `/health/ready` and the
API logs, and rotate provider credentials through the host's secret management
process. Review the pinned Caddy and NGINX tags for security updates and update
them before rebuilding. Rebuild the Node image regularly to pick up supported
Node 26 patch releases. For multi-host availability, use a managed container
platform and retain the same same-origin proxy and secret requirements.

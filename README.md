# RelayVault

A secure, time-limited handoff app for sharing important emergency instructions with trusted recipients.

## Repository layout

- `backend/` — Express API, services, persistence models, security middleware, and API documentation.
- `frontend/` — independently buildable React + TypeScript + Vite web application.
- `backend/test/` — backend unit and opt-in integration tests.

The backend and frontend are npm workspaces. Run `npm install` once in the
repository root; use the root `package-lock.json` for both applications. Do not
install dependencies from `frontend/` or create a frontend lockfile.

Local environment files live with their owning application: `backend/.env` for
server secrets and `frontend/.env` for browser-safe `VITE_*` values. Production
deployments should inject environment variables through the deployment platform.

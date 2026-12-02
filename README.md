# RelayVault

A secure, time-limited handoff app for sharing important emergency instructions with trusted recipients.

## Repository layout

- `backend/` — Express API, services, persistence models, security middleware, and API documentation.
- `frontend/` — independently buildable React + TypeScript + Vite web application.
- `test/` — backend unit and opt-in integration tests.

The backend and frontend are separate package boundaries. Run `npm install` in
the repository root for the API and `frontend/` for the web application.

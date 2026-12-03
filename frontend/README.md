# RelayVault frontend

The frontend is the browser application for preparing, sharing, and opening time-limited emergency handoffs. It uses React, strict TypeScript, Vite, and Tailwind CSS 4 from the root npm workspace.

## Local development

Install dependencies from the repository root:

    npm install

In one terminal, start the backend. In another, start the frontend:

    npm run dev --workspace backend
    npm run dev --workspace frontend

The Vite app uses port 3000 to match the example backend client origin. Configure the API origin with VITE_API_BASE_URL in frontend/.env. The example value is http://localhost:8000/api/v1.

The backend needs its own backend/.env and running MongoDB, Redis, email, and optional Google OAuth services for live flows. Keep all backend credentials in backend/.env; only browser-safe values belong in frontend/.env.

## Build and tests

    npm run build:frontend
    npm run test --workspace frontend
    npm test
    npm run docs:validate

npm test runs the frontend unit and interaction tests, validates the API documentation, and runs the repository's backend test suite.

## Tailwind and visual system

Tailwind CSS 4 is loaded through the official @tailwindcss/vite plugin in vite.config.ts. src/styles/tokens.css defines the six RelayVault color anchors as CSS variables and exposes color, font, radius, and elevation tokens through Tailwind's @theme. Components use Tailwind utilities; the global stylesheets contain the Tailwind import, token definitions, a small base reset, focus treatment, and reduced-motion rules.

## Environment variable rules

VITE_API_BASE_URL is the only frontend environment variable. Vite embeds VITE_* values in the browser bundle, so this variable must contain only the API base URL. Never put MongoDB, Redis, Brevo, Google client secrets, or JWT keys in frontend files or VITE_* variables.

## Structure

- src/app/ owns route selection, providers, session restoration, and the error boundary.
- src/components/ contains shared layout, form, feedback, and handoff components.
- src/features/auth/ implements registration, login, verification, password recovery, MFA login, and Google sign-in.
- src/features/handoffs/ implements draft editing and recipient delivery status.
- src/lib/api/ centralizes credentials, bearer headers, JSON parsing, request IDs, refresh, and safe GET retry behavior.
- src/lib/errors/, src/lib/session/, and src/lib/validation/ normalize API errors, keep the access token in memory, and share form validation.
- src/pages/ contains dashboard, account, handoff detail, editor, and one-time redemption screens.
- src/styles/ holds the small Tailwind token and accessibility layers.

## API integration notes

The client uses the /api/v1 contract. Session cookies are sent with credentials: include; refresh and OAuth cookies remain HttpOnly and are never read by JavaScript. The short-lived access token stays in module memory and is cleared when refresh fails. A shared refresh promise prevents duplicate refresh requests. Only GET and HEAD requests are replayed after a successful refresh; mutations require the user to retry.

Handoff instructions are write-only in the owner API. The dashboard and detail screen never fetch or display them. Draft edits can update recipients, title, or expiry without reloading instructions; replacement instructions are optional. Sharing, resending, revoking, and redemption use the API's documented routes and response states.

The redemption route posts the token in the path as required by the API, requests no-store, does not log the token or instructions, and clears displayed instructions when the page is left or unmounted. The API reports invalid, expired, revoked, and already-used tokens through the same HANDOFF_UNAVAILABLE code, so the recipient screen can only show the combined unavailable state. The recovery-code regeneration controller currently requires an MFA challenge even though the OpenAPI request schema does not; there is no settings challenge endpoint, so the account screen explains that regeneration is unavailable there.

## Security notes

- The refresh token is an HttpOnly cookie and is never exposed to browser storage or JavaScript.
- Access tokens, MFA values, recovery codes, OAuth state, handoff tokens, and instructions are never logged or written to browser-readable persistent storage.
- Sensitive API requests use no-store; redemption clears instruction state on navigation and page exit.
- Redemption links are one-time use. The app explains this before opening, and never puts instructions in a URL, title, analytics event, or error message.
- API errors use safe user-facing text. When the backend supplies a request ID, the app preserves it as a support reference.

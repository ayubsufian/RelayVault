# Frontend API coverage

This matrix is checked against the operations in `backend/src/docs/openapi.js`, the Express route registrations, and the current controller behavior. The frontend calls the API under `/api/v1` through the shared client except for OAuth redirect starts, which open the documented browser redirect in a popup.

| Operation ID | Method and path | Frontend flow and implementation |
| --- | --- | --- |
| `register` | `POST /auth/register` | **Implemented** in the registration form. Sends `username`, `email`, and `password`; the response does not create a signed-in session, so the user verifies email before signing in. |
| `login` | `POST /auth/login` | **Implemented** in the sign-in form. Stores a returned access token in memory and handles the `mfaRequired` plus `challenge` response without treating it as a completed login. |
| `refresh` | `POST /auth/refresh` | **Implemented** by session restoration and the shared API client. Sends the HttpOnly cookie with credentials, receives a rotated cookie, and keeps the returned access token in memory. |
| `logout` | `POST /auth/logout` | **Implemented** by the shared sign-out action. Uses the refresh cookie only, then clears local in-memory session state even if the server session has already ended. |
| `logoutAll` | `POST /auth/logout-all` | **Implemented** in Account → Sessions. The confirm dialog calls this bearer-authenticated operation, then clears the current in-memory session. |
| `getCurrentUser` | `GET /auth/me` | **Implemented** during session restoration and after Google sign-in. Supplies the current public user; it does not expose MFA or Google-link status. |
| `forgotPassword` | `POST /auth/forgot-password` | **Implemented** in the password recovery form. The UI keeps the response generic so it does not reveal whether an account exists. |
| `resetPassword` | `POST /auth/reset-password` | **Implemented** at `/reset-password` using the token query parameter and `newPassword`. On success, the frontend clears its current session because the backend revokes active sessions. |
| `changePassword` | `PATCH /auth/change-password` | **Implemented** in Account. Sends current and new passwords; after success, the UI signs out because the backend revokes all active sessions. |
| `verifyEmail` | `GET /auth/verify-email?token=…` | **Implemented** at `/verify-email`; the token is sent in the documented query parameter and the result is shown with a safe message. |
| `resendVerification` | `POST /auth/resend-verification` | **Implemented** from the sign-in and registration flows. Uses the API's generic response to avoid disclosing account state. |
| `googleLogin` | `GET /auth/google` | **Implemented** as a popup redirect from sign-in. After Google returns JSON, the user closes the popup and selects Complete Google sign-in in the original tab. |
| `googleCallback` | `GET /auth/google/callback` | **Implemented through the popup cookie flow.** The backend returns JSON credentials and sets the HttpOnly refresh cookie. The opener does not parse the popup JSON or rely on `popup.closed` (the backend's `Cross-Origin-Opener-Policy: same-origin` can sever that reference); the user completes sign-in explicitly, then the app calls `refresh` and `getCurrentUser`, keeping the resulting access token in memory. |
| `googleLinkStart` | `GET /auth/google/link` | **Not exposed.** The API can redirect to Google, but the callback returns JSON and `/auth/me` does not report whether Google is linked. The current UI has no reliable way to confirm completion to the user. |
| `googleLinkCallback` | `GET /auth/google/link/callback` | **Not exposed.** There is no account-link start flow in the UI, and the JSON callback does not communicate completion to the opener. The reason is also recorded here because the callback cannot be represented as a complete, verifiable account setting with the current response shape. |
| `startMfaSetupWithPassword` | `POST /auth/mfa/setup/password` | **Implemented** in Account → Authenticator access. Sends the current password and requests the QR code with no-store handling. |
| `startMfaSetupWithGoogle` | `POST /auth/mfa/setup/google` | **Not exposed.** The operation requires both bearer authentication and the short-lived Google reauthentication cookie. The UI explains that Google-based MFA setup is unavailable because its reauthentication redirect cannot attach the access token held in app memory. |
| `confirmMfaSetup` | `POST /auth/mfa/confirm` | **Implemented** in Account. Confirms the TOTP code, displays returned recovery codes in memory, and allows the user to hide them. |
| `verifyMfa` | `POST /auth/mfa/verify` | **Implemented** in the login challenge flow for either one TOTP code or one recovery code. The frontend does not automatically retry this mutation. |
| `startMfaReplacement` | `POST /auth/mfa/replace/start` | **Implemented** in Account. A current authenticator code requests the replacement QR code; the response uses no-store handling. |
| `confirmMfaReplacement` | `POST /auth/mfa/replace/confirm` | **Implemented** in Account with a code from the replacement authenticator. |
| `disableMfa` | `POST /auth/mfa/disable` | **Implemented** in Account behind a confirmation dialog. It sends the required code and signs out after success because the backend clears the refresh cookie and revokes sessions. |
| `regenerateRecoveryCodes` | `POST /auth/mfa/recovery-codes/regenerate` | **Not exposed.** OpenAPI documents a one-of `code` or `recoveryCode` body. The controller currently validates with `schemas.mfaVerify`, which also requires a `challenge` string. The authenticated settings flow has no operation that issues such a challenge. Account → Recovery codes explains this limitation; the frontend does not invent a request body to work around the mismatch. |
| `startGoogleMfaReauth` | `GET /auth/google/mfa-reauth` | **Not exposed.** This browser redirect requires a bearer access token, but top-level popup navigation cannot attach the in-memory token. The account screen explains why Google-based MFA setup is unavailable. |
| `completeGoogleMfaReauth` | `GET /auth/google/mfa-reauth/callback` | **Not exposed.** There is no supported start flow in the UI. The callback returns JSON and sets an HttpOnly cookie, but does not message the opener; it is not used as a standalone operation. |
| `listHandoffs` | `GET /handoffs` | **Implemented** by the dashboard and shared handoff list. Uses only owner response fields and the shared lifecycle status component. |
| `createHandoff` | `POST /handoffs` | **Implemented** by the draft editor. Sends title, instructions, recipient emails, and an ISO expiry within the backend's 30-day limit. |
| `getHandoff` | `GET /handoffs/{id}` | **Implemented** by detail and edit-loading flows. Owner responses do not contain instructions, and the UI explicitly says saved instructions remain sealed. |
| `updateHandoff` | `PATCH /handoffs/{id}` | **Implemented** for drafts. The editor sends only changed fields; instructions are omitted unless the owner enters replacement text. Conflicts are surfaced with the API request ID. |
| `shareHandoff` | `POST /handoffs/{id}/share` | **Implemented** from a confirmable draft action. The detail view refreshes handoff and per-recipient delivery status after success. |
| `resendHandoff` | `POST /handoffs/{id}/resend` | **Implemented** from a confirmable active-handoff action. It explains that a new link is generated and the previous link stops working. |
| `revokeHandoff` | `POST /handoffs/{id}/revoke` | **Implemented** from a confirmable destructive action. The returned revoked state and timestamp are shown in the detail/list views. |
| `getHandoffDelivery` | `GET /handoffs/{id}/delivery` | **Implemented** in handoff details. Shows `not-shared` or per-recipient pending, processing, sent, and failed statuses without displaying provider errors or message IDs. |
| `redeemHandoff` | `POST /handoffs/redeem/{token}` | **Implemented** at `/redeem/{token}` with the documented token path, no-store handling, and no bearer token. Instructions appear only after the explicit Open handoff action and are cleared on page exit or unmount. `HANDOFF_UNAVAILABLE` is shown as one combined state because the API does not distinguish expired, revoked, invalid, or already-used links. |

## Contract notes

- Owner handoff responses never include saved instructions. Only the one-time redemption response contains them.
- The API reports unavailable redemption links with `HANDOFF_UNAVAILABLE`; the UI does not claim which underlying state caused the response.
- Access tokens are held in module memory. Refresh and MFA reauthentication tokens remain in HttpOnly cookies and are never read by frontend JavaScript.
- The shared API client uses `credentials: "include"`, adds bearer tokens only when a call explicitly requires bearer authentication, normalizes errors, preserves safe request IDs, and retries only GET/HEAD after one refresh attempt.
- Mutations are not automatically replayed after a 401. Users can review the current state and retry deliberately.
- Google sign-in works through a popup because its start route is public and the callback sets a refresh cookie. The user completes the flow manually from the opener because the callback is JSON and the backend's cross-origin opener policy can sever popup state. Google account linking and Google-based MFA setup remain unavailable: their starts require bearer authentication on a browser redirect, and their callbacks do not provide a frontend completion message or linked-state field.
- Backend operational and integration behavior still depends on MongoDB, Redis, Brevo, and Google OAuth configuration. The browser app itself does not emulate those services.

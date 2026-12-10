# Frontend API coverage

This matrix is checked against the operations in `backend/src/docs/openapi.js`, the Express route registrations, and the current controller behavior. The frontend calls the API under `/api/v1` through the shared client; OAuth authorization itself continues in the current tab.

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
| `googleLogin` | `GET /auth/google` | **Implemented** as a same-tab redirect from sign-in. |
| `googleCallback` | `GET /auth/google/callback` | **Implemented** with a short-lived, one-time login code bound to an HttpOnly browser cookie. The frontend exchanges it without putting session credentials in the URL; when MFA is enabled, the exchange returns a challenge and creates no session until that challenge succeeds. |
| `googleLinkStart` | `POST /auth/google/link` | **Implemented** in Account → Connected accounts. The bearer-authenticated request returns a short-lived authorization URL, which the current tab follows. |
| `googleLinkCallback` | `GET /auth/google/link/callback` | **Implemented** through a same-tab redirect flow. The callback claims the one-time OAuth transaction, links the verified Google subject to the current account, then returns to the account page with a safe status that is removed from the address bar after display. |
| `startMfaSetupWithPassword` | `POST /auth/mfa/setup/password` | **Implemented** in Account → Authenticator access. Sends the current password and requests the QR code with no-store handling. |
| `startMfaSetupWithGoogle` | `POST /auth/mfa/setup/google` | **Implemented** in Account → Authenticator access. The account first completes a recent Google reauthentication, then exchanges its one-time HttpOnly grant for the pending authenticator QR code. |
| `confirmMfaSetup` | `POST /auth/mfa/confirm` | **Implemented** in Account. Confirms the TOTP code, displays returned recovery codes in memory, and allows the user to hide them. |
| `verifyMfa` | `POST /auth/mfa/verify` | **Implemented** in the login challenge flow for either one TOTP code or one recovery code. The frontend does not automatically retry this mutation. |
| `startMfaReplacement` | `POST /auth/mfa/replace/start` | **Implemented** in Account. A current authenticator code requests the replacement QR code; the response uses no-store handling. |
| `confirmMfaReplacement` | `POST /auth/mfa/replace/confirm` | **Implemented** in Account with a code from the replacement authenticator. |
| `disableMfa` | `POST /auth/mfa/disable` | **Implemented** in Account behind a confirmation dialog. It sends the required code and signs out after success because the backend clears the refresh cookie and revokes sessions. |
| `regenerateRecoveryCodes` | `POST /auth/mfa/recovery-codes/regenerate` | **Not exposed.** OpenAPI documents a one-of `code` or `recoveryCode` body. The controller currently validates with `schemas.mfaVerify`, which also requires a `challenge` string. The authenticated settings flow has no operation that issues such a challenge. Account → Recovery codes explains this limitation; the frontend does not invent a request body to work around the mismatch. |
| `startGoogleMfaReauth` | `POST /auth/google/mfa-reauth` | **Implemented** in Account → Authenticator access. A bearer-authenticated request returns a short-lived Google authorization URL; the OAuth callback redirects back to the account page to finish setup. |
| `completeGoogleMfaReauth` | `GET /auth/google/mfa-reauth/callback` | **Implemented** as the callback for authenticator enrollment. It verifies the same linked Google identity, sets a short-lived HttpOnly grant, and redirects back to account setup. |
| `listHandoffs` | `GET /handoffs` | **Implemented** by the dashboard and shared handoff list. Uses only owner response fields and the shared lifecycle status component. |
| `createHandoff` | `POST /handoffs` | **Implemented** by the draft editor. Sends title, instructions, recipient emails, and an ISO expiry within the backend's 30-day limit. |
| `getHandoff` | `GET /handoffs/{id}` | **Implemented** by detail and edit-loading flows. Owner responses do not contain instructions, and the UI explicitly says saved instructions remain sealed. |
| `updateHandoff` | `PATCH /handoffs/{id}` | **Implemented** for drafts. The editor sends only changed fields; instructions are omitted unless the owner enters replacement text. Conflicts are surfaced with the API request ID. |
| `shareHandoff` | `POST /handoffs/{id}/share` | **Implemented** from a confirmable draft action. The detail view refreshes handoff and per-recipient delivery status after success. |
| `resendHandoff` | `POST /handoffs/{id}/resend` | **Implemented** from a confirmable active-handoff action. It explains that a new link is generated and the previous link stops working. |
| `revokeHandoff` | `POST /handoffs/{id}/revoke` | **Implemented** from a confirmable destructive action. The returned revoked state and timestamp are shown in the detail/list views. |
| `getHandoffDelivery` | `GET /handoffs/{id}/delivery` | **Implemented** in handoff details. Shows `not-shared` or per-recipient pending, processing, sent, and failed statuses without displaying provider errors or message IDs. |
| `redeemHandoff` | `POST /handoffs/redeem/{token}` | **Implemented** at `/redeem/{token}` with the documented token path, no-store handling, and no bearer token. Instructions appear only after the explicit Open handoff action and are cleared on page exit or unmount. `HANDOFF_UNAVAILABLE` is shown as one combined state because the API does not distinguish expired, revoked, invalid, or already-used links. |
| `getSafetyCheckIn` | `GET /safety-check-ins` | **Implemented** by the Scheduled check-ins page. Returns the owner’s schedule and decrypts its instructions only for that authenticated owner. |
| `updateSafetyCheckIn` | `PUT /safety-check-ins` | **Implemented** by the routine form. Stores instructions encrypted at rest, supports daily or weekly timing with an IANA time zone, and resets the current timer when the owner saves changes. |
| `addSafetyContact` | `POST /safety-check-ins/contacts` | **Implemented** from Trusted contacts. Adds a pending contact and queues an email confirmation link; the schedule stays in setup until a contact confirms. |
| `resendSafetyContactConfirmation` | `POST /safety-check-ins/contacts/{contactId}/resend` | **Implemented** for pending contacts. Replaces the previous confirmation token and queues a fresh 24-hour link. |
| `confirmSafetyContact` | `POST /safety-check-ins/contacts/confirm` | **Implemented** from the public confirmation page. A valid email token confirms the contact and activates a setup schedule. |
| `removeSafetyContact` | `DELETE /safety-check-ins/contacts/{contactId}` | **Implemented** behind a confirmation dialog. Removing the final confirmed contact stops the schedule until another contact confirms. |
| `markSafetyCheckInOk` | `POST /safety-check-ins/check-in` | **Implemented** with the “I’m OK” control. Resets the cadence and revokes any active contact links. |
| `snoozeSafetyCheckIn` | `POST /safety-check-ins/snooze` | **Implemented** with 12, 24, or 48-hour choices. Moves the next check-in without marking it as completed. |
| `pauseSafetyCheckIn` | `POST /safety-check-ins/pause` | **Implemented** with an optional return date. Pausing cancels reminders and revokes current contact links; the schedule can pause indefinitely. |
| `resumeSafetyCheckIn` | `POST /safety-check-ins/resume` | **Implemented** from the paused state. The backend also resumes a dated pause automatically. |
| `redeemSafetyRelease` | `POST /safety-check-ins/redeem/{token}` | **Implemented** on the public contact page. Opens instructions only after an explicit action. Each release creates fresh contact-specific links that expire after 72 hours and are revoked when the owner checks in or pauses. |

## Contract notes

- Owner handoff responses never include saved handoff instructions. The authenticated check-in owner can view their separately encrypted check-in instructions; contacts can open them only through a current release link.
- A scheduled check-in activates only after an email contact confirms. A missed check-in starts reminders and the configured grace window; the alert describes a missed check-in as a reason to check on someone, not proof of an emergency, and states that RelayVault is not an emergency-response service.
- The API reports unavailable redemption links with `HANDOFF_UNAVAILABLE`; the UI does not claim which underlying state caused the response.
- Access tokens are held in module memory. Refresh and MFA reauthentication tokens remain in HttpOnly cookies and are never read by frontend JavaScript.
- The shared API client uses `credentials: "include"`, adds bearer tokens only when a call explicitly requires bearer authentication, normalizes errors, preserves safe request IDs, and retries only GET/HEAD after one refresh attempt.
- Mutations are not automatically replayed after a 401. Users can review the current state and retry deliberately.
- Google sign-in creates a short-lived application session only when MFA is disabled. When MFA is enabled, the user must complete the same authenticator or one-time recovery-code challenge used by password sign-in. Google account linking and Google-verified authenticator setup are available from Account settings.
- Backend operational and integration behavior still depends on MongoDB, Redis, Brevo, and Google OAuth configuration. The browser app itself does not emulate those services.

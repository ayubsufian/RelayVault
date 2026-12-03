import { useEffect, useState, type FormEvent } from 'react';
import { AppShell } from '../components/layout/AppShell';
import { PageHeading } from '../components/layout/PageHeading';
import { Button } from '../components/form/Button';
import { Field } from '../components/form/Field';
import { Notice } from '../components/feedback/Notice';
import { ConfirmDialog } from '../components/feedback/ConfirmDialog';
import { apiRequest } from '../lib/api/client';
import { ApiError } from '../lib/errors/api-error';
import { navigate } from '../lib/navigation';
import { launchOAuthPopup } from '../lib/oauth';
import { passwordProblem, validateMfaCode, validateRecoveryCode } from '../lib/validation/forms';
import { useSession } from '../app/providers/SessionProvider';

type QrState = { purpose: 'setup' | 'replace'; qrCode: string; expiresInSeconds?: number };

const errorText = (error: unknown) =>
  error instanceof Error ? error.message : 'Try again shortly.';

const recentAuthHint =
  'The code may be invalid or expired, or this action may need a recent sign-in. Check the code; if the message continues, sign out and sign in again.';

export const AccountPage = () => {
  const session = useSession();
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [passwordError, setPasswordError] = useState<unknown>(null);
  const [passwordNotice, setPasswordNotice] = useState('');
  const [passwordBusy, setPasswordBusy] = useState(false);
  const [passwordFieldError, setPasswordFieldError] = useState('');

  const [setupPassword, setSetupPassword] = useState('');
  const [setupCode, setSetupCode] = useState('');
  const [replaceStartCode, setReplaceStartCode] = useState('');
  const [replaceConfirmCode, setReplaceConfirmCode] = useState('');
  const [disableCode, setDisableCode] = useState('');
  const [qr, setQr] = useState<QrState | null>(null);
  const [recoveryCodes, setRecoveryCodes] = useState<string[] | null>(null);
  const [mfaError, setMfaError] = useState<unknown>(null);
  const [mfaNotice, setMfaNotice] = useState('');
  const [mfaBusy, setMfaBusy] = useState(false);
  const [codeError, setCodeError] = useState('');
  const [disableDialog, setDisableDialog] = useState(false);
  const [popupCleanup, setPopupCleanup] = useState<(() => void) | null>(null);

  useEffect(() => () => popupCleanup?.(), [popupCleanup]);

  const savePassword = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setPasswordError(null);
    setPasswordNotice('');
    const problem = passwordProblem(newPassword);
    setPasswordFieldError(problem || (newPassword !== confirmPassword ? 'The new passwords do not match.' : ''));
    if (!currentPassword || problem || newPassword !== confirmPassword) return;
    setPasswordBusy(true);
    try {
      await apiRequest('/auth/change-password', {
        method: 'PATCH',
        body: { currentPassword, newPassword },
      });
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setPasswordFieldError('');
      setPasswordNotice('Password changed.');
    } catch (error) {
      setPasswordError(error);
    } finally {
      setPasswordBusy(false);
    }
  };

  const beginSetup = async () => {
    setMfaBusy(true);
    setMfaError(null);
    setMfaNotice('');
    try {
      const response = await apiRequest<{ qrCode: string }>('/auth/mfa/setup/password', {
        method: 'POST',
        body: { currentPassword: setupPassword },
        noStore: true,
      });
      setSetupPassword('');
      setQr({ purpose: 'setup', qrCode: response.qrCode });
    } catch (error) {
      setMfaError(error);
    } finally {
      setMfaBusy(false);
    }
  };

  const beginGoogleSetup = () => {
    setMfaError(null);
    setMfaNotice('Complete Google reauthentication in the new window, then close it to continue.');
    const cleanup = launchOAuthPopup('/auth/google/mfa-reauth', () => {
      setPopupCleanup(null);
      setMfaBusy(true);
      setMfaError(null);
      void apiRequest<{ qrCode: string }>('/auth/mfa/setup/google', {
        method: 'POST',
        noStore: true,
      })
        .then((response) => {
          setQr({ purpose: 'setup', qrCode: response.qrCode });
          setMfaNotice('');
        })
        .catch((error: unknown) => setMfaError(error))
        .finally(() => setMfaBusy(false));
    });
    if (!cleanup) {
      setMfaError(new Error('The Google sign-in window was blocked. Allow pop-ups and try again.'));
    } else {
      setPopupCleanup(() => cleanup);
    }
  };

  const confirmSetup = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setMfaError(null);
    const problem = validateMfaCode(setupCode);
    setCodeError(problem);
    if (problem) return;
    setMfaBusy(true);
    try {
      const response = await apiRequest<{ recoveryCodes: string[] }>('/auth/mfa/confirm', {
        method: 'POST',
        body: { code: setupCode },
        noStore: true,
      });
      setSetupCode('');
      setQr(null);
      setRecoveryCodes(response.recoveryCodes);
      setMfaNotice('');
    } catch (error) {
      setMfaError(error);
    } finally {
      setMfaBusy(false);
    }
  };

  const beginReplacement = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setMfaError(null);
    const problem = validateMfaCode(replaceStartCode);
    setCodeError(problem);
    if (problem) return;
    setMfaBusy(true);
    try {
      const response = await apiRequest<{ qrCode: string; expiresInSeconds?: number }>(
        '/auth/mfa/replace/start',
        { method: 'POST', body: { code: replaceStartCode }, noStore: true },
      );
      setReplaceStartCode('');
      setQr({ purpose: 'replace', qrCode: response.qrCode, expiresInSeconds: response.expiresInSeconds });
      setCodeError('');
    } catch (error) {
      setMfaError(error);
    } finally {
      setMfaBusy(false);
    }
  };

  const confirmReplacement = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setMfaError(null);
    const problem = validateMfaCode(replaceConfirmCode);
    setCodeError(problem);
    if (problem) return;
    setMfaBusy(true);
    try {
      await apiRequest('/auth/mfa/replace/confirm', {
        method: 'POST',
        body: { code: replaceConfirmCode },
        noStore: true,
      });
      setReplaceConfirmCode('');
      setQr(null);
      setMfaNotice('Authenticator replaced. Use the new authenticator for your next sign-in.');
    } catch (error) {
      setMfaError(error);
    } finally {
      setMfaBusy(false);
    }
  };

  const disableMfa = async () => {
    setMfaError(null);
    const problem = validateMfaCode(disableCode);
    setCodeError(problem);
    if (problem) return;
    setMfaBusy(true);
    try {
      await apiRequest('/auth/mfa/disable', {
        method: 'POST',
        body: { code: disableCode },
        noStore: true,
      });
      setDisableCode('');
      setDisableDialog(false);
      await session.signOut();
      navigate('/login?notice=mfa-disabled', true);
    } catch (error) {
      setMfaError(error);
      setDisableDialog(false);
    } finally {
      setMfaBusy(false);
    }
  };

  const startRegenerationExplanation = () => {
    setMfaNotice(
      'The current API requires a sign-in challenge for regeneration, but it does not issue a settings challenge. Keep existing recovery codes somewhere private; regeneration is unavailable here.',
    );
  };

  const mfaErrorMessage =
    mfaError instanceof ApiError && mfaError.status === 401
      ? recentAuthHint
      : errorText(mfaError);

  return (
    <AppShell section="account">
      <PageHeading title="Account and access" description="Manage your sign-in details and authenticator access." />

      <section className="max-w-3xl border-b border-line pb-8" aria-labelledby="account-identity">
        <h2 id="account-identity" className="text-base font-semibold text-ink">Account</h2>
        <dl className="mt-4 divide-y divide-line border-y border-line">
          <div className="grid gap-1 py-3.5 sm:grid-cols-[150px_minmax(0,1fr)] sm:gap-5">
            <dt className="text-sm text-muted">Name</dt>
            <dd className="break-words text-sm text-ink">{session.user?.username}</dd>
          </div>
          <div className="grid gap-1 py-3.5 sm:grid-cols-[150px_minmax(0,1fr)] sm:gap-5">
            <dt className="text-sm text-muted">Email</dt>
            <dd className="break-all text-sm text-ink">{session.user?.email}</dd>
          </div>
        </dl>
      </section>

      <section className="mt-8 max-w-3xl border-b border-line pb-8" aria-labelledby="password-heading">
        <h2 id="password-heading" className="text-base font-semibold text-ink">Change password</h2>
        <p className="mt-1.5 text-sm leading-6 text-muted">Changing your password does not show or change any handoff instructions.</p>
        {passwordNotice && <div className="mt-4"><Notice tone="success">{passwordNotice}</Notice></div>}
        {passwordError !== null && (
          <div className="mt-4">
            <Notice tone="error" title="Password could not be changed" requestId={passwordError instanceof ApiError ? passwordError.requestId : undefined}>
              {passwordError instanceof ApiError && passwordError.status === 401
                ? 'Check your current password. If your session is no longer current, sign in again.'
                : errorText(passwordError)}
            </Notice>
          </div>
        )}
        <form onSubmit={savePassword} className="mt-5 grid max-w-xl gap-4">
          <Field label="Current password" type="password" autoComplete="current-password" value={currentPassword} onChange={(event) => setCurrentPassword(event.target.value)} minLength={6} maxLength={72} required />
          <Field label="New password" type="password" autoComplete="new-password" value={newPassword} onChange={(event) => setNewPassword(event.target.value)} minLength={6} maxLength={72} required hint="At least 6 characters; up to 72 UTF-8 bytes." error={passwordFieldError} />
          <Field label="Confirm new password" type="password" autoComplete="new-password" value={confirmPassword} onChange={(event) => setConfirmPassword(event.target.value)} minLength={6} maxLength={72} required />
          <Button type="submit" className="sm:w-fit" disabled={passwordBusy}>{passwordBusy ? 'Saving…' : 'Save changes'}</Button>
        </form>
      </section>

      <section className="mt-8 max-w-3xl" aria-labelledby="mfa-heading">
        <h2 id="mfa-heading" className="text-base font-semibold text-ink">Authenticator access</h2>
        <p className="mt-1.5 text-sm leading-6 text-muted">
          An authenticator adds a sign-in code. RelayVault does not return MFA status in the account response, so these actions are available when your account is ready for them.
        </p>
        {mfaNotice && <div className="mt-4"><Notice tone="info">{mfaNotice}</Notice></div>}
        {mfaError !== null && (
          <div className="mt-4">
            <Notice tone="error" title="Authenticator action could not be completed" requestId={mfaError instanceof ApiError ? mfaError.requestId : undefined}>
              {mfaErrorMessage}
              {mfaError instanceof ApiError && mfaError.status === 429 && ' Wait before trying another code.'}
            </Notice>
          </div>
        )}

        <div className="mt-5 divide-y divide-line border-y border-line">
          <details className="group py-4">
            <summary className="cursor-pointer list-none font-semibold text-ink focus-visible:outline-2 focus-visible:outline-relay [&::-webkit-details-marker]:hidden">
              Set up an authenticator
              <span className="float-right text-muted group-open:rotate-45" aria-hidden="true">+</span>
            </summary>
            {!qr && (
              <div className="mt-4 grid gap-4 sm:grid-cols-2">
                <form
                  className="grid content-start gap-3 border-l-2 border-relay pl-4"
                  onSubmit={(event) => { event.preventDefault(); void beginSetup(); }}
                >
                  <p className="text-sm leading-6 text-muted">Confirm with your current password to set up an authenticator.</p>
                  <Field label="Current password" type="password" autoComplete="current-password" value={setupPassword} onChange={(event) => setSetupPassword(event.target.value)} minLength={6} maxLength={72} required />
                  <Button type="submit" tone="secondary" disabled={mfaBusy}>{mfaBusy ? 'Starting…' : 'Continue with password'}</Button>
                </form>
                <div className="grid content-start gap-3 border-l-2 border-seal pl-4">
                  <p className="text-sm leading-6 text-muted">For accounts that sign in with Google, confirm again with Google.</p>
                  <Button tone="secondary" onClick={beginGoogleSetup} disabled={mfaBusy}>Continue with Google</Button>
                  <p className="text-xs leading-5 text-muted">A new window opens. Close it after Google returns to continue setup.</p>
                </div>
              </div>
            )}
            {qr?.purpose === 'setup' && (
              <div className="mt-5 grid gap-5 sm:grid-cols-[180px_minmax(0,1fr)]">
                <img src={qr.qrCode} alt="Authenticator setup QR code" className="h-44 w-44 border border-line bg-white p-2" />
                <div>
                  <p className="text-sm leading-6 text-muted">Scan this code with your authenticator app, then enter the 6-digit code it shows.</p>
                  <form onSubmit={confirmSetup} className="mt-4 grid gap-3">
                    <Field label="6-digit code" inputMode="numeric" autoComplete="one-time-code" maxLength={6} value={setupCode} onChange={(event) => setSetupCode(event.target.value.replace(/\D/g, '').slice(0, 6))} error={codeError} />
                    <Button type="submit" size="small" disabled={mfaBusy}>{mfaBusy ? 'Checking…' : 'Confirm setup'}</Button>
                  </form>
                </div>
              </div>
            )}
          </details>

          <details className="group py-4">
            <summary className="cursor-pointer list-none font-semibold text-ink focus-visible:outline-2 focus-visible:outline-relay [&::-webkit-details-marker]:hidden">
              Replace an authenticator
              <span className="float-right text-muted group-open:rotate-45" aria-hidden="true">+</span>
            </summary>
            <p className="mt-3 max-w-2xl text-sm leading-6 text-muted">
              Use a current authenticator code to start replacement. Scan the new code and confirm it before the setup window expires.
            </p>
            {!qr && (
              <form onSubmit={beginReplacement} className="mt-4 grid max-w-md gap-3">
                <Field label="Current 6-digit code" inputMode="numeric" autoComplete="one-time-code" maxLength={6} value={replaceStartCode} onChange={(event) => setReplaceStartCode(event.target.value.replace(/\D/g, '').slice(0, 6))} error={codeError} />
                <Button type="submit" tone="secondary" size="small" className="sm:w-fit" disabled={mfaBusy}>Start replacement</Button>
              </form>
            )}
            {qr?.purpose === 'replace' && (
              <div className="mt-5 grid gap-5 sm:grid-cols-[180px_minmax(0,1fr)]">
                <img src={qr.qrCode} alt="Replacement authenticator QR code" className="h-44 w-44 border border-line bg-white p-2" />
                <div>
                  {qr.expiresInSeconds && <p className="mb-2 text-sm text-seal">This setup expires in about {Math.ceil(qr.expiresInSeconds / 60)} minutes.</p>}
                  <form onSubmit={confirmReplacement} className="grid gap-3">
                    <Field label="Code from the new authenticator" inputMode="numeric" autoComplete="one-time-code" maxLength={6} value={replaceConfirmCode} onChange={(event) => setReplaceConfirmCode(event.target.value.replace(/\D/g, '').slice(0, 6))} error={codeError} />
                    <Button type="submit" size="small" disabled={mfaBusy}>{mfaBusy ? 'Checking…' : 'Confirm replacement'}</Button>
                  </form>
                </div>
              </div>
            )}
          </details>

          <details className="group py-4">
            <summary className="cursor-pointer list-none font-semibold text-ink focus-visible:outline-2 focus-visible:outline-relay [&::-webkit-details-marker]:hidden">
              Turn off MFA
              <span className="float-right text-muted group-open:rotate-45" aria-hidden="true">+</span>
            </summary>
            <p className="mt-3 max-w-2xl text-sm leading-6 text-muted">
              Turning off MFA removes the authenticator requirement and clears your current session. Sign in again after the change.
            </p>
            <form onSubmit={(event) => { event.preventDefault(); setDisableDialog(true); }} className="mt-4 grid max-w-md gap-3">
              <Field label="Current 6-digit code" inputMode="numeric" autoComplete="one-time-code" maxLength={6} value={disableCode} onChange={(event) => setDisableCode(event.target.value.replace(/\D/g, '').slice(0, 6))} error={codeError} />
              <Button type="submit" tone="danger" size="small" className="sm:w-fit">Turn off MFA</Button>
            </form>
          </details>

          <details className="group py-4">
            <summary className="cursor-pointer list-none font-semibold text-ink focus-visible:outline-2 focus-visible:outline-relay [&::-webkit-details-marker]:hidden">
              Recovery codes
              <span className="float-right text-muted group-open:rotate-45" aria-hidden="true">+</span>
            </summary>
            {recoveryCodes ? (
              <div className="mt-4">
                <Notice tone="warning" title="Save these codes somewhere private">
                  They are shown only after setup and will not be stored by this page.
                </Notice>
                <ul className="mt-4 grid grid-cols-2 gap-2 font-mono text-sm sm:grid-cols-3">
                  {recoveryCodes.map((code) => <li key={code} className="break-all border border-line bg-white px-3 py-2">{code}</li>)}
                </ul>
                <Button tone="secondary" size="small" className="mt-4" onClick={() => setRecoveryCodes(null)}>Hide recovery codes</Button>
              </div>
            ) : (
              <div className="mt-4 grid gap-4">
                <p className="max-w-2xl text-sm leading-6 text-muted">
                  Keep each recovery code in a private place. If you still have your current codes, keep them until you can regenerate a replacement set.
                </p>
                <Button tone="secondary" size="small" className="sm:w-fit" onClick={startRegenerationExplanation}>How regeneration works</Button>
              </div>
            )}
          </details>
        </div>
      </section>

      <ConfirmDialog
        open={disableDialog}
        title="Turn off MFA?"
        confirmLabel="Turn off MFA"
        danger
        busy={mfaBusy}
        onCancel={() => setDisableDialog(false)}
        onConfirm={() => void disableMfa()}
      >
        <p>RelayVault will remove the authenticator requirement and sign you out. You will need to sign in again to continue.</p>
      </ConfirmDialog>
    </AppShell>
  );
};

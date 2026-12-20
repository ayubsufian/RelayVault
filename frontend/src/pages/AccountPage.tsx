import { useCallback, useEffect, useState, type ChangeEvent, type FormEvent } from 'react';
import { AppShell } from '../components/layout/AppShell';
import { PageHeading } from '../components/layout/PageHeading';
import { Button } from '../components/form/Button';
import { Field } from '../components/form/Field';
import { Notice } from '../components/feedback/Notice';
import { ConfirmDialog } from '../components/feedback/ConfirmDialog';
import { apiRequest } from '../lib/api/client';
import { ApiError, messageForError } from '../lib/errors/api-error';
import { navigate } from '../lib/navigation';
import { clearEmailChangeDraft, prepareEmailChangeReauth, readEmailChangeDraft } from '../lib/email-change-reauth';
import { isValidEmail, passwordProblem, validateMfaCode, validateRecoveryCode } from '../lib/validation/forms';
import { useSession } from '../app/providers/SessionProvider';
import { ProfilePicture } from '../components/layout/ProfilePicture';

type QrState = { purpose: 'setup' | 'replace'; qrCode: string; expiresInSeconds?: number };

export const AccountPage = () => {
  const session = useSession();
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [passwordError, setPasswordError] = useState<unknown>(null);
  const [passwordBusy, setPasswordBusy] = useState(false);
  const [passwordFieldError, setPasswordFieldError] = useState('');
  const [sessionError, setSessionError] = useState<unknown>(null);
  const [sessionBusy, setSessionBusy] = useState(false);
  const [logoutAllDialog, setLogoutAllDialog] = useState(false);
  const [googleLinkBusy, setGoogleLinkBusy] = useState(false);
  const [googleLinkError, setGoogleLinkError] = useState<unknown>(null);
  const [googleLinkNotice, setGoogleLinkNotice] = useState('');
  const [displayName, setDisplayName] = useState(session.user?.name ?? '');
  const [profileBusy, setProfileBusy] = useState(false);
  const [profileError, setProfileError] = useState<unknown>(null);
  const [profileNotice, setProfileNotice] = useState('');
  const [profilePictureFile, setProfilePictureFile] = useState<File | null>(null);
  const [profilePicturePreview, setProfilePicturePreview] = useState<string | null>(null);
  const [profilePictureBusy, setProfilePictureBusy] = useState(false);
  const [profilePictureError, setProfilePictureError] = useState<unknown>(null);
  const [profilePictureErrorAction, setProfilePictureErrorAction] = useState<'choose' | 'upload' | 'remove'>('upload');
  const [profilePictureNotice, setProfilePictureNotice] = useState('');
  const [newEmail, setNewEmail] = useState(readEmailChangeDraft);
  const [emailFieldError, setEmailFieldError] = useState('');
  const [pendingEmail, setPendingEmail] = useState<string | null>(null);
  const [emailStatusLoading, setEmailStatusLoading] = useState(true);
  const [emailStatusError, setEmailStatusError] = useState<unknown>(null);
  const [emailChangeBusy, setEmailChangeBusy] = useState(false);
  const [emailChangeError, setEmailChangeError] = useState<unknown>(null);
  const [emailChangeNotice, setEmailChangeNotice] = useState('');
  const [emailNeedsRecentSignIn, setEmailNeedsRecentSignIn] = useState(false);

  const loadPendingEmailChange = useCallback(async () => {
    setEmailStatusLoading(true);
    setEmailStatusError(null);
    try {
      const response = await apiRequest<{ pendingEmail: string | null }>('/auth/email-change', { auth: true });
      setPendingEmail(response.pendingEmail);
    } catch (error) {
      setEmailStatusError(error);
    } finally {
      setEmailStatusLoading(false);
    }
  }, []);

  useEffect(() => {
    setDisplayName(session.user?.name ?? '');
  }, [session.user?.id, session.user?.name]);

  useEffect(() => {
    clearEmailChangeDraft();
  }, []);

  useEffect(() => {
    if (!profilePictureFile) {
      setProfilePicturePreview(null);
      return;
    }
    const preview = URL.createObjectURL(profilePictureFile);
    setProfilePicturePreview(preview);
    return () => URL.revokeObjectURL(preview);
  }, [profilePictureFile]);

  useEffect(() => {
    void loadPendingEmailChange();
  }, [loadPendingEmailChange]);

  const saveDisplayName = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setProfileError(null);
    setProfileNotice('');
    setProfileBusy(true);
    try {
      const response = await apiRequest<{ user: NonNullable<typeof session.user> }>('/auth/profile', {
        method: 'PATCH',
        auth: true,
        body: { name: displayName.trim() },
      });
      session.updateUser(response.user);
      setDisplayName(response.user.name ?? '');
      setProfileNotice('Display name updated.');
    } catch (error) {
      setProfileError(error);
    } finally {
      setProfileBusy(false);
    }
  };

  const selectProfilePicture = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.currentTarget.files?.[0] ?? null;
    event.currentTarget.value = '';
    setProfilePictureError(null);
    setProfilePictureNotice('');
    if (!file) return;
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      setProfilePictureFile(null);
      setProfilePictureErrorAction('choose');
      setProfilePictureError(new Error('Choose a JPEG, PNG, or WebP image.'));
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setProfilePictureFile(null);
      setProfilePictureErrorAction('choose');
      setProfilePictureError(new Error('Choose an image that is 5 MB or smaller.'));
      return;
    }
    setProfilePictureFile(file);
  };

  const saveProfilePicture = async () => {
    if (!profilePictureFile) return;
    setProfilePictureError(null);
    setProfilePictureNotice('');
    setProfilePictureBusy(true);
    try {
      const response = await apiRequest<{ user: NonNullable<typeof session.user> }>('/auth/profile-picture', {
        method: 'POST',
        auth: true,
        headers: { 'Content-Type': profilePictureFile.type },
        body: profilePictureFile,
      });
      session.updateUser(response.user);
      setProfilePictureFile(null);
      setProfilePictureNotice('Profile picture updated.');
    } catch (error) {
      setProfilePictureErrorAction('upload');
      setProfilePictureError(error);
    } finally {
      setProfilePictureBusy(false);
    }
  };

  const removeProfilePicture = async () => {
    setProfilePictureError(null);
    setProfilePictureNotice('');
    setProfilePictureBusy(true);
    try {
      const response = await apiRequest<{ user: NonNullable<typeof session.user> }>('/auth/profile-picture', {
        method: 'DELETE',
        auth: true,
      });
      session.updateUser(response.user);
      setProfilePictureFile(null);
      setProfilePictureNotice('Profile picture removed.');
    } catch (error) {
      setProfilePictureErrorAction('remove');
      setProfilePictureError(error);
    } finally {
      setProfilePictureBusy(false);
    }
  };

  const requestEmailChange = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setEmailChangeError(null);
    setEmailChangeNotice('');
    setEmailNeedsRecentSignIn(false);
    const normalizedEmail = newEmail.trim().toLowerCase();
    if (!isValidEmail(normalizedEmail)) {
      setEmailFieldError('Enter a valid email address.');
      return;
    }
    if (normalizedEmail === session.user?.email.toLowerCase()) {
      setEmailFieldError('That is already your current email address.');
      return;
    }
    setEmailFieldError('');
    setEmailChangeBusy(true);
    try {
      const response = await apiRequest<{ pendingEmail: string }>('/auth/email-change', {
        method: 'POST',
        auth: true,
        body: { newEmail: normalizedEmail },
      });
      setPendingEmail(response.pendingEmail);
      setNewEmail('');
      setEmailChangeNotice('');
    } catch (error) {
      setEmailNeedsRecentSignIn(error instanceof ApiError && error.code === 'RECENT_AUTH_REQUIRED');
      if (error instanceof ApiError && error.code === 'EMAIL_CHANGE_PENDING') {
        setEmailChangeError(null);
        void loadPendingEmailChange();
      } else {
        setEmailChangeError(error);
      }
    } finally {
      setEmailChangeBusy(false);
    }
  };

  const cancelEmailChange = async () => {
    setEmailChangeError(null);
    setEmailChangeNotice('');
    setEmailChangeBusy(true);
    try {
      await apiRequest('/auth/email-change', { method: 'DELETE', auth: true });
      setPendingEmail(null);
      setEmailChangeNotice('The pending email change was canceled.');
    } catch (error) {
      setEmailChangeError(error);
    } finally {
      setEmailChangeBusy(false);
    }
  };

  const signInAgainForEmailChange = async () => {
    if (session.user?.id) prepareEmailChangeReauth(session.user.id, newEmail);
    await session.signOut();
    navigate('/login', true);
  };

  useEffect(() => {
    const status = new URLSearchParams(window.location.search).get('googleLinkStatus');
    if (!status) return;

    if (status === 'success') setGoogleLinkNotice('Google is connected to this account.');
    else if (status === 'already-linked') setGoogleLinkError(new Error('That Google account is linked to another RelayVault account.'));
    else setGoogleLinkError(new Error('Google could not be connected. Try again.'));

    window.history.replaceState(window.history.state, '', `${window.location.pathname}${window.location.hash}`);
  }, []);

  const linkGoogleAccount = async () => {
    setGoogleLinkBusy(true);
    setGoogleLinkError(null);
    setGoogleLinkNotice('');
    try {
      const { url } = await apiRequest<{ url: string }>('/auth/google/link', { method: 'POST', auth: true });
      window.location.assign(url);
    } catch (error) {
      setGoogleLinkBusy(false);
      setGoogleLinkError(error);
    }
  };

  const [setupPassword, setSetupPassword] = useState('');
  const [setupCode, setSetupCode] = useState('');
  const [replaceStartCode, setReplaceStartCode] = useState('');
  const [replaceConfirmCode, setReplaceConfirmCode] = useState('');
  const [disablePassword, setDisablePassword] = useState('');
  const [disableCode, setDisableCode] = useState('');
  const [qr, setQr] = useState<QrState | null>(null);
  const [recoveryCodes, setRecoveryCodes] = useState<string[] | null>(null);
  const [recoveryCodesRequireSignIn, setRecoveryCodesRequireSignIn] = useState(false);
  const [recoveryVerificationMethod, setRecoveryVerificationMethod] = useState<'authenticator' | 'recovery'>('authenticator');
  const [recoveryVerificationValue, setRecoveryVerificationValue] = useState('');
  const [recoveryVerificationError, setRecoveryVerificationError] = useState('');
  const [mfaError, setMfaError] = useState<unknown>(null);
  const [mfaNeedsRecentSignIn, setMfaNeedsRecentSignIn] = useState(false);
  const [mfaNotice, setMfaNotice] = useState('');
  const [mfaBusy, setMfaBusy] = useState(false);
  const [codeError, setCodeError] = useState('');
  const [disableDialog, setDisableDialog] = useState(false);

  useEffect(() => {
    if (!recoveryCodesRequireSignIn) return;
    return () => session.pauseSessionValidation(false);
  }, [recoveryCodesRequireSignIn, session.pauseSessionValidation]);

  const clearMfaError = useCallback(() => {
    setMfaError(null);
    setMfaNeedsRecentSignIn(false);
  }, []);

  const setMfaActionError = useCallback((error: unknown) => {
    setMfaError(error);
    setMfaNeedsRecentSignIn(
      error instanceof ApiError && error.code === 'RECENT_AUTH_REQUIRED',
    );
  }, []);

  const signInAgainForMfa = async () => {
    setMfaBusy(true);
    await session.signOut();
    navigate('/login', true);
  };

  const savePassword = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setPasswordError(null);
    const problem = passwordProblem(newPassword);
    setPasswordFieldError(problem || (newPassword !== confirmPassword ? 'The new passwords do not match.' : ''));
    if (!currentPassword || problem || newPassword !== confirmPassword) return;
    setPasswordBusy(true);
    try {
      await apiRequest('/auth/change-password', {
        method: 'PATCH',
        auth: true,
        body: { currentPassword, newPassword },
      });
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setPasswordFieldError('');
      await session.signOut();
      navigate('/login?notice=password-changed', true);
    } catch (error) {
      setPasswordError(error);
    } finally {
      setPasswordBusy(false);
    }
  };

  const signOutAllSessions = async () => {
    setSessionError(null);
    setSessionBusy(true);
    try {
      await session.signOutAll();
      navigate('/login', true);
    } catch (error) {
      setSessionError(error);
      setLogoutAllDialog(false);
    } finally {
      setSessionBusy(false);
    }
  };

  const beginSetup = async () => {
    setMfaBusy(true);
    clearMfaError();
    setMfaNotice('');
    try {
      const response = await apiRequest<{ qrCode: string }>('/auth/mfa/setup/password', {
        method: 'POST',
        auth: true,
        body: { currentPassword: setupPassword },
        noStore: true,
      });
      setSetupPassword('');
      setQr({ purpose: 'setup', qrCode: response.qrCode });
    } catch (error) {
      setMfaActionError(error);
    } finally {
      setMfaBusy(false);
    }
  };

  const beginGoogleMfaReauth = async () => {
    setMfaBusy(true);
    clearMfaError();
    setMfaNotice('');
    try {
      const { url } = await apiRequest<{ url: string }>('/auth/google/mfa-reauth', {
        method: 'POST',
        auth: true,
        noStore: true,
      });
      window.location.assign(url);
    } catch (error) {
      setMfaActionError(error);
      setMfaBusy(false);
    }
  };

  const beginGoogleSetup = useCallback(async () => {
    setMfaBusy(true);
    clearMfaError();
    setMfaNotice('');
    try {
      const response = await apiRequest<{ qrCode: string }>('/auth/mfa/setup/google', {
        method: 'POST',
        auth: true,
        noStore: true,
      });
      setQr({ purpose: 'setup', qrCode: response.qrCode });
    } catch (error) {
      setMfaActionError(error);
    } finally {
      setMfaBusy(false);
    }
  }, [clearMfaError, setMfaActionError]);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const status = params.get('googleMfaSetup');
    if (!status) return;

    params.delete('googleMfaSetup');
    const query = params.toString();
    window.history.replaceState(
      window.history.state,
      '',
      `${window.location.pathname}${query ? `?${query}` : ''}${window.location.hash}`,
    );

    if (status === 'ready') void beginGoogleSetup();
    else {
      clearMfaError();
      setMfaError(new Error('Google verification could not be completed. Try again.'));
    }
  }, [beginGoogleSetup]);

  const confirmSetup = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    clearMfaError();
    const problem = validateMfaCode(setupCode);
    setCodeError(problem);
    if (problem) return;
    setMfaBusy(true);
    try {
      const response = await apiRequest<{ recoveryCodes: string[] }>('/auth/mfa/confirm', {
        method: 'POST',
        auth: true,
        body: { code: setupCode },
        noStore: true,
      });
      setSetupCode('');
      setQr(null);
      session.pauseSessionValidation(true);
      setRecoveryCodes(response.recoveryCodes);
      setRecoveryCodesRequireSignIn(true);
      setMfaNotice('');
    } catch (error) {
      setMfaActionError(error);
    } finally {
      setMfaBusy(false);
    }
  };

  const beginReplacement = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    clearMfaError();
    const problem = validateMfaCode(replaceStartCode);
    setCodeError(problem);
    if (problem) return;
    setMfaBusy(true);
    try {
      const response = await apiRequest<{ qrCode: string; expiresInSeconds?: number }>(
        '/auth/mfa/replace/start',
        { method: 'POST', auth: true, body: { code: replaceStartCode }, noStore: true },
      );
      setReplaceStartCode('');
      setQr({ purpose: 'replace', qrCode: response.qrCode, expiresInSeconds: response.expiresInSeconds });
      setCodeError('');
    } catch (error) {
      setMfaActionError(error);
    } finally {
      setMfaBusy(false);
    }
  };

  const confirmReplacement = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    clearMfaError();
    const problem = validateMfaCode(replaceConfirmCode);
    setCodeError(problem);
    if (problem) return;
    setMfaBusy(true);
    try {
      await apiRequest('/auth/mfa/replace/confirm', {
        method: 'POST',
        auth: true,
        body: { code: replaceConfirmCode },
        noStore: true,
      });
      setReplaceConfirmCode('');
      setQr(null);
      setMfaNotice('Authenticator replaced. Use the new authenticator for your next sign-in.');
    } catch (error) {
      setMfaActionError(error);
    } finally {
      setMfaBusy(false);
    }
  };

  const disableMfa = async () => {
    clearMfaError();
    const problem = validateMfaCode(disableCode);
    setCodeError(problem);
    if (problem) return;
    setMfaBusy(true);
    try {
      await apiRequest('/auth/mfa/disable', {
        method: 'POST',
        auth: true,
        body: {
          ...(disablePassword ? { currentPassword: disablePassword } : {}),
          code: disableCode,
        },
        noStore: true,
      });
      setDisablePassword('');
      setDisableCode('');
      setDisableDialog(false);
      await session.signOut();
      navigate('/login?notice=mfa-disabled', true);
    } catch (error) {
      setMfaActionError(error);
      setDisableDialog(false);
    } finally {
      setMfaBusy(false);
    }
  };

  const regenerateRecoveryCodes = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    clearMfaError();
    setMfaNotice('');
    const problem = recoveryVerificationMethod === 'authenticator'
      ? validateMfaCode(recoveryVerificationValue)
      : validateRecoveryCode(recoveryVerificationValue);
    setRecoveryVerificationError(problem);
    if (problem) return;

    setMfaBusy(true);
    try {
      const response = await apiRequest<{ recoveryCodes: string[] }>(
        '/auth/mfa/recovery-codes/regenerate',
        {
          method: 'POST',
          auth: true,
          body: recoveryVerificationMethod === 'authenticator'
            ? { code: recoveryVerificationValue }
            : { recoveryCode: recoveryVerificationValue.trim() },
          noStore: true,
        },
      );
      setRecoveryVerificationValue('');
      setRecoveryVerificationError('');
      session.pauseSessionValidation(true);
      setRecoveryCodes(response.recoveryCodes);
      setRecoveryCodesRequireSignIn(true);
    } catch (error) {
      setMfaActionError(error);
    } finally {
      setMfaBusy(false);
    }
  };

  const mfaErrorMessage = messageForError(mfaError, 'Try again shortly.');

  const continueToSignInAfterRecoveryCodes = async () => {
    setRecoveryCodes(null);
    setRecoveryCodesRequireSignIn(false);
    session.pauseSessionValidation(false);
    await session.signOut();
    navigate('/login', true);
  };

  if (recoveryCodesRequireSignIn && recoveryCodes) {
    return (
      <AppShell section="account">
        <PageHeading
          title="Recovery codes"
          description="Your MFA settings have changed. Sign in again after saving this set."
        />
        <section className="mt-8 max-w-3xl" aria-label="New recovery codes">
          <Notice tone="warning" title="Save these codes now">
            Store them somewhere private. RelayVault won’t show them again.
          </Notice>
          <ul className="mt-5 grid grid-cols-2 gap-2 font-mono text-sm sm:grid-cols-3">
            {recoveryCodes.map((code) => <li key={code} className="break-all border border-line bg-surface px-3 py-2">{code}</li>)}
          </ul>
          <Button className="mt-5" onClick={() => void continueToSignInAfterRecoveryCodes()}>
            Continue to sign in
          </Button>
        </section>
      </AppShell>
    );
  }

  return (
    <AppShell section="account">
      <PageHeading title="Account and access" description="Manage your sign-in details and multi-factor authentication." />

      <section className="max-w-3xl border-b border-line pb-8" aria-labelledby="profile-heading">
        <h2 id="profile-heading" className="text-base font-semibold text-ink">Profile</h2>
        <div className="mt-4 flex flex-wrap items-center gap-4">
          <ProfilePicture
            className="h-20 w-20 text-2xl"
            name={session.user?.name}
            version={session.user?.profilePictureVersion}
            previewUrl={profilePicturePreview}
          />
          <div className="grid gap-2">
            <p className="text-sm font-semibold text-ink">Profile picture</p>
            <p className="text-sm text-muted">JPEG, PNG, or WebP, up to 5 MB. Images are cropped square.</p>
            <div className="flex flex-wrap items-center gap-2">
              <label className="inline-flex min-h-11 cursor-pointer items-center rounded-control border border-line bg-surface px-3 py-2 text-sm font-semibold text-ink hover:bg-paper focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-relay">
                Choose photo
                <input className="sr-only" type="file" accept="image/jpeg,image/png,image/webp" aria-label="Choose a profile picture" onChange={selectProfilePicture} disabled={profilePictureBusy} />
              </label>
              {profilePictureFile && <Button size="small" onClick={() => void saveProfilePicture()} disabled={profilePictureBusy}>{profilePictureBusy ? 'Uploading…' : 'Save photo'}</Button>}
              {profilePictureFile && <Button tone="quiet" size="small" onClick={() => { setProfilePictureFile(null); setProfilePictureError(null); }} disabled={profilePictureBusy}>Cancel</Button>}
              {!profilePictureFile && session.user?.profilePictureVersion && <Button tone="secondary" size="small" onClick={() => void removeProfilePicture()} disabled={profilePictureBusy}>{profilePictureBusy ? 'Removing…' : 'Remove photo'}</Button>}
            </div>
          </div>
        </div>
        {profilePictureError !== null && (
          <div className="mt-4">
            <Notice
              tone="error"
              title={profilePictureErrorAction === 'remove' ? 'Could not remove photo' : profilePictureErrorAction === 'choose' ? 'Photo not accepted' : 'Could not upload photo'}
              requestId={profilePictureError instanceof ApiError ? profilePictureError.requestId : undefined}
            >
              {profilePictureError instanceof ApiError && profilePictureError.code === 'PAYLOAD_TOO_LARGE' && profilePictureErrorAction === 'upload'
                ? 'This photo exceeds the 5 MB limit. Choose a smaller image and try again.'
                : profilePictureError instanceof ApiError && profilePictureError.code === 'REQUEST_FAILED'
                  ? profilePictureErrorAction === 'remove'
                    ? 'RelayVault could not remove the photo. Try again shortly.'
                    : 'RelayVault could not process this photo. Choose a JPEG, PNG, or WebP image that is 5 MB or smaller and try again.'
                  : messageForError(profilePictureError, 'Try again shortly.')}
            </Notice>
          </div>
        )}
        {profilePictureNotice && <div className="mt-4"><Notice tone="success">{profilePictureNotice}</Notice></div>}
        <form onSubmit={saveDisplayName} className="mt-4 grid max-w-xl gap-4">
          <Field label="Display name" autoComplete="name" value={displayName} onChange={(event) => setDisplayName(event.target.value)} maxLength={80} hint="Shown in your RelayVault account." />
          {profileError !== null && <Notice tone="error" title="Display name could not be saved" requestId={profileError instanceof ApiError ? profileError.requestId : undefined}>{messageForError(profileError, 'Try again shortly.')}</Notice>}
          {profileNotice && <Notice tone="success">{profileNotice}</Notice>}
          <Button type="submit" size="small" className="sm:w-fit" disabled={profileBusy || displayName.trim() === (session.user?.name ?? '')}>{profileBusy ? 'Saving…' : 'Save display name'}</Button>
        </form>

        <div className="mt-7 border-t border-line pt-6">
          <h3 className="text-sm font-semibold text-ink">Email address</h3>
          <p className="mt-1.5 break-all text-sm text-ink">Current email: {session.user?.email}</p>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-muted">
            Changing your email requires a recent sign-in. Your new address becomes your RelayVault sign-in email after you confirm it. We’ll notify your current address after the change; linked Google sign-in stays connected.
          </p>
          {emailStatusError !== null && (
            <div className="mt-4">
              <Notice tone="error" title="Email change status could not be loaded" requestId={emailStatusError instanceof ApiError ? emailStatusError.requestId : undefined}>
                {messageForError(emailStatusError, 'Try again shortly.')}
                <button type="button" className="ml-2 font-semibold underline" onClick={() => void loadPendingEmailChange()}>Try again</button>
              </Notice>
            </div>
          )}
          {emailChangeNotice && <div className="mt-4"><Notice tone="success">{emailChangeNotice}</Notice></div>}
          {emailStatusLoading && <p className="mt-4 text-sm text-muted" role="status">Checking for a pending email change…</p>}
          {emailChangeError !== null && (
            <div className="mt-4">
              {emailNeedsRecentSignIn ? (
                <Notice tone="warning" title="Recent sign-in required">
                  Sign in to this same RelayVault account. We’ll return here with the address filled in; select “Send confirmation link” to continue.
                </Notice>
              ) : (
                <Notice tone="error" title="Email address could not be changed" requestId={emailChangeError instanceof ApiError ? emailChangeError.requestId : undefined}>{messageForError(emailChangeError, 'Try again shortly.')}</Notice>
              )}
              {emailNeedsRecentSignIn && <Button size="small" className="mt-3" onClick={() => void signInAgainForEmailChange()}>Sign in again</Button>}
            </div>
          )}
          {pendingEmail ? (
            <div className="mt-4 border border-line bg-surface p-4" role="status" aria-live="polite">
              <h4 className="text-sm font-semibold text-ink">Confirmation pending</h4>
              <p className="mt-1 text-sm leading-6 text-muted">Check <strong className="break-all text-ink">{pendingEmail}</strong> for the confirmation link. It expires in 30 minutes.</p>
              <Button tone="secondary" size="small" className="mt-3" onClick={() => void cancelEmailChange()} disabled={emailChangeBusy}>{emailChangeBusy ? 'Canceling…' : 'Cancel request'}</Button>
            </div>
          ) : (
            <form onSubmit={requestEmailChange} className="mt-4 grid max-w-xl gap-4">
              <Field label="New email address" type="email" autoComplete="email" value={newEmail} onChange={(event) => { setNewEmail(event.target.value); setEmailFieldError(''); }} maxLength={254} required error={emailFieldError} />
              <Button type="submit" tone="secondary" size="small" className="sm:w-fit" disabled={emailChangeBusy || emailStatusLoading || emailStatusError !== null}>{emailChangeBusy ? 'Sending…' : 'Send confirmation link'}</Button>
            </form>
          )}
        </div>
      </section>

      <section className="mt-8 max-w-3xl border-b border-line pb-8" aria-labelledby="sessions-heading">
        <h2 id="sessions-heading" className="text-base font-semibold text-ink">Sessions</h2>
        <p className="mt-1.5 max-w-2xl text-sm leading-6 text-muted">
          Sign out from every device where this account is active, including this one.
        </p>
        {sessionError !== null && (
          <div className="mt-4">
            <Notice tone="error" title="Sessions could not be closed" requestId={sessionError instanceof ApiError ? sessionError.requestId : undefined}>
              {messageForError(sessionError, 'Try again shortly.')}
            </Notice>
          </div>
        )}
        <Button tone="danger" size="small" className="mt-4" onClick={() => setLogoutAllDialog(true)}>
          Sign out all sessions
        </Button>
      </section>

      <section className="mt-8 max-w-3xl border-b border-line pb-8" aria-labelledby="connected-heading">
        <h2 id="connected-heading" className="text-base font-semibold text-ink">Connected accounts</h2>
        <p className="mt-1.5 max-w-2xl text-sm leading-6 text-muted">
          Connect Google so you can use it as an additional sign-in method. RelayVault will not create a second account for the same email.
        </p>
        {googleLinkNotice && <div className="mt-4"><Notice tone="success">{googleLinkNotice}</Notice></div>}
        {googleLinkError !== null && <div className="mt-4"><Notice tone="error" title="Google could not be connected" requestId={googleLinkError instanceof ApiError ? googleLinkError.requestId : undefined}>{messageForError(googleLinkError, 'Try again shortly.')}</Notice></div>}
        <Button tone="secondary" size="small" className="mt-4" onClick={() => void linkGoogleAccount()} disabled={googleLinkBusy}>
          {googleLinkBusy ? 'Connecting to Google…' : 'Connect Google'}
        </Button>
      </section>

      <section className="mt-8 max-w-3xl border-b border-line pb-8" aria-labelledby="password-heading">
        <h2 id="password-heading" className="text-base font-semibold text-ink">Change password</h2>
        <p className="mt-1.5 text-sm leading-6 text-muted">Changing your password signs out every active session. Sign in again afterward.</p>
        {passwordError !== null && (
          <div className="mt-4">
            <Notice tone="error" title="Password could not be changed" requestId={passwordError instanceof ApiError ? passwordError.requestId : undefined}>
              {passwordError instanceof ApiError && passwordError.status === 401
                ? 'Check your current password. If your session is no longer current, sign in again.'
                : messageForError(passwordError, 'Try again shortly.')}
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
        <h2 id="mfa-heading" className="text-base font-semibold text-ink">Multi-factor authentication (MFA)</h2>
        <p className="mt-1.5 text-sm leading-6 text-muted">
          After signing in with your password or linked Google account, enter a code from your authenticator app. If you can’t access the app, use a recovery code.
        </p>
        <p className="mt-2 text-sm leading-6 text-muted">For your security, you may need to sign in again before changing MFA settings.</p>
        {mfaNotice && <div className="mt-4"><Notice tone="info">{mfaNotice}</Notice></div>}
        {mfaError !== null && (
          <div className="mt-4">
            <Notice
              tone="error"
              title={mfaNeedsRecentSignIn ? 'Recent sign-in required' : 'Could not complete this action'}
              requestId={mfaError instanceof ApiError ? mfaError.requestId : undefined}
            >
              {mfaNeedsRecentSignIn ? (
                <>
                  <p>For your security, sign in to RelayVault again before continuing. Then return to Account and try again.</p>
                  <Button
                    type="button"
                    tone="secondary"
                    size="small"
                    className="mt-3"
                    disabled={mfaBusy}
                    onClick={() => void signInAgainForMfa()}
                  >
                    {mfaBusy ? 'Signing out…' : 'Sign out and sign in again'}
                  </Button>
                </>
              ) : mfaErrorMessage}
            </Notice>
          </div>
        )}

        <div className="mt-5 divide-y divide-line border-y border-line">
          <details className="group py-4">
            <summary className="cursor-pointer list-none font-semibold text-ink focus-visible:outline-2 focus-visible:outline-relay [&::-webkit-details-marker]:hidden">
              Set up an authenticator app
              <span className="float-right text-muted group-open:rotate-45" aria-hidden="true">+</span>
            </summary>
            {!qr && (
              <div className="mt-4 grid gap-4 sm:grid-cols-2">
                <form
                  className="grid content-start gap-3 border-l-2 border-relay pl-4"
                  onSubmit={(event) => { event.preventDefault(); void beginSetup(); }}
                >
                  <p className="text-sm leading-6 text-muted">Enter your current password to verify your identity.</p>
                  <Field label="Current password" type="password" autoComplete="current-password" value={setupPassword} onChange={(event) => setSetupPassword(event.target.value)} minLength={6} maxLength={72} required />
                  <Button type="submit" tone="secondary" disabled={mfaBusy}>{mfaBusy ? 'Verifying…' : 'Verify password'}</Button>
                </form>
                <div className="grid content-start gap-3 border-l-2 border-seal pl-4">
                  <p className="text-sm leading-6 text-muted">Verify with the Google account linked to RelayVault.</p>
                  <Button type="button" tone="secondary" onClick={() => void beginGoogleMfaReauth()} disabled={mfaBusy}>
                    {mfaBusy ? 'Opening Google…' : 'Verify with Google'}
                  </Button>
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
              Replace your authenticator app
              <span className="float-right text-muted group-open:rotate-45" aria-hidden="true">+</span>
            </summary>
            <p className="mt-3 max-w-2xl text-sm leading-6 text-muted">
              Enter a fresh code from your current authenticator app, then scan the new QR code and confirm it before it expires.
            </p>
            {!qr && (
              <form onSubmit={beginReplacement} className="mt-4 grid max-w-md gap-3">
                <Field label="Current 6-digit code" inputMode="numeric" autoComplete="one-time-code" maxLength={6} value={replaceStartCode} onChange={(event) => setReplaceStartCode(event.target.value.replace(/\D/g, '').slice(0, 6))} hint="If you just used a code to sign in, wait for the next one." error={codeError} />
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
              Turning off MFA removes the authenticator requirement and signs you out on all devices. Password sign-ins also require your current password; Google sign-ins require only the authenticator code.
            </p>
            <form onSubmit={(event) => { event.preventDefault(); setDisableDialog(true); }} className="mt-4 grid max-w-md gap-3">
              <Field label="Current password (for password sign-in)" type="password" autoComplete="current-password" value={disablePassword} onChange={(event) => setDisablePassword(event.target.value)} minLength={6} maxLength={72} />
              <Field label="Current 6-digit code" inputMode="numeric" autoComplete="one-time-code" maxLength={6} value={disableCode} onChange={(event) => setDisableCode(event.target.value.replace(/\D/g, '').slice(0, 6))} hint="If you just used a code to sign in, wait for the next one." error={codeError} />
              <Button type="submit" tone="danger" size="small" className="sm:w-fit">Turn off MFA</Button>
            </form>
          </details>

          <details className="group py-4">
            <summary className="cursor-pointer list-none font-semibold text-ink focus-visible:outline-2 focus-visible:outline-relay [&::-webkit-details-marker]:hidden">
              Recovery codes
              <span className="float-right text-muted group-open:rotate-45" aria-hidden="true">+</span>
            </summary>
            <div className="mt-4 grid gap-4">
              <p className="max-w-2xl text-sm leading-6 text-muted">
                Each code works once. Generating a new set invalidates all current codes and signs you out on all devices. Verify with an authenticator code or an unused recovery code.
              </p>
              <div role="group" aria-label="Verification method" className="flex flex-wrap gap-2">
                <Button
                  tone={recoveryVerificationMethod === 'authenticator' ? 'primary' : 'secondary'}
                  size="small"
                  aria-pressed={recoveryVerificationMethod === 'authenticator'}
                  disabled={mfaBusy}
                  onClick={() => {
                    setRecoveryVerificationMethod('authenticator');
                    setRecoveryVerificationValue('');
                    setRecoveryVerificationError('');
                    clearMfaError();
                  }}
                >
                  Authenticator code
                </Button>
                <Button
                  tone={recoveryVerificationMethod === 'recovery' ? 'primary' : 'secondary'}
                  size="small"
                  aria-pressed={recoveryVerificationMethod === 'recovery'}
                  disabled={mfaBusy}
                  onClick={() => {
                    setRecoveryVerificationMethod('recovery');
                    setRecoveryVerificationValue('');
                    setRecoveryVerificationError('');
                    clearMfaError();
                  }}
                >
                  Recovery code
                </Button>
              </div>
              <form onSubmit={regenerateRecoveryCodes} className="grid max-w-md gap-3">
                <Field
                  label={recoveryVerificationMethod === 'authenticator' ? '6-digit authenticator code' : 'Recovery code'}
                  value={recoveryVerificationValue}
                  onChange={(event) => {
                    setRecoveryVerificationValue(
                      recoveryVerificationMethod === 'authenticator'
                        ? event.target.value.replace(/\D/g, '').slice(0, 6)
                        : event.target.value,
                    );
                    setRecoveryVerificationError('');
                  }}
                  inputMode={recoveryVerificationMethod === 'authenticator' ? 'numeric' : 'text'}
                  autoComplete={recoveryVerificationMethod === 'authenticator' ? 'one-time-code' : 'off'}
                  maxLength={recoveryVerificationMethod === 'authenticator' ? 6 : 128}
                  autoCapitalize={recoveryVerificationMethod === 'recovery' ? 'characters' : undefined}
                  spellCheck={false}
                  error={recoveryVerificationError}
                  required
                />
                <Button type="submit" tone="secondary" size="small" className="sm:w-fit" disabled={mfaBusy}>
                  {mfaBusy ? 'Generating codes…' : 'Generate new recovery codes'}
                </Button>
              </form>
            </div>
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
        <p>This will end all active sessions, including this one. You’ll need to sign in again.</p>
      </ConfirmDialog>
      <ConfirmDialog
        open={logoutAllDialog}
        title="Sign out all sessions?"
        confirmLabel="Sign out all sessions"
        danger
        busy={sessionBusy}
        onCancel={() => setLogoutAllDialog(false)}
        onConfirm={() => void signOutAllSessions()}
      >
        <p>This will end every active session for your account. You will need to sign in again on this device.</p>
      </ConfirmDialog>
    </AppShell>
  );
};

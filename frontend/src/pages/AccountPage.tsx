import { useCallback, useEffect, useState, type ChangeEvent, type FormEvent } from 'react';
import { AppShell } from '../components/layout/AppShell';
import { PageHeading } from '../components/layout/PageHeading';
import { Button } from '../components/form/Button';
import { Field } from '../components/form/Field';
import { Notice } from '../components/feedback/Notice';
import { ConfirmDialog } from '../components/feedback/ConfirmDialog';
import { apiRequest } from '../lib/api/client';
import { ApiError } from '../lib/errors/api-error';
import { navigate } from '../lib/navigation';
import { clearEmailChangeDraft, prepareEmailChangeReauth, readEmailChangeDraft } from '../lib/email-change-reauth';
import { isValidEmail, validateMfaCode, validateRecoveryCode } from '../lib/validation/forms';
import { useSession } from '../app/providers/SessionProvider';
import { ProfilePicture } from '../components/layout/ProfilePicture';
import { useLanguage } from '../app/providers/LanguageProvider';
import { accountCopy, formatAccountCopy } from '../lib/accountCopy';
import { authCopy } from '../lib/authCopy';

type QrState = { purpose: 'setup' | 'replace'; qrCode: string; expiresInSeconds?: number };

export const AccountPage = () => {
  const { language } = useLanguage();
  const copy = accountCopy[language];
  const auth = authCopy[language];
  const session = useSession();
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [passwordError, setPasswordError] = useState<unknown>(null);
  const [passwordBusy, setPasswordBusy] = useState(false);
  const [passwordFieldError, setPasswordFieldError] = useState<'' | 'current-required' | 'current-too-short' | 'current-too-long' | 'too-short' | 'too-long' | 'mismatch'>('');
  const [sessionError, setSessionError] = useState<unknown>(null);
  const [sessionBusy, setSessionBusy] = useState(false);
  const [logoutAllDialog, setLogoutAllDialog] = useState(false);
  const [googleLinkBusy, setGoogleLinkBusy] = useState(false);
  const [googleLinkError, setGoogleLinkError] = useState<unknown>(null);
  const [googleLinkNotice, setGoogleLinkNotice] = useState<'googleConnected' | null>(null);
  const [displayName, setDisplayName] = useState(session.user?.name ?? '');
  const [profileBusy, setProfileBusy] = useState(false);
  const [profileError, setProfileError] = useState<unknown>(null);
  const [profileNotice, setProfileNotice] = useState<'displayNameUpdated' | null>(null);
  const [profilePictureFile, setProfilePictureFile] = useState<File | null>(null);
  const [profilePicturePreview, setProfilePicturePreview] = useState<string | null>(null);
  const [profilePictureBusy, setProfilePictureBusy] = useState(false);
  const [profilePictureError, setProfilePictureError] = useState<unknown>(null);
  const [profilePictureErrorAction, setProfilePictureErrorAction] = useState<'choose' | 'upload' | 'remove'>('upload');
  const [profilePictureNotice, setProfilePictureNotice] = useState<'pictureUpdated' | 'pictureRemoved' | null>(null);
  const [newEmail, setNewEmail] = useState(readEmailChangeDraft);
  const [emailFieldError, setEmailFieldError] = useState<'' | 'invalid' | 'same'>('');
  const [pendingEmail, setPendingEmail] = useState<string | null>(null);
  const [emailStatusLoading, setEmailStatusLoading] = useState(true);
  const [emailStatusError, setEmailStatusError] = useState<unknown>(null);
  const [emailChangeBusy, setEmailChangeBusy] = useState(false);
  const [emailChangeError, setEmailChangeError] = useState<unknown>(null);
  const [emailChangeNotice, setEmailChangeNotice] = useState<'emailChangeCanceled' | null>(null);
  const [emailNeedsRecentSignIn, setEmailNeedsRecentSignIn] = useState(false);

  const accountErrorMessage = (error: unknown, fallback: string) => {
    if (typeof error === 'string' && error in copy) return copy[error as keyof typeof copy];
    if (!(error instanceof ApiError)) return fallback;
    if (error.code === 'RECENT_AUTH_REQUIRED') return copy.recentSignInRequired;
    if (error.code === 'EMAIL_CHANGE_PENDING') return copy.emailChangePending;
    if (error.code === 'EMAIL_CHANGE_CONFLICT') return copy.emailAlreadyUsed;
    if (error.code === 'EMAIL_CHANGE_SAME') return copy.sameEmail;
    if (error.code === 'EMAIL_CHANGE_INVALID') return copy.emailLinkInvalid;
    if (error.code === 'PROFILE_PICTURE_REQUIRED' || error.code === 'PROFILE_PICTURE_INVALID') return copy.photoInvalidFallback;
    if (error.code === 'PROFILE_PICTURE_SIZE' || error.code === 'PROFILE_PICTURE_DIMENSIONS') return copy.photoProcessingFailed;
    if (error.code === 'PAYLOAD_TOO_LARGE') return copy.photoTooLarge;
    if (error.status === 401) return copy.recentSignInRequired;
    if (error.status === 429) return copy.tooManyRequests;
    if (error.status >= 500) return copy.serverError;
    return fallback;
  };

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
    setProfileNotice(null);
    setProfileBusy(true);
    try {
      const response = await apiRequest<{ user: NonNullable<typeof session.user> }>('/auth/profile', {
        method: 'PATCH',
        auth: true,
        body: { name: displayName.trim() },
      });
      session.updateUser(response.user);
      setDisplayName(response.user.name ?? '');
      setProfileNotice('displayNameUpdated');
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
    setProfilePictureNotice(null);
    if (!file) return;
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      setProfilePictureFile(null);
      setProfilePictureErrorAction('choose');
      setProfilePictureError('photoInvalidFallback');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setProfilePictureFile(null);
      setProfilePictureErrorAction('choose');
      setProfilePictureError('photoTooLarge');
      return;
    }
    setProfilePictureFile(file);
  };

  const saveProfilePicture = async () => {
    if (!profilePictureFile) return;
    setProfilePictureError(null);
    setProfilePictureNotice(null);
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
      setProfilePictureNotice('pictureUpdated');
    } catch (error) {
      setProfilePictureErrorAction('upload');
      setProfilePictureError(error);
    } finally {
      setProfilePictureBusy(false);
    }
  };

  const removeProfilePicture = async () => {
    setProfilePictureError(null);
    setProfilePictureNotice(null);
    setProfilePictureBusy(true);
    try {
      const response = await apiRequest<{ user: NonNullable<typeof session.user> }>('/auth/profile-picture', {
        method: 'DELETE',
        auth: true,
      });
      session.updateUser(response.user);
      setProfilePictureFile(null);
      setProfilePictureNotice('pictureRemoved');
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
    setEmailChangeNotice(null);
    setEmailNeedsRecentSignIn(false);
    const normalizedEmail = newEmail.trim().toLowerCase();
    if (!isValidEmail(normalizedEmail)) {
      setEmailFieldError('invalid');
      return;
    }
    if (normalizedEmail === session.user?.email.toLowerCase()) {
      setEmailFieldError('same');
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
      setEmailChangeNotice(null);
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
    setEmailChangeNotice(null);
    setEmailChangeBusy(true);
    try {
      await apiRequest('/auth/email-change', { method: 'DELETE', auth: true });
      setPendingEmail(null);
      setEmailChangeNotice('emailChangeCanceled');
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

    if (status === 'success') setGoogleLinkNotice('googleConnected');
    else if (status === 'already-linked') setGoogleLinkError('googleLinkedElsewhere');
    else setGoogleLinkError('googleGenericError');

    window.history.replaceState(window.history.state, '', `${window.location.pathname}${window.location.hash}`);
  }, []);

  const linkGoogleAccount = async () => {
    setGoogleLinkBusy(true);
    setGoogleLinkError(null);
    setGoogleLinkNotice(null);
    try {
      const { url } = await apiRequest<{ url: string }>('/auth/google/link', { method: 'POST', auth: true });
      window.location.assign(url);
    } catch (error) {
      setGoogleLinkBusy(false);
      setGoogleLinkError(error);
    }
  };

  const [setupPassword, setSetupPassword] = useState('');
  const [setupPasswordError, setSetupPasswordError] = useState<'' | 'required' | 'too-short' | 'too-long'>('');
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
  const [recoveryVerificationError, setRecoveryVerificationError] = useState(false);
  const [mfaError, setMfaError] = useState<unknown>(null);
  const [mfaNeedsRecentSignIn, setMfaNeedsRecentSignIn] = useState(false);
  const [mfaNotice, setMfaNotice] = useState<'authenticatorReplaced' | null>(null);
  const [mfaBusy, setMfaBusy] = useState(false);
  const [codeError, setCodeError] = useState(false);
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
    const passwordFieldIssue = !currentPassword
      ? 'current-required'
      : currentPassword.length < 6
        ? 'current-too-short'
        : new TextEncoder().encode(currentPassword).length > 72
          ? 'current-too-long'
          : newPassword.length < 6
            ? 'too-short'
            : new TextEncoder().encode(newPassword).length > 72
              ? 'too-long'
              : newPassword !== confirmPassword ? 'mismatch' : '';
    setPasswordFieldError(passwordFieldIssue);
    if (passwordFieldIssue) return;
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
    clearMfaError();
    setMfaNotice(null);
    const setupPasswordIssue = !setupPassword
      ? 'required'
      : setupPassword.length < 6
        ? 'too-short'
        : new TextEncoder().encode(setupPassword).length > 72 ? 'too-long' : '';
    if (setupPasswordIssue) {
      setSetupPasswordError(setupPasswordIssue);
      return;
    }
    setSetupPasswordError('');
    setMfaBusy(true);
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
    setMfaNotice(null);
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
    setMfaNotice(null);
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
      setMfaError('googleSetupError');
    }
  }, [beginGoogleSetup]);

  const confirmSetup = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    clearMfaError();
    const problem = validateMfaCode(setupCode);
    setCodeError(Boolean(problem));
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
      setMfaNotice(null);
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
    setCodeError(Boolean(problem));
    if (problem) return;
    setMfaBusy(true);
    try {
      const response = await apiRequest<{ qrCode: string; expiresInSeconds?: number }>(
        '/auth/mfa/replace/start',
        { method: 'POST', auth: true, body: { code: replaceStartCode }, noStore: true },
      );
      setReplaceStartCode('');
      setQr({ purpose: 'replace', qrCode: response.qrCode, expiresInSeconds: response.expiresInSeconds });
      setCodeError(false);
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
    setCodeError(Boolean(problem));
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
      setMfaNotice('authenticatorReplaced');
    } catch (error) {
      setMfaActionError(error);
    } finally {
      setMfaBusy(false);
    }
  };

  const disableMfa = async () => {
    clearMfaError();
    const problem = validateMfaCode(disableCode);
    setCodeError(Boolean(problem));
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
    setMfaNotice(null);
    const problem = recoveryVerificationMethod === 'authenticator'
      ? validateMfaCode(recoveryVerificationValue)
      : validateRecoveryCode(recoveryVerificationValue);
    setRecoveryVerificationError(Boolean(problem));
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
      setRecoveryVerificationError(false);
      session.pauseSessionValidation(true);
      setRecoveryCodes(response.recoveryCodes);
      setRecoveryCodesRequireSignIn(true);
    } catch (error) {
      setMfaActionError(error);
    } finally {
      setMfaBusy(false);
    }
  };

  const mfaErrorMessage = accountErrorMessage(mfaError, copy.tryAgainShortly);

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
          title={copy.recoveryCodesTitle}
          description={copy.recoveryCodesDescription}
        />
        <section className="mt-8 max-w-3xl" aria-label={copy.newRecoveryCodesLabel}>
          <Notice tone="warning" title={copy.saveCodesNow}>
            {copy.saveCodesPrivately}
          </Notice>
          <ul className="mt-5 grid grid-cols-2 gap-2 font-mono text-sm sm:grid-cols-3">
            {recoveryCodes.map((code) => <li key={code} className="break-all border border-line bg-surface px-3 py-2">{code}</li>)}
          </ul>
          <Button className="mt-5" onClick={() => void continueToSignInAfterRecoveryCodes()}>
            {copy.continueToSignIn}
          </Button>
        </section>
      </AppShell>
    );
  }

  return (
    <AppShell section="account">
      <PageHeading title={copy.title} description={copy.description} />

      <section className="max-w-3xl border-b border-line pb-8" aria-labelledby="profile-heading">
        <h2 id="profile-heading" className="text-base font-semibold text-ink">{copy.profile}</h2>
        <div className="mt-4 flex flex-wrap items-center gap-4">
          <ProfilePicture
            className="h-20 w-20 text-2xl"
            name={session.user?.name}
            version={session.user?.profilePictureVersion}
            previewUrl={profilePicturePreview}
          />
          <div className="grid gap-2">
            <p className="text-sm font-semibold text-ink">{copy.profilePicture}</p>
            <p className="text-sm text-muted">{copy.photoRequirements}</p>
            <div className="flex flex-wrap items-center gap-2">
              <label className="inline-flex min-h-11 cursor-pointer items-center rounded-control border border-line bg-surface px-3 py-2 text-sm font-semibold text-ink hover:bg-paper focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-relay">
                {copy.choosePhoto}
                <input className="sr-only" type="file" accept="image/jpeg,image/png,image/webp" aria-label={copy.chooseProfilePicture} onChange={selectProfilePicture} disabled={profilePictureBusy} />
              </label>
              {profilePictureFile && <Button size="small" onClick={() => void saveProfilePicture()} disabled={profilePictureBusy}>{profilePictureBusy ? copy.uploading : copy.savePhoto}</Button>}
              {profilePictureFile && <Button tone="quiet" size="small" onClick={() => { setProfilePictureFile(null); setProfilePictureError(null); }} disabled={profilePictureBusy}>{copy.cancel}</Button>}
              {!profilePictureFile && session.user?.profilePictureVersion && <Button tone="secondary" size="small" onClick={() => void removeProfilePicture()} disabled={profilePictureBusy}>{profilePictureBusy ? copy.removing : copy.removePhoto}</Button>}
            </div>
          </div>
        </div>
        {profilePictureError !== null && (
          <div className="mt-4">
            <Notice
              tone="error"
              title={profilePictureErrorAction === 'remove' ? copy.photoRemoveError : profilePictureErrorAction === 'choose' ? copy.photoRejected : copy.photoUploadError}
              requestId={profilePictureError instanceof ApiError ? profilePictureError.requestId : undefined}
            >
              {profilePictureError instanceof ApiError && profilePictureError.code === 'PAYLOAD_TOO_LARGE' && profilePictureErrorAction === 'upload'
                ? copy.photoTooLarge
                : profilePictureError instanceof ApiError && profilePictureError.code === 'REQUEST_FAILED'
                  ? profilePictureErrorAction === 'remove'
                    ? copy.photoRemoveFailed
                    : copy.photoProcessingFailed
                  : accountErrorMessage(profilePictureError, copy.tryAgainShortly)}
            </Notice>
          </div>
        )}
        {profilePictureNotice && <div className="mt-4"><Notice tone="success">{copy[profilePictureNotice]}</Notice></div>}
        <form onSubmit={saveDisplayName} className="mt-4 grid max-w-xl gap-4">
          <Field label={copy.displayName} autoComplete="name" value={displayName} onChange={(event) => setDisplayName(event.target.value)} maxLength={80} hint={copy.displayNameHint} />
          {profileError !== null && <Notice tone="error" title={copy.displayNameSaveError} requestId={profileError instanceof ApiError ? profileError.requestId : undefined}>{accountErrorMessage(profileError, copy.tryAgainShortly)}</Notice>}
          {profileNotice && <Notice tone="success">{copy[profileNotice]}</Notice>}
          <Button type="submit" size="small" className="sm:w-fit" disabled={profileBusy || displayName.trim() === (session.user?.name ?? '')}>{profileBusy ? copy.saving : copy.saveDisplayName}</Button>
        </form>

        <div className="mt-7 border-t border-line pt-6">
          <h3 className="text-sm font-semibold text-ink">{copy.emailAddress}</h3>
          <p className="mt-1.5 break-all text-sm text-ink">{copy.currentEmail} {session.user?.email}</p>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-muted">
            {copy.emailHelp}
          </p>
          {emailStatusError !== null && (
            <div className="mt-4">
              <Notice tone="error" title={copy.emailStatusError} requestId={emailStatusError instanceof ApiError ? emailStatusError.requestId : undefined}>
                {accountErrorMessage(emailStatusError, copy.tryAgainShortly)}
                <button type="button" className="ml-2 font-semibold underline" onClick={() => void loadPendingEmailChange()}>{copy.tryAgain}</button>
              </Notice>
            </div>
          )}
          {emailChangeNotice && <div className="mt-4"><Notice tone="success">{copy[emailChangeNotice]}</Notice></div>}
          {emailStatusLoading && <p className="mt-4 text-sm text-muted" role="status">{copy.checkingEmail}</p>}
          {emailChangeError !== null && (
            <div className="mt-4">
              {emailNeedsRecentSignIn ? (
                <Notice tone="warning" title={copy.recentSignInRequired}>
                  {copy.emailReauthHelp}
                </Notice>
              ) : (
                <Notice tone="error" title={copy.emailChangeError} requestId={emailChangeError instanceof ApiError ? emailChangeError.requestId : undefined}>{accountErrorMessage(emailChangeError, copy.tryAgainShortly)}</Notice>
              )}
              {emailNeedsRecentSignIn && <Button size="small" className="mt-3" onClick={() => void signInAgainForEmailChange()}>{copy.signInAgain}</Button>}
            </div>
          )}
          {pendingEmail ? (
            <div className="mt-4 border border-line bg-surface p-4" role="status" aria-live="polite">
              <h4 className="text-sm font-semibold text-ink">{copy.confirmationPending}</h4>
              <p className="mt-1 text-sm leading-6 text-muted">{formatAccountCopy(copy.pendingEmailHelp, { email: pendingEmail })}</p>
              <Button tone="secondary" size="small" className="mt-3" onClick={() => void cancelEmailChange()} disabled={emailChangeBusy}>{emailChangeBusy ? copy.canceling : copy.cancelEmailRequest}</Button>
            </div>
          ) : (
            <form onSubmit={requestEmailChange} noValidate className="mt-4 grid max-w-xl gap-4">
              <Field label={copy.newEmailAddress} type="email" autoComplete="email" value={newEmail} onChange={(event) => { setNewEmail(event.target.value); setEmailFieldError(''); }} maxLength={254} required error={emailFieldError === 'invalid' ? auth.validEmailError : emailFieldError === 'same' ? copy.sameEmail : undefined} />
              <Button type="submit" tone="secondary" size="small" className="sm:w-fit" disabled={emailChangeBusy || emailStatusLoading || emailStatusError !== null}>{emailChangeBusy ? copy.sending : copy.sendConfirmationLink}</Button>
            </form>
          )}
        </div>
      </section>

      <section className="mt-8 max-w-3xl border-b border-line pb-8" aria-labelledby="sessions-heading">
        <h2 id="sessions-heading" className="text-base font-semibold text-ink">{copy.sessions}</h2>
        <p className="mt-1.5 max-w-2xl text-sm leading-6 text-muted">
          {copy.sessionsHelp}
        </p>
        {sessionError !== null && (
          <div className="mt-4">
            <Notice tone="error" title={copy.sessionsError} requestId={sessionError instanceof ApiError ? sessionError.requestId : undefined}>
              {accountErrorMessage(sessionError, copy.tryAgainShortly)}
            </Notice>
          </div>
        )}
        <Button tone="danger" size="small" className="mt-4" onClick={() => setLogoutAllDialog(true)}>
          {copy.signOutAllSessions}
        </Button>
      </section>

      <section className="mt-8 max-w-3xl border-b border-line pb-8" aria-labelledby="connected-heading">
        <h2 id="connected-heading" className="text-base font-semibold text-ink">{copy.connectedAccounts}</h2>
        <p className="mt-1.5 max-w-2xl text-sm leading-6 text-muted">
          {copy.connectedAccountsHelp}
        </p>
        {googleLinkNotice && <div className="mt-4"><Notice tone="success">{copy[googleLinkNotice]}</Notice></div>}
        {googleLinkError !== null && <div className="mt-4"><Notice tone="error" title={copy.googleLinkError} requestId={googleLinkError instanceof ApiError ? googleLinkError.requestId : undefined}>{accountErrorMessage(googleLinkError, copy.tryAgainShortly)}</Notice></div>}
        <Button tone="secondary" size="small" className="mt-4" onClick={() => void linkGoogleAccount()} disabled={googleLinkBusy}>
          {googleLinkBusy ? copy.connectingGoogle : copy.connectGoogle}
        </Button>
      </section>

      <section className="mt-8 max-w-3xl border-b border-line pb-8" aria-labelledby="password-heading">
        <h2 id="password-heading" className="text-base font-semibold text-ink">{copy.changePassword}</h2>
        <p className="mt-1.5 text-sm leading-6 text-muted">{copy.passwordHelp}</p>
        {passwordError !== null && (
          <div className="mt-4">
            <Notice tone="error" title={copy.passwordError} requestId={passwordError instanceof ApiError ? passwordError.requestId : undefined}>
              {passwordError instanceof ApiError && passwordError.status === 401
                ? copy.incorrectCurrentPassword
                : accountErrorMessage(passwordError, copy.tryAgainShortly)}
            </Notice>
          </div>
        )}
        <form onSubmit={savePassword} noValidate className="mt-5 grid max-w-xl gap-4">
          <Field label={copy.passwordForPasswordSignIn} type="password" autoComplete="current-password" value={currentPassword} onChange={(event) => { setCurrentPassword(event.target.value); if (passwordFieldError.startsWith('current-')) setPasswordFieldError(''); }} minLength={6} maxLength={72} required error={passwordFieldError === 'current-required' ? copy.verifyCurrentPassword : passwordFieldError === 'current-too-short' ? auth.minimumPasswordError : passwordFieldError === 'current-too-long' ? auth.maximumPasswordError : undefined} />
          <Field label={copy.newPassword} type="password" autoComplete="new-password" value={newPassword} onChange={(event) => setNewPassword(event.target.value)} minLength={6} maxLength={72} required hint={auth.passwordHint} error={passwordFieldError === 'too-short' ? auth.minimumPasswordError : passwordFieldError === 'too-long' ? auth.maximumPasswordError : passwordFieldError === 'mismatch' ? copy.passwordMismatch : undefined} />
          <Field label={copy.confirmNewPassword} type="password" autoComplete="new-password" value={confirmPassword} onChange={(event) => setConfirmPassword(event.target.value)} minLength={6} maxLength={72} required />
          <Button type="submit" className="sm:w-fit" disabled={passwordBusy}>{passwordBusy ? copy.saving : copy.saveChanges}</Button>
        </form>
      </section>

      <section className="mt-8 max-w-3xl" aria-labelledby="mfa-heading">
        <h2 id="mfa-heading" className="text-base font-semibold text-ink">{copy.mfa}</h2>
        <p className="mt-1.5 text-sm leading-6 text-muted">
          {copy.mfaHelp}
        </p>
        <p className="mt-2 text-sm leading-6 text-muted">{copy.mfaSecurityHelp}</p>
        {mfaNotice && <div className="mt-4"><Notice tone="info">{copy[mfaNotice]}</Notice></div>}
        {mfaError !== null && (
          <div className="mt-4">
            <Notice
              tone="error"
              title={mfaNeedsRecentSignIn ? copy.recentSignInRequired : copy.mfaError}
              requestId={mfaError instanceof ApiError ? mfaError.requestId : undefined}
            >
              {mfaNeedsRecentSignIn ? (
                <>
                  <p>{copy.mfaRecentSignInHelp}</p>
                  <Button
                    type="button"
                    tone="secondary"
                    size="small"
                    className="mt-3"
                    disabled={mfaBusy}
                    onClick={() => void signInAgainForMfa()}
                  >
                    {mfaBusy ? copy.signingOut : copy.signOutAndSignIn}
                  </Button>
                </>
              ) : mfaErrorMessage}
            </Notice>
          </div>
        )}

        <div className="mt-5 divide-y divide-line border-y border-line">
          <details className="group py-4">
            <summary className="cursor-pointer list-none font-semibold text-ink focus-visible:outline-2 focus-visible:outline-relay [&::-webkit-details-marker]:hidden">
              {copy.setUpAuthenticator}
              <span className="float-right text-muted group-open:rotate-45" aria-hidden="true">+</span>
            </summary>
            {!qr && (
              <div className="mt-4 grid gap-4 sm:grid-cols-2">
                <form
                  className="grid content-start gap-3 border-l-2 border-relay pl-4"
                  noValidate
                  onSubmit={(event) => { event.preventDefault(); void beginSetup(); }}
                >
                  <p className="text-sm leading-6 text-muted">{copy.verifyCurrentPassword}</p>
                  <Field label={copy.passwordForPasswordSignIn} type="password" autoComplete="current-password" value={setupPassword} onChange={(event) => { setSetupPassword(event.target.value); setSetupPasswordError(''); }} minLength={6} maxLength={72} required error={setupPasswordError === 'required' ? copy.verifyCurrentPassword : setupPasswordError === 'too-short' ? auth.minimumPasswordError : setupPasswordError === 'too-long' ? auth.maximumPasswordError : undefined} />
                  <Button type="submit" tone="secondary" disabled={mfaBusy}>{mfaBusy ? copy.checking : copy.verifyPassword}</Button>
                </form>
                <div className="grid content-start gap-3 border-l-2 border-seal pl-4">
                  <p className="text-sm leading-6 text-muted">{copy.verifyLinkedGoogle}</p>
                  <Button type="button" tone="secondary" onClick={() => void beginGoogleMfaReauth()} disabled={mfaBusy}>
                    {mfaBusy ? copy.openingGoogle : copy.verifyWithGoogle}
                  </Button>
                </div>
              </div>
            )}
            {qr?.purpose === 'setup' && (
              <div className="mt-5 grid gap-5 sm:grid-cols-[180px_minmax(0,1fr)]">
                <img src={qr.qrCode} alt={copy.setupQrAlt} className="h-44 w-44 border border-line bg-white p-2" />
                <div>
                  <p className="text-sm leading-6 text-muted">{copy.scanSetupQr}</p>
                  <form onSubmit={confirmSetup} className="mt-4 grid gap-3">
                    <Field label={auth.sixDigitCodeLabel} inputMode="numeric" autoComplete="one-time-code" maxLength={6} value={setupCode} onChange={(event) => { setSetupCode(event.target.value.replace(/\D/g, '').slice(0, 6)); setCodeError(false); }} error={codeError ? auth.invalidMfaCode : undefined} />
                    <Button type="submit" size="small" disabled={mfaBusy}>{mfaBusy ? copy.checking : copy.confirmSetup}</Button>
                  </form>
                </div>
              </div>
            )}
          </details>

          <details className="group py-4">
            <summary className="cursor-pointer list-none font-semibold text-ink focus-visible:outline-2 focus-visible:outline-relay [&::-webkit-details-marker]:hidden">
              {copy.replaceAuthenticator}
              <span className="float-right text-muted group-open:rotate-45" aria-hidden="true">+</span>
            </summary>
            <p className="mt-3 max-w-2xl text-sm leading-6 text-muted">
              {copy.replaceAuthenticatorHelp}
            </p>
            {!qr && (
              <form onSubmit={beginReplacement} className="mt-4 grid max-w-md gap-3">
                <Field label={copy.currentCode} inputMode="numeric" autoComplete="one-time-code" maxLength={6} value={replaceStartCode} onChange={(event) => { setReplaceStartCode(event.target.value.replace(/\D/g, '').slice(0, 6)); setCodeError(false); }} hint={copy.nextCodeHint} error={codeError ? auth.invalidMfaCode : undefined} />
                <Button type="submit" tone="secondary" size="small" className="sm:w-fit" disabled={mfaBusy}>{copy.startReplacement}</Button>
              </form>
            )}
            {qr?.purpose === 'replace' && (
              <div className="mt-5 grid gap-5 sm:grid-cols-[180px_minmax(0,1fr)]">
                <img src={qr.qrCode} alt={copy.replacementQrAlt} className="h-44 w-44 border border-line bg-white p-2" />
                <div>
                  {qr.expiresInSeconds && <p className="mb-2 text-sm text-seal">{formatAccountCopy(copy.setupExpires, { minutes: Math.ceil(qr.expiresInSeconds / 60) })}</p>}
                  <form onSubmit={confirmReplacement} className="grid gap-3">
                    <Field label={copy.newAuthenticatorCode} inputMode="numeric" autoComplete="one-time-code" maxLength={6} value={replaceConfirmCode} onChange={(event) => { setReplaceConfirmCode(event.target.value.replace(/\D/g, '').slice(0, 6)); setCodeError(false); }} error={codeError ? auth.invalidMfaCode : undefined} />
                    <Button type="submit" size="small" disabled={mfaBusy}>{mfaBusy ? copy.checking : copy.confirmReplacement}</Button>
                  </form>
                </div>
              </div>
            )}
          </details>

          <details className="group py-4">
            <summary className="cursor-pointer list-none font-semibold text-ink focus-visible:outline-2 focus-visible:outline-relay [&::-webkit-details-marker]:hidden">
              {copy.turnOffMfa}
              <span className="float-right text-muted group-open:rotate-45" aria-hidden="true">+</span>
            </summary>
            <p className="mt-3 max-w-2xl text-sm leading-6 text-muted">
              {copy.turnOffMfaHelp}
            </p>
            <form onSubmit={(event) => { event.preventDefault(); setDisableDialog(true); }} className="mt-4 grid max-w-md gap-3">
              <Field label={copy.passwordForPasswordSignIn} type="password" autoComplete="current-password" value={disablePassword} onChange={(event) => setDisablePassword(event.target.value)} minLength={6} maxLength={72} />
              <Field label={copy.currentCode} inputMode="numeric" autoComplete="one-time-code" maxLength={6} value={disableCode} onChange={(event) => { setDisableCode(event.target.value.replace(/\D/g, '').slice(0, 6)); setCodeError(false); }} hint={copy.nextCodeHint} error={codeError ? auth.invalidMfaCode : undefined} />
              <Button type="submit" tone="danger" size="small" className="sm:w-fit">{copy.turnOffMfa}</Button>
            </form>
          </details>

          <details className="group py-4">
            <summary className="cursor-pointer list-none font-semibold text-ink focus-visible:outline-2 focus-visible:outline-relay [&::-webkit-details-marker]:hidden">
              {copy.recoveryCodes}
              <span className="float-right text-muted group-open:rotate-45" aria-hidden="true">+</span>
            </summary>
            <div className="mt-4 grid gap-4">
              <p className="max-w-2xl text-sm leading-6 text-muted">
                {copy.recoveryCodesHelp}
              </p>
              <div role="group" aria-label={copy.verificationMethod} className="flex flex-wrap gap-2">
                <Button
                  tone={recoveryVerificationMethod === 'authenticator' ? 'primary' : 'secondary'}
                  size="small"
                  aria-pressed={recoveryVerificationMethod === 'authenticator'}
                  disabled={mfaBusy}
                  onClick={() => {
                    setRecoveryVerificationMethod('authenticator');
                    setRecoveryVerificationValue('');
                    setRecoveryVerificationError(false);
                    clearMfaError();
                  }}
                >
                  {copy.authenticatorCode}
                </Button>
                <Button
                  tone={recoveryVerificationMethod === 'recovery' ? 'primary' : 'secondary'}
                  size="small"
                  aria-pressed={recoveryVerificationMethod === 'recovery'}
                  disabled={mfaBusy}
                  onClick={() => {
                    setRecoveryVerificationMethod('recovery');
                    setRecoveryVerificationValue('');
                    setRecoveryVerificationError(false);
                    clearMfaError();
                  }}
                >
                  {copy.recoveryCode}
                </Button>
              </div>
              <form onSubmit={regenerateRecoveryCodes} noValidate className="grid max-w-md gap-3">
                <Field
                  label={recoveryVerificationMethod === 'authenticator' ? copy.sixDigitAuthenticatorCode : copy.recoveryCode}
                  value={recoveryVerificationValue}
                  onChange={(event) => {
                    setRecoveryVerificationValue(
                      recoveryVerificationMethod === 'authenticator'
                        ? event.target.value.replace(/\D/g, '').slice(0, 6)
                        : event.target.value,
                    );
                    setRecoveryVerificationError(false);
                  }}
                  inputMode={recoveryVerificationMethod === 'authenticator' ? 'numeric' : 'text'}
                  autoComplete={recoveryVerificationMethod === 'authenticator' ? 'one-time-code' : 'off'}
                  maxLength={recoveryVerificationMethod === 'authenticator' ? 6 : 128}
                  autoCapitalize={recoveryVerificationMethod === 'recovery' ? 'characters' : undefined}
                  spellCheck={false}
                  error={recoveryVerificationError ? auth.invalidRecoveryCode : undefined}
                  required
                />
                <Button type="submit" tone="secondary" size="small" className="sm:w-fit" disabled={mfaBusy}>
                  {mfaBusy ? copy.generatingCodes : copy.generateRecoveryCodes}
                </Button>
              </form>
            </div>
          </details>
        </div>
      </section>

      <ConfirmDialog
        open={disableDialog}
        title={copy.turnOffMfaQuestion}
        confirmLabel={copy.turnOffMfaConfirm}
        cancelLabel={copy.cancel}
        busyLabel={copy.checking}
        danger
        busy={mfaBusy}
        onCancel={() => setDisableDialog(false)}
        onConfirm={() => void disableMfa()}
      >
        <p>{copy.turnOffMfaDialog}</p>
      </ConfirmDialog>
      <ConfirmDialog
        open={logoutAllDialog}
        title={copy.signOutAllQuestion}
        confirmLabel={copy.signOutAllSessions}
        cancelLabel={copy.cancel}
        busyLabel={copy.signingOut}
        danger
        busy={sessionBusy}
        onCancel={() => setLogoutAllDialog(false)}
        onConfirm={() => void signOutAllSessions()}
      >
        <p>{copy.signOutAllDialog}</p>
      </ConfirmDialog>
    </AppShell>
  );
};

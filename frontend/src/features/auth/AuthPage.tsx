import { useEffect, useState, type FormEvent } from 'react';
import { AuthLayout } from '../../components/layout/AuthLayout';
import { RouteLink } from '../../components/layout/RouteLink';
import { Button } from '../../components/form/Button';
import { Field } from '../../components/form/Field';
import { Notice } from '../../components/feedback/Notice';
import { apiRequest, getApiBaseUrl } from '../../lib/api/client';
import { ApiError, messageForError, withSafeMessage } from '../../lib/errors/api-error';
import { navigate } from '../../lib/navigation';
import { continueAfterSignIn } from '../../lib/email-change-reauth';
import { MfaChallengeForm } from './MfaChallengeForm';
import { authCopy } from '../../lib/authCopy';
import {
  passwordProblem,
  isValidEmail,
  validateLogin,
  validateRegistration,
} from '../../lib/validation/forms';
import { useSession } from '../../app/providers/SessionProvider';
import { useLanguage } from '../../app/providers/LanguageProvider';
import type { User } from '../../types';

export type AuthView = 'login' | 'register' | 'forgot' | 'reset' | 'verify';

type AuthPageProps = {
  view: AuthView;
  token?: string;
};

type LoginResponse = {
  message: string;
  accessToken?: string;
  user?: User;
  mfaRequired?: boolean;
  challenge?: string;
};

export const AuthPage = ({ view, token = '' }: AuthPageProps) => {
  const session = useSession();
  const { language, t } = useLanguage();
  const copy = authCopy[language];
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState('');
  const [error, setError] = useState<unknown>(null);
  const [email, setEmail] = useState('');
  const [name, setName] = useState('');
  const [password, setPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [challenge, setChallenge] = useState('');
  const [verificationNeeded, setVerificationNeeded] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  useEffect(() => {
    if (view !== 'login') return;
    const params = new URLSearchParams(window.location.search);
    if (params.get('notice') === 'mfa-disabled') {
      setNotice('mfa-disabled');
      navigate('/login', true);
    } else if (params.get('notice') === 'password-changed') {
      setNotice('password-changed');
      navigate('/login', true);
    }
  }, [view]);

  const clearMessages = () => {
    setError(null);
    setNotice('');
    setFieldErrors({});
  };

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    clearMessages();

    if (view === 'login' && !challenge) {
      const errors = validateLogin(email, password);
      setFieldErrors(errors);
      if (Object.values(errors).some(Boolean)) return;
      setBusy(true);
      try {
        const result = await apiRequest<LoginResponse>('/auth/login', {
          method: 'POST',
          auth: false,
          body: { email: email.trim().toLowerCase(), password },
        });
        if (result.mfaRequired && result.challenge) {
          setChallenge(result.challenge);
          setPassword('');
          return;
        }
        if (!result.accessToken || !result.user) {
          setError(new Error('login-incomplete'));
          return;
        }
        session.signIn(result.accessToken, result.user);
        continueAfterSignIn(result.user.id);
      } catch (requestError) {
        if (requestError instanceof ApiError && requestError.status === 403) {
          setVerificationNeeded(true);
          setNotice('verify-email');
        } else if (requestError instanceof ApiError && requestError.status === 401) {
          setError(requestError);
        } else {
          setError(requestError);
        }
      } finally {
        setBusy(false);
      }
      return;
    }

    if (view === 'register') {
      const errors = validateRegistration(name, email, password);
      setFieldErrors(errors);
      if (Object.values(errors).some(Boolean)) return;
      setBusy(true);
      try {
        await apiRequest('/auth/register', {
          method: 'POST',
          auth: false,
          body: {
            ...(name.trim() ? { name: name.trim() } : {}),
            email: email.trim().toLowerCase(),
            password,
          },
        });
        setPassword('');
        setNotice('Your account is ready. Check your inbox for a verification link before signing in.');
        setVerificationNeeded(true);
      } catch (requestError) {
        if (requestError instanceof ApiError && requestError.status === 409) {
          setError(withSafeMessage(requestError, 'An account with this email already exists. Sign in or use a different email.'));
        } else {
          setError(requestError);
        }
      } finally {
        setBusy(false);
      }
      return;
    }

    if (view === 'forgot') {
      if (!isValidEmail(email)) {
        setFieldErrors({ email: 'Enter a valid email address.' });
        return;
      }
      setBusy(true);
      try {
        await apiRequest('/auth/forgot-password', {
          method: 'POST',
          auth: false,
          body: { email: email.trim().toLowerCase() },
        });
        setNotice('If the account exists, a reset link has been sent.');
      } catch (requestError) {
        setError(requestError);
      } finally {
        setBusy(false);
      }
      return;
    }

    if (view === 'reset') {
      const problem = passwordProblem(newPassword);
      setFieldErrors({ password: problem || (newPassword !== confirmPassword ? 'The passwords do not match.' : '') });
      if (problem || newPassword !== confirmPassword || !token) {
        if (!token) setError(new Error('This reset link is missing its token. Request a new password reset link.'));
        return;
      }
      setBusy(true);
      try {
        await apiRequest('/auth/reset-password', {
          method: 'POST',
          auth: false,
          body: { token, newPassword },
        });
        setNewPassword('');
        setConfirmPassword('');
        await session.signOut();
        setNotice('Your password has been reset. You can sign in with the new password.');
      } catch (requestError) {
        if (requestError instanceof ApiError && requestError.status === 400) {
          setError(withSafeMessage(requestError, 'This reset link is invalid or has expired. Request a new one.'));
        } else {
          setError(requestError);
        }
      } finally {
        setBusy(false);
      }
    }
  };

  const resendVerification = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    clearMessages();
    if (!isValidEmail(email)) {
      setFieldErrors({ email: 'Enter a valid email address.' });
      return;
    }
    setBusy(true);
    try {
      await apiRequest('/auth/resend-verification', {
        method: 'POST',
        auth: false,
        body: { email: email.trim().toLowerCase() },
      });
      setNotice('If the account exists and is unverified, a verification message has been sent.');
    } catch (requestError) {
      setError(requestError);
    } finally {
      setBusy(false);
    }
  };

  const googleSignIn = () => {
    setError(null);
    window.location.assign(`${getApiBaseUrl()}/auth/google`);
  };

  const errorMessage = (() => {
    if (view !== 'login') return messageForError(error);
    if (error instanceof Error && error.message === 'login-incomplete') return copy.loginIncompleteError;
    if (!(error instanceof ApiError)) return copy.loginRequestError;
    if (error.status === 401) return copy.loginCredentialsError;
    if (error.status === 429) return copy.tooManyLoginAttempts;
    if (error.status >= 500) return copy.loginServerError;
    return copy.loginRequestError;
  })();
  const loginNoticeMessages: Record<string, string> = {
    'mfa-disabled': copy.mfaDisabledNotice,
    'password-changed': copy.passwordChangedNotice,
    'verify-email': copy.verifyEmailNotice,
  };
  const noticeMessage = view === 'login' ? loginNoticeMessages[notice] ?? notice : notice;

  if (view === 'verify') {
    return <EmailVerificationPage token={token} />;
  }

  if (view === 'login' && challenge) {
    return (
      <MfaChallengeForm
        challenge={challenge}
        onVerified={(result) => {
          session.signIn(result.accessToken, result.user);
          continueAfterSignIn(result.user.id);
        }}
        onCancel={() => {
          setChallenge('');
          setError(null);
        }}
      />
    );
  }

  const headings: Record<AuthView, [string, string]> = {
    login: [copy.loginTitle, copy.loginDescription],
    register: ['Create your account', 'Prepare private instructions for the people you trust.'],
    forgot: ['Reset your password', 'We will send a reset link if an account matches that address.'],
    reset: ['Choose a new password', 'Use at least 6 characters and no more than 72 UTF-8 bytes.'],
    verify: ['Verify your email', 'Confirm the email address connected to your account.'],
  };

  return (
    <AuthLayout heading={headings[view][0]} introduction={headings[view][1]}>
      {noticeMessage && (
        <Notice tone={view === 'login' ? (verificationNeeded ? 'warning' : 'info') : 'success'}>
          {noticeMessage}
        </Notice>
      )}
      {error !== null && (
        <div className="mb-5">
          <Notice
            tone="error"
            title={view === 'login' ? copy.loginErrorTitle : 'Request could not be completed'}
            requestId={error instanceof ApiError ? error.requestId : undefined}
          >
            {errorMessage}
          </Notice>
        </div>
      )}

      {view === 'login' && (
        <>
          <Button tone="secondary" className="w-full" onClick={googleSignIn}>{copy.continueWithGoogle}</Button>
          <div className="my-6 flex items-center gap-3 text-xs text-muted">
            <span className="h-px flex-1 bg-line" />
            <span>{copy.orUseEmail}</span>
            <span className="h-px flex-1 bg-line" />
          </div>
          <form onSubmit={submit} noValidate className="grid gap-5">
            <Field label={copy.emailLabel} type="email" autoComplete="email" value={email} onChange={(event) => setEmail(event.target.value)} maxLength={254} required error={fieldErrors.email && !isValidEmail(email) ? copy.validEmailError : undefined} autoFocus />
            <Field label={copy.passwordLabel} type="password" autoComplete="current-password" value={password} onChange={(event) => setPassword(event.target.value)} minLength={6} maxLength={72} required error={fieldErrors.password && passwordProblem(password) ? (password.length < 6 ? copy.minimumPasswordError : copy.maximumPasswordError) : undefined} />
            <div className="-mt-1 flex justify-end text-sm"><RouteLink href="/forgot-password">{copy.forgotPassword}</RouteLink></div>
            <Button type="submit" disabled={busy}>{busy ? copy.signingIn : t('signIn')}</Button>
          </form>
          {verificationNeeded && (
            <form onSubmit={resendVerification} noValidate className="mt-5 border-l-2 border-seal pl-4">
              <p className="text-sm leading-6 text-muted">{copy.verificationPrompt}</p>
              <Field label={copy.accountEmailLabel} type="email" value={email} onChange={(event) => setEmail(event.target.value)} className="mt-2" error={fieldErrors.email && !isValidEmail(email) ? copy.validEmailError : undefined} />
              <Button type="submit" size="small" tone="quiet" className="mt-2" disabled={busy}>{copy.resendVerification}</Button>
            </form>
          )}
          <p className="mt-7 text-sm text-muted">{copy.newToRelayVault} <RouteLink href="/register">{t('createAccount')}</RouteLink></p>
        </>
      )}

      {view === 'register' && (
        <>
          <form onSubmit={submit} className="grid gap-5">
            <Field label="Name (optional)" name="name" autoComplete="name" value={name} onChange={(event) => setName(event.target.value)} maxLength={80} hint="Optional. Shown in your account." error={fieldErrors.name} />
            <Field label="Email" type="email" autoComplete="email" value={email} onChange={(event) => setEmail(event.target.value)} maxLength={254} required error={fieldErrors.email} autoFocus />
            <Field label="Password" type="password" autoComplete="new-password" value={password} onChange={(event) => setPassword(event.target.value)} minLength={6} maxLength={72} required hint="At least 6 characters; up to 72 UTF-8 bytes." error={fieldErrors.password} />
            <Button type="submit" disabled={busy}>{busy ? 'Creating account…' : 'Create account'}</Button>
          </form>
          <p className="mt-3 text-xs leading-5 text-muted">
            By creating an account, you agree to the <RouteLink href="/terms">Terms of Service</RouteLink> and acknowledge the <RouteLink href="/privacy">Privacy Policy</RouteLink>.
          </p>
          {verificationNeeded && (
            <form onSubmit={resendVerification} className="mt-6 border-t border-line pt-5">
              <p className="mb-3 text-sm leading-6 text-muted">If the verification message did not arrive, send another one.</p>
              <Field label="Account email" type="email" value={email} onChange={(event) => setEmail(event.target.value)} error={fieldErrors.email} />
              <Button type="submit" tone="secondary" size="small" className="mt-3" disabled={busy}>Resend verification</Button>
            </form>
          )}
          <p className="mt-7 text-sm text-muted">Already have an account? <RouteLink href="/login">Sign in</RouteLink></p>
        </>
      )}

      {view === 'forgot' && (
        <form onSubmit={submit} className="grid gap-5">
          <Field label="Email" type="email" autoComplete="email" value={email} onChange={(event) => setEmail(event.target.value)} maxLength={254} required error={fieldErrors.email} autoFocus />
          <Button type="submit" disabled={busy}>{busy ? 'Sending request…' : 'Send reset link'}</Button>
          <p className="text-sm text-muted"><RouteLink href="/login">Return to sign-in</RouteLink></p>
        </form>
      )}

      {view === 'reset' && (
        <form onSubmit={submit} className="grid gap-5">
          {!token && <Notice tone="warning">This link is missing its token. Request a fresh reset link.</Notice>}
          <Field label="New password" type="password" autoComplete="new-password" value={newPassword} onChange={(event) => setNewPassword(event.target.value)} minLength={6} maxLength={72} required error={fieldErrors.password} autoFocus />
          <Field label="Confirm new password" type="password" autoComplete="new-password" value={confirmPassword} onChange={(event) => setConfirmPassword(event.target.value)} minLength={6} maxLength={72} required />
          <Button type="submit" disabled={busy || !token}>{busy ? 'Updating password…' : 'Reset password'}</Button>
          <p className="text-sm text-muted"><RouteLink href="/login">Return to sign-in</RouteLink></p>
        </form>
      )}
    </AuthLayout>
  );
};

const EmailVerificationPage = ({ token }: { token: string }) => {
  const [verificationToken] = useState(token);
  const [state, setState] = useState<'ready' | 'submitting' | 'success' | 'error'>(verificationToken ? 'ready' : 'error');
  const [error, setError] = useState<ApiError | null>(null);
  useEffect(() => {
    if (verificationToken && window.location.search) {
      window.history.replaceState(window.history.state, '', window.location.pathname);
    }
  }, [verificationToken]);

  const verifyEmail = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!verificationToken || state === 'submitting') return;
    setState('submitting');
    setError(null);
    try {
      await apiRequest('/auth/verify-email', {
        method: 'POST',
        auth: false,
        refreshOnUnauthorized: false,
        noStore: true,
        body: { token: verificationToken },
      });
      setState('success');
    } catch (requestError) {
      setError(requestError instanceof ApiError ? requestError : null);
      setState('error');
    }
  };

  return (
    <AuthLayout
      heading={state === 'success' ? 'Email verified' : state === 'error' ? 'This link did not work' : 'Confirm your email'}
      introduction={
        state === 'success'
          ? 'Your email is confirmed. You can sign in and prepare instructions.'
          : state === 'error'
            ? 'The link may be invalid, expired, or already used. Sign in to request another one if your email is not verified.'
            : 'Confirm that you can receive messages at this address. This link expires after 24 hours.'
      }
    >
      {state === 'success' ? (
        <Button onClick={() => navigate('/login')}>Go to sign-in</Button>
      ) : state === 'error' ? (
        <div className="grid gap-4">
          <Notice tone="warning" requestId={error?.requestId}>If you can already sign in, your email is verified. Otherwise, request another verification message from the sign-in page.</Notice>
          <Button onClick={() => navigate('/login')}>Go to sign-in</Button>
        </div>
      ) : (
        <form onSubmit={verifyEmail} className="grid gap-4">
          {state === 'submitting' && <p className="text-sm text-muted" role="status">Verifying your email…</p>}
          <Button type="submit" disabled={state === 'submitting'}>{state === 'submitting' ? 'Verifying…' : 'Verify email'}</Button>
        </form>
      )}
    </AuthLayout>
  );
};

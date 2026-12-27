import { useState, type FormEvent } from 'react';
import { AuthLayout } from '../../components/layout/AuthLayout';
import { Button } from '../../components/form/Button';
import { Field } from '../../components/form/Field';
import { Notice } from '../../components/feedback/Notice';
import { ApiError } from '../../lib/errors/api-error';
import { apiRequest } from '../../lib/api/client';
import { validateMfaCode, validateRecoveryCode } from '../../lib/validation/forms';
import { authCopy } from '../../lib/authCopy';
import { useLanguage } from '../../app/providers/LanguageProvider';
import type { User } from '../../types';

type MfaLoginResponse = {
  accessToken?: string;
  user?: User;
};

type Props = {
  challenge: string;
  onVerified: (result: { accessToken: string; user: User }) => void;
  onCancel: () => void;
};

export const MfaChallengeForm = ({ challenge, onVerified, onCancel }: Props) => {
  const { language } = useLanguage();
  const copy = authCopy[language];
  const [mode, setMode] = useState<'totp' | 'recovery'>('totp');
  const [value, setValue] = useState('');
  const [fieldError, setFieldError] = useState(false);
  const [error, setError] = useState<unknown>(null);
  const [busy, setBusy] = useState(false);

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);
    const validation = mode === 'totp' ? validateMfaCode(value) : validateRecoveryCode(value);
    setFieldError(Boolean(validation));
    if (validation) return;

    setBusy(true);
    try {
      const result = await apiRequest<MfaLoginResponse>('/auth/mfa/verify', {
        method: 'POST',
        auth: false,
        refreshOnUnauthorized: false,
        body: mode === 'totp'
          ? { challenge, code: value }
          : { challenge, recoveryCode: value.trim() },
      });
      if (!result.accessToken || !result.user) throw new Error('login-incomplete');
      onVerified({ accessToken: result.accessToken, user: result.user });
    } catch (requestError) {
      setError(requestError);
    } finally {
      setBusy(false);
    }
  };

  const errorMessage = (() => {
    if (error instanceof ApiError) {
      if (error.status === 429) return copy.tooManyMfaAttempts;
      if (error.status >= 500) return copy.loginServerError;
      return copy.invalidMfaChallenge;
    }
    if (error instanceof Error && error.message === 'login-incomplete') {
      return copy.loginIncompleteError;
    }
    return copy.loginRequestError;
  })();

  const changeMode = () => {
    setMode(mode === 'totp' ? 'recovery' : 'totp');
    setValue('');
    setFieldError(false);
    setError(null);
  };

  return (
    <AuthLayout
      heading={copy.mfaTitle}
      introduction={copy.mfaDescription}
    >
      {error !== null && (
        <Notice tone="error" title={copy.loginErrorTitle} requestId={error instanceof ApiError ? error.requestId : undefined}>
          {errorMessage}
        </Notice>
      )}
      <form onSubmit={submit} className="mt-6 grid gap-5">
        {mode === 'totp' ? (
          <Field
            label={copy.sixDigitCodeLabel}
            value={value}
            onChange={(event) => setValue(event.target.value.replace(/\D/g, '').slice(0, 6))}
            inputMode="numeric"
            autoComplete="one-time-code"
            maxLength={6}
            error={fieldError && validateMfaCode(value) ? copy.invalidMfaCode : undefined}
            autoFocus
          />
        ) : (
          <Field
            label={copy.recoveryCodeLabel}
            value={value}
            onChange={(event) => setValue(event.target.value)}
            autoComplete="off"
            error={fieldError && validateRecoveryCode(value) ? copy.invalidRecoveryCode : undefined}
            autoFocus
          />
        )}
        <Button type="submit" disabled={busy}>{busy ? copy.checkingCode : copy.verifyAndSignIn}</Button>
      </form>
      <Button
        tone="quiet"
        size="small"
        className="mt-5 px-0 text-relay-deep underline underline-offset-4"
        onClick={changeMode}
        disabled={busy}
      >
        {mode === 'totp' ? copy.useRecoveryCode : copy.useAuthenticatorCode}
      </Button>
      <p className="mt-7 text-sm text-muted">
        <Button tone="quiet" size="small" className="px-0 text-relay-deep underline underline-offset-4" onClick={onCancel}>
          {copy.returnToSignIn}
        </Button>
      </p>
    </AuthLayout>
  );
};

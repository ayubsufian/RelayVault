import { useState, type FormEvent } from 'react';
import { AuthLayout } from '../../components/layout/AuthLayout';
import { Button } from '../../components/form/Button';
import { Field } from '../../components/form/Field';
import { Notice } from '../../components/feedback/Notice';
import { ApiError, messageForError, withSafeMessage } from '../../lib/errors/api-error';
import { apiRequest } from '../../lib/api/client';
import { validateMfaCode, validateRecoveryCode } from '../../lib/validation/forms';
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
  const [mode, setMode] = useState<'totp' | 'recovery'>('totp');
  const [value, setValue] = useState('');
  const [fieldError, setFieldError] = useState('');
  const [error, setError] = useState<unknown>(null);
  const [busy, setBusy] = useState(false);

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);
    const validation = mode === 'totp' ? validateMfaCode(value) : validateRecoveryCode(value);
    setFieldError(validation);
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
      if (!result.accessToken || !result.user) throw new Error('Sign-in could not be completed. Try again.');
      onVerified({ accessToken: result.accessToken, user: result.user });
    } catch (requestError) {
      if (requestError instanceof ApiError && requestError.status === 429) {
        setError(withSafeMessage(requestError, 'There have been too many verification attempts. Try again later.'));
      } else if (requestError instanceof ApiError && requestError.status === 401) {
        setError(withSafeMessage(requestError, 'The code was not accepted, or this verification challenge has expired. Start sign-in again for a fresh challenge.'));
      } else {
        setError(requestError);
      }
    } finally {
      setBusy(false);
    }
  };

  const changeMode = () => {
    setMode(mode === 'totp' ? 'recovery' : 'totp');
    setValue('');
    setFieldError('');
    setError(null);
  };

  return (
    <AuthLayout
      heading="Verify it’s you"
      introduction="Enter a code from your authenticator app or use one recovery code."
    >
      {error !== null && (
        <Notice tone="error" title="Sign-in could not continue" requestId={error instanceof ApiError ? error.requestId : undefined}>
          {messageForError(error)}
        </Notice>
      )}
      <form onSubmit={submit} className="mt-6 grid gap-5">
        {mode === 'totp' ? (
          <Field
            label="6-digit code"
            value={value}
            onChange={(event) => setValue(event.target.value.replace(/\D/g, '').slice(0, 6))}
            inputMode="numeric"
            autoComplete="one-time-code"
            maxLength={6}
            error={fieldError}
            autoFocus
          />
        ) : (
          <Field
            label="Recovery code"
            value={value}
            onChange={(event) => setValue(event.target.value)}
            autoComplete="off"
            error={fieldError}
            autoFocus
          />
        )}
        <Button type="submit" disabled={busy}>{busy ? 'Checking code…' : 'Verify and sign in'}</Button>
      </form>
      <Button
        tone="quiet"
        size="small"
        className="mt-5 px-0 text-relay-deep underline underline-offset-4"
        onClick={changeMode}
        disabled={busy}
      >
        {mode === 'totp' ? 'Use a recovery code' : 'Use an authenticator code'}
      </Button>
      <p className="mt-7 text-sm text-muted">
        <Button tone="quiet" size="small" className="px-0 text-relay-deep underline underline-offset-4" onClick={onCancel}>
          Return to sign-in
        </Button>
      </p>
    </AuthLayout>
  );
};

import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { AuthLayout } from '../components/layout/AuthLayout';
import { Button } from '../components/form/Button';
import { MfaChallengeForm } from '../features/auth/MfaChallengeForm';
import { apiRequest } from '../lib/api/client';
import { navigate } from '../lib/navigation';
import { continueAfterSignIn } from '../lib/email-change-reauth';
import { useSession } from '../app/providers/SessionProvider';
import type { User } from '../types';

type ExchangeResponse = {
  message: string;
  accessToken?: string;
  user?: User;
  mfaRequired?: boolean;
  challenge?: string;
};

type GoogleLoginFailure = 'email-conflict' | 'error';

export const GoogleLoginCallbackPage = ({
  code,
  error,
}: {
  code: string;
  error: string;
}) => {
  const session = useSession();
  const callbackCode = useRef(code).current;
  const callbackError = useRef(error).current;
  const started = useRef(false);
  const [failure, setFailure] = useState<GoogleLoginFailure | null>(null);
  const [mfaChallenge, setMfaChallenge] = useState('');

  useLayoutEffect(() => {
    // Remove the one-time code from the address bar and current history entry before paint.
    window.history.replaceState({}, document.title, window.location.pathname);
  }, []);

  useEffect(() => {
    // Let the session provider's initial cookie check finish before exchanging the code.
    // Otherwise a late 401 refresh response could clear the freshly established session.
    if (session.status === 'loading' || started.current) return;
    started.current = true;

    const fail = (status: GoogleLoginFailure) => {
      setFailure(status);
    };

    if (callbackError) {
      fail(callbackError === 'email-conflict' ? 'email-conflict' : 'error');
      return;
    }

    if (!callbackCode) {
      fail('error');
      return;
    }

    void apiRequest<ExchangeResponse>('/auth/google/exchange', {
      method: 'POST',
      auth: false,
      refreshOnUnauthorized: false,
      body: { code: callbackCode },
    }).then((result) => {
      if (result.mfaRequired) {
        if (!result.challenge) throw new Error('MFA verification could not be started');
        setMfaChallenge(result.challenge);
        return;
      }
      if (!result.accessToken || !result.user) throw new Error('Invalid Google sign-in response');
      session.signIn(result.accessToken, result.user);
      continueAfterSignIn(result.user.id);
    }).catch(() => fail('error'));
  }, [callbackCode, callbackError, session.status]);

  if (mfaChallenge) {
    return (
      <MfaChallengeForm
        challenge={mfaChallenge}
        onVerified={(result) => {
          session.signIn(result.accessToken, result.user);
          continueAfterSignIn(result.user.id);
        }}
        onCancel={() => navigate('/login', true)}
      />
    );
  }

  const isConflict = failure === 'email-conflict';

  return (
    <AuthLayout
      heading={failure ? (isConflict ? 'Account already exists' : 'Google sign-in failed') : 'Completing Google sign-in'}
      introduction={failure
        ? isConflict
          ? 'An account already uses this email. Sign in to that account, then connect Google from your account settings.'
          : 'The sign-in could not be completed. Return to RelayVault and try again.'
        : 'Securely completing your sign-in…'}
    >
      {failure && <Button onClick={() => navigate('/login', true)}>Return to sign-in</Button>}
    </AuthLayout>
  );
};

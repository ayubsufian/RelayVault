import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { AuthLayout } from '../components/layout/AuthLayout';
import { Button } from '../components/form/Button';
import { apiRequest } from '../lib/api/client';
import { navigate } from '../lib/navigation';
import { useSession } from '../app/providers/SessionProvider';
import type { User } from '../types';

type ExchangeResponse = {
  message: string;
  accessToken: string;
  user: User;
};

type GoogleLoginStatus = 'success' | 'email-conflict' | 'error';

const messageParent = (status: Exclude<GoogleLoginStatus, 'success'>) => {
  if (window.opener && !window.opener.closed) {
    window.opener.postMessage(
      { type: 'relayvault-google-login', status },
      window.location.origin,
    );
    window.setTimeout(() => window.close(), 300);
    return true;
  }
  return false;
};

export const GoogleLoginCallbackPage = ({
  code,
  error,
}: {
  code: string;
  error: string;
}) => {
  const session = useSession();
  const started = useRef(false);
  const [failure, setFailure] = useState<GoogleLoginStatus | null>(null);

  useLayoutEffect(() => {
    // Remove the one-time code from the address bar and current history entry before paint.
    window.history.replaceState({}, document.title, window.location.pathname);
  }, []);

  useEffect(() => {
    if (started.current) return;
    started.current = true;

    const fail = (status: GoogleLoginStatus) => {
      if (!messageParent(status)) setFailure(status);
    };

    if (error) {
      fail(error === 'email-conflict' ? 'email-conflict' : 'error');
      return;
    }

    if (!code) {
      fail('error');
      return;
    }

    void apiRequest<ExchangeResponse>('/auth/google/exchange', {
      method: 'POST',
      auth: false,
      refreshOnUnauthorized: false,
      body: { code },
    }).then((result) => {
      if (!result.accessToken || !result.user) throw new Error('Invalid Google sign-in response');
      session.signIn(result.accessToken, result.user);

      if (window.opener && !window.opener.closed) {
        window.opener.postMessage(
          { type: 'relayvault-google-login', status: 'success' },
          window.location.origin,
        );
        window.setTimeout(() => window.close(), 300);
      } else {
        navigate('/app', true);
      }
    }).catch(() => fail('error'));
  }, [code, error]);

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

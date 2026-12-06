import { useEffect, useRef, useState, type FormEvent } from 'react';
import { AuthLayout } from '../components/layout/AuthLayout';
import { Button } from '../components/form/Button';
import { Notice } from '../components/feedback/Notice';
import { apiRequest } from '../lib/api/client';
import { ApiError, messageForError } from '../lib/errors/api-error';
import { navigate } from '../lib/navigation';
import { useSession } from '../app/providers/SessionProvider';

type ConfirmationState = 'ready' | 'submitting' | 'success' | 'error';

export const ConfirmEmailChangePage = ({ token }: { token: string }) => {
  const session = useSession();
  const [confirmationToken] = useState(token);
  const [state, setState] = useState<ConfirmationState>(token ? 'ready' : 'error');
  const [error, setError] = useState<ApiError | null>(null);
  const [confirmedUserId, setConfirmedUserId] = useState<string | null>(null);
  const [needsSignIn, setNeedsSignIn] = useState(false);
  const [sessionResolved, setSessionResolved] = useState(false);
  const signOutStarted = useRef(false);
  const emailAlreadyInUse = error?.code === 'EMAIL_CHANGE_CONFLICT';

  useEffect(() => {
    if (confirmationToken && window.location.search) {
      window.history.replaceState(window.history.state, '', window.location.pathname);
    }
  }, [confirmationToken]);

  useEffect(() => {
    if (state !== 'success' || !confirmedUserId || session.status === 'loading') return;
    const isChangedAccount = session.user?.id === confirmedUserId;
    setNeedsSignIn(isChangedAccount || session.status === 'anonymous');
    if (isChangedAccount && !signOutStarted.current) {
      signOutStarted.current = true;
      void session.signOut().finally(() => setSessionResolved(true));
      return;
    }
    setSessionResolved(true);
  }, [confirmedUserId, session.signOut, session.status, session.user?.id, state]);

  const confirmEmailChange = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!confirmationToken || state === 'submitting') return;
    setState('submitting');
    setError(null);
    try {
      const result = await apiRequest<{ userId: string }>('/auth/email-change/confirm', {
        method: 'POST',
        auth: false,
        refreshOnUnauthorized: false,
        noStore: true,
        body: { token: confirmationToken },
      });
      setConfirmedUserId(result.userId);
      setState('success');
    } catch (requestError) {
      setError(requestError instanceof ApiError ? requestError : null);
      setState('error');
    }
  };

  return (
    <AuthLayout
      heading={state === 'success' ? 'Email address updated' : state === 'error' ? emailAlreadyInUse ? 'Email address is already in use' : 'Email change could not be confirmed' : 'Confirm your new email'}
      introduction={
        state === 'success'
        ? 'Your RelayVault sign-in email has changed. Any Google account linked to RelayVault remains connected.'
          : state === 'error'
            ? emailAlreadyInUse
              ? 'This address is linked to another RelayVault account. Start a new email change from your account settings.'
              : 'This link may be invalid, expired, or already used. Request a new confirmation link from your account settings.'
            : 'Confirm this address to change the email you use to sign in. Your current email stays active until you confirm.'
      }
    >
      {state === 'success' ? (
        <Button disabled={!sessionResolved} onClick={() => navigate(needsSignIn ? '/login' : '/app', true)}>
          {!sessionResolved ? 'Finishing…' : needsSignIn ? 'Go to sign-in' : 'Return to RelayVault'}
        </Button>
      ) : state === 'error' ? (
        <div className="grid gap-4">
          {error && <Notice tone="error" title={emailAlreadyInUse ? 'That email address is already in use' : 'The confirmation link did not work'} requestId={error.requestId}>{messageForError(error)}</Notice>}
          {!confirmationToken && <Notice tone="warning">This link is missing its confirmation token.</Notice>}
          <Button onClick={() => navigate('/login', true)}>Go to sign-in</Button>
        </div>
      ) : (
        <form onSubmit={confirmEmailChange} className="grid gap-4">
          {state === 'submitting' && <p className="text-sm text-muted" role="status">Confirming your new email…</p>}
          <Button type="submit" disabled={state === 'submitting'}>{state === 'submitting' ? 'Confirming…' : 'Confirm email change'}</Button>
        </form>
      )}
    </AuthLayout>
  );
};

import { useEffect, useState } from 'react';
import { Button } from '../components/form/Button';
import { AuthLayout } from '../components/layout/AuthLayout';
import { navigate } from '../lib/navigation';

type LinkStatus = 'success' | 'already-linked' | 'error';

export const GoogleLinkResultPage = ({ status }: { status: string }) => {
  const [closed, setClosed] = useState(false);
  const normalized: LinkStatus = status === 'success' || status === 'already-linked' ? status : 'error';

  useEffect(() => {
    window.opener?.postMessage({ type: 'relayvault-google-link', status: normalized }, window.location.origin);
    const timer = window.setTimeout(() => {
      if (window.opener && !window.opener.closed) {
        window.close();
      } else {
        setClosed(true);
      }
    }, 250);
    return () => window.clearTimeout(timer);
  }, [normalized]);

  const heading = normalized === 'success' ? 'Google connected' : normalized === 'already-linked' ? 'Google account already linked' : 'Google could not be connected';
  const description = normalized === 'success'
    ? 'You can close this window and return to your account.'
    : normalized === 'already-linked'
      ? 'That Google account is connected to another RelayVault account.'
      : 'The connection could not be completed. Return to your account and try again.';

  return (
    <AuthLayout heading={heading} introduction={description}>
      {closed && <Button onClick={() => navigate('/app/account')}>Return to account</Button>}
    </AuthLayout>
  );
};

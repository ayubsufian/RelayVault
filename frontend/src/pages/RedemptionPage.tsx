import { useEffect, useRef, useState } from 'react';
import { AuthLayout } from '../components/layout/AuthLayout';
import { Button } from '../components/form/Button';
import { Notice } from '../components/feedback/Notice';
import { LoadingState } from '../components/feedback/LoadingState';
import { apiRequest } from '../lib/api/client';
import { ApiError } from '../lib/errors/api-error';
import { navigate } from '../lib/navigation';
import type { RedeemedHandoff } from '../types';

type RedemptionState = 'ready' | 'loading' | 'success' | 'invalid' | 'unavailable' | 'open-error' | 'network-error';

const friendlyDate = (value: string) => {
  const date = new Date(value);
  return Number.isFinite(date.getTime())
    ? new Intl.DateTimeFormat(undefined, { dateStyle: 'long', timeStyle: 'short' }).format(date)
    : 'its stated expiry';
};

export const RedemptionPage = ({ token }: { token: string }) => {
  const [state, setState] = useState<RedemptionState>('ready');
  const [handoff, setHandoff] = useState<RedeemedHandoff | null>(null);
  const [error, setError] = useState<ApiError | null>(null);
  const sensitiveRef = useRef<RedeemedHandoff | null>(null);
  const requestGeneration = useRef(0);

  useEffect(() => {
    requestGeneration.current += 1;
    setState('ready');
    setHandoff(null);
    setError(null);
    sensitiveRef.current = null;
    const redactPage = () => {
      requestGeneration.current += 1;
      if (sensitiveRef.current) sensitiveRef.current.instructions = '';
      sensitiveRef.current = null;
      setHandoff(null);
      setState('unavailable');
    };
    window.addEventListener('pagehide', redactPage);
    return () => {
      window.removeEventListener('pagehide', redactPage);
      requestGeneration.current += 1;
      if (sensitiveRef.current) sensitiveRef.current.instructions = '';
      sensitiveRef.current = null;
    };
  }, [token]);

  const openHandoff = async () => {
    const operation = ++requestGeneration.current;
    setState('loading');
    setError(null);
    if (token.length < 40) {
      setState('invalid');
      return;
    }
    try {
      const response = await apiRequest<{ handoff: RedeemedHandoff }>(
        '/handoffs/redeem/' + encodeURIComponent(token),
        {
          method: 'POST',
          auth: false,
          refreshOnUnauthorized: false,
          noStore: true,
        },
      );
      if (operation !== requestGeneration.current) {
        response.handoff.instructions = '';
        return;
      }
      sensitiveRef.current = response.handoff;
      setHandoff(response.handoff);
      setState('success');
    } catch (requestError) {
      if (operation !== requestGeneration.current) return;
      const normalized = requestError instanceof ApiError ? requestError : null;
      setError(normalized);
      if (normalized?.code === 'HANDOFF_DECRYPTION_FAILED') setState('open-error');
      else if (normalized?.code === 'HANDOFF_UNAVAILABLE' || normalized?.status === 410) setState('unavailable');
      else if (normalized?.status === 400 || normalized?.status === 404) setState('invalid');
      else setState('network-error');
    }
  };

  if (state === 'loading') {
    return (
      <AuthLayout heading="Opening the handoff" introduction="RelayVault is checking the link and preparing the instructions.">
        <LoadingState label="Opening once" />
      </AuthLayout>
    );
  }

  if (state === 'success' && handoff) {
    return (
      <main className="min-h-screen bg-paper px-4 py-8 sm:px-8 sm:py-12">
        <article className="mx-auto max-w-3xl border border-line bg-white p-5 sm:p-9">
          <div className="flex items-center gap-3 border-b border-line pb-5">
            <p className="text-sm font-semibold text-relay">RelayVault</p>
            <span className="h-4 w-px bg-line" aria-hidden="true" />
            <p className="text-sm text-muted">Opened once</p>
          </div>
          <h1 className="mt-7 break-words font-display text-3xl leading-tight tracking-tight text-ink sm:text-4xl">{handoff.title}</h1>
          <p className="mt-3 text-sm leading-6 text-muted">This handoff has been opened. Its link cannot be used again.</p>
          <section aria-labelledby="instructions-heading" className="mt-7 border-l-4 border-seal bg-seal-pale px-4 py-5 sm:px-6">
            <h2 id="instructions-heading" className="mb-3 text-sm font-semibold text-ink">Instructions</h2>
            <div className="max-h-[60vh] overflow-auto whitespace-pre-wrap break-words text-base leading-7 text-ink">
              {handoff.instructions}
            </div>
          </section>
          <dl className="mt-6 grid gap-2 border-t border-line pt-4 text-sm sm:grid-cols-2">
            <div>
              <dt className="text-muted">Expires</dt>
              <dd className="mt-1 text-ink">{friendlyDate(handoff.expiresAt)}</dd>
            </div>
            <div>
              <dt className="text-muted">Opened</dt>
              <dd className="mt-1 text-ink">{friendlyDate(handoff.viewedAt)}</dd>
            </div>
          </dl>
          <div className="mt-6 flex flex-wrap gap-3">
            <Button tone="quiet" onClick={() => navigate('/')}>Close handoff</Button>
          </div>
        </article>
      </main>
    );
  }

  const title =
    state === 'invalid'
      ? 'This link is invalid'
      : state === 'unavailable'
        ? 'This handoff is unavailable'
        : state === 'open-error'
          ? 'The instructions could not be opened'
          : 'Open a handoff';

  return (
    <AuthLayout
      heading={title}
      introduction={
        state === 'ready'
          ? 'The person who shared this handoff chose you to receive it.'
          : state === 'invalid'
            ? 'Check that you have the complete opening link. Ask the sender to share a new one if this link is incomplete.'
            : state === 'unavailable'
              ? 'The link may have expired, been revoked, or already been opened. Contact the sender if you still need the instructions.'
              : state === 'open-error'
                ? 'The handoff was redeemed, but RelayVault could not prepare the instructions. Contact the sender for help.'
                : 'Check your connection and try again. If the problem continues, contact the sender.'
      }
    >
      {state === 'ready' && (
        <>
          <Notice tone="warning" title="Opening uses the link once">
            The sender chose an expiry for this link. It will stop working at that time. The instructions will appear here, and the link cannot be used again.
          </Notice>
          <Button className="mt-6 w-full" onClick={() => void openHandoff()}>Open handoff</Button>
        </>
      )}
      {state !== 'ready' && (
        <>
          <Notice
            tone={state === 'open-error' ? 'error' : 'warning'}
            title={title}
            requestId={error?.requestId}
          >
            {state === 'unavailable'
              ? 'An unavailable link can no longer be opened. The API does not return which of these states caused it.'
              : state === 'open-error'
                ? 'The one-time opening was used, but the instructions could not be decrypted.'
                : state === 'invalid'
                  ? 'No instructions have been shown. Ask the sender to check the link.'
                  : error?.message || 'RelayVault could not reach the service.'}
          </Notice>
          {state === 'network-error' && <Button className="mt-5" onClick={() => void openHandoff()}>Try again</Button>}
          <Button tone="quiet" className="mt-5" onClick={() => navigate('/')}>Close</Button>
        </>
      )}
    </AuthLayout>
  );
};

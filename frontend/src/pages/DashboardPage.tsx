import { useCallback, useEffect, useState } from 'react';
import { AppShell } from '../components/layout/AppShell';
import { PageHeading } from '../components/layout/PageHeading';
import { Button } from '../components/form/Button';
import { Notice } from '../components/feedback/Notice';
import { LoadingState } from '../components/feedback/LoadingState';
import { HandoffList } from '../components/handoff/HandoffList';
import { SealMark } from '../components/handoff/SealMark';
import { ApiError, messageForError } from '../lib/errors/api-error';
import { apiRequest } from '../lib/api/client';
import { navigate } from '../lib/navigation';
import type { Handoff } from '../types';

type LoadState = 'loading' | 'ready' | 'error';

export const EmptyDashboardState = () => (
  <section className="grid min-h-[360px] place-items-center border border-dashed border-line bg-white px-5 py-12 text-center">
    <div className="max-w-md">
      <div className="mx-auto grid h-16 w-16 place-items-center rounded-panel border border-seal/60 bg-seal-pale">
        <SealMark />
      </div>
      <h2 className="mt-6 font-display text-2xl text-ink">Nothing prepared yet</h2>
      <p className="mt-2 text-sm leading-6 text-muted">
        Write the instructions someone may need, choose the recipients, and set a time for the handoff to expire.
      </p>
      <Button className="mt-6" onClick={() => navigate('/app/handoffs/new')}>Create handoff</Button>
    </div>
  </section>
);

export const DashboardPage = () => {
  const [handoffs, setHandoffs] = useState<Handoff[]>([]);
  const [state, setState] = useState<LoadState>('loading');
  const [error, setError] = useState<unknown>(null);

  const load = useCallback(async () => {
    setState('loading');
    setError(null);
    try {
      const response = await apiRequest<{ handoffs: Handoff[] }>('/handoffs', { auth: true });
      setHandoffs(response.handoffs);
      setState('ready');
    } catch (requestError) {
      setError(requestError);
      setState('error');
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  return (
    <AppShell>
      <PageHeading
        title="Your handoffs"
        description="A sealed note goes to chosen people and opens once, before its expiry."
        action={state === 'ready' && handoffs.length > 0 ? (
          <Button onClick={() => navigate('/app/handoffs/new')}>Create handoff</Button>
        ) : undefined}
      />
      {state === 'loading' && <LoadingState label="Loading your handoffs" />}
      {state === 'error' && (
        <div className="grid justify-items-start gap-4">
          <Notice
            tone="error"
            title="Your handoffs could not be loaded"
            requestId={error instanceof ApiError ? error.requestId : undefined}
          >
            {messageForError(error, 'Check your connection and try again.')}
          </Notice>
          <Button tone="secondary" onClick={() => void load()}>Try again</Button>
        </div>
      )}
      {state === 'ready' && handoffs.length === 0 && (
        <EmptyDashboardState />
      )}
      {state === 'ready' && handoffs.length > 0 && (
        <>
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2 text-xs text-muted">
            <p>{handoffs.length} {handoffs.length === 1 ? 'handoff' : 'handoffs'}</p>
            <p>Instructions stay sealed on this screen.</p>
          </div>
          <HandoffList handoffs={handoffs} />
        </>
      )}
    </AppShell>
  );
};

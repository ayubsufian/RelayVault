import { useEffect, useState } from 'react';
import { AppShell } from '../components/layout/AppShell';
import { PageHeading } from '../components/layout/PageHeading';
import { Button } from '../components/form/Button';
import { Notice } from '../components/feedback/Notice';
import { LoadingState } from '../components/feedback/LoadingState';
import { HandoffEditor } from '../features/handoffs/HandoffEditor';
import { SafetyCheckInManager } from './SafetyInstructions';
import { apiRequest } from '../lib/api/client';
import { ApiError, messageForError } from '../lib/errors/api-error';
import type { Handoff } from '../types';

export const HandoffEditorPage = ({
  mode,
  id,
  kind,
}: {
  mode: 'create' | 'edit';
  id?: string;
  kind?: 'share' | 'check-in';
}) => {
  const [handoff, setHandoff] = useState<Handoff | null>(null);
  const [selectedKind, setSelectedKind] = useState<'share' | 'check-in' | null>(kind || null);
  const [formStarted, setFormStarted] = useState(Boolean(kind));
  const [loading, setLoading] = useState(mode === 'edit');
  const [error, setError] = useState<unknown>(null);

  useEffect(() => {
    setSelectedKind(kind || null);
    setFormStarted(Boolean(kind));
  }, [kind]);

  useEffect(() => {
    if (mode !== 'edit' || !id) return;
    let alive = true;
    void apiRequest<{ handoff: Handoff }>('/handoffs/' + id, { auth: true })
      .then((response) => {
        if (alive) {
          if (response.handoff.status !== 'draft') {
            setError(new Error('Only a private draft can be edited. Its current state is ' + response.handoff.status + '.'));
          } else {
            setHandoff(response.handoff);
          }
          setLoading(false);
        }
      })
      .catch((requestError) => {
        if (alive) {
          setError(requestError);
          setLoading(false);
        }
      });
    return () => { alive = false; };
  }, [mode, id]);

  const pageTitle = mode === 'edit'
    ? 'Edit instructions draft'
    : formStarted && selectedKind === 'check-in'
      ? 'Scheduled instructions'
      : 'Create instructions';
  const pageDescription = mode === 'edit'
    ? 'Update the details while these instructions are still a private draft.'
    : !formStarted
      ? 'Choose when these instructions should become available.'
      : selectedKind === 'check-in'
        ? 'Set or update a recurring check-in and delayed release for confirmed contacts.'
        : 'Prepare a private draft to share directly with selected recipients.';

  return (
    <AppShell>
      <PageHeading
        title={pageTitle}
        description={pageDescription}
      />
      {mode === 'create' && !formStarted && <fieldset className="mt-6 grid gap-3 sm:grid-cols-2">
        <legend className="mb-2 text-sm font-semibold text-ink">How should people receive these instructions?</legend>
        <label className={'flex min-h-24 cursor-pointer gap-3 border p-4 focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-relay ' + (selectedKind === 'share' ? 'border-relay bg-relay-pale/50' : 'border-line bg-white')}>
          <input type="radio" name="instruction-delivery" value="share" checked={selectedKind === 'share'} onChange={() => setSelectedKind('share')} className="mt-1 h-4 w-4 accent-relay" />
          <span>
            <span className="block text-sm font-semibold text-ink">Share directly</span>
            <span className="mt-1 block text-sm leading-5 text-muted">Choose recipients and share when you are ready.</span>
          </span>
        </label>
        <label className={'flex min-h-24 cursor-pointer gap-3 border p-4 focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-relay ' + (selectedKind === 'check-in' ? 'border-relay bg-relay-pale/50' : 'border-line bg-white')}>
          <input type="radio" name="instruction-delivery" value="check-in" checked={selectedKind === 'check-in'} onChange={() => setSelectedKind('check-in')} className="mt-1 h-4 w-4 accent-relay" />
          <span>
            <span className="block text-sm font-semibold text-ink">After a missed check-in</span>
            <span className="mt-1 block text-sm leading-5 text-muted">Set a schedule, reminders, and a grace period first.</span>
          </span>
        </label>
      </fieldset>}
      {mode === 'create' && !formStarted && <Button className="mt-5 sm:w-fit" disabled={!selectedKind} onClick={() => { if (selectedKind) setFormStarted(true); }}>Continue</Button>}
      {loading && <LoadingState label="Loading draft details" />}
      {error !== null && (
        <Notice
          tone="error"
          title="Instructions could not be loaded"
          requestId={error instanceof ApiError ? error.requestId : undefined}
        >
          {messageForError(error, 'Return to your instructions and try again.')}
        </Notice>
      )}
      {mode === 'create' && formStarted && selectedKind === 'check-in' && <div className="mt-8"><SafetyCheckInManager /></div>}
      {mode === 'create' && formStarted && selectedKind === 'share' && <div className="mt-8"><HandoffEditor mode="create" /></div>}
      {mode === 'edit' && handoff && <HandoffEditor mode="edit" handoff={handoff} />}
    </AppShell>
  );
};

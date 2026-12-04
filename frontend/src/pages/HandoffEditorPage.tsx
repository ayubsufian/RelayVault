import { useEffect, useState } from 'react';
import { AppShell } from '../components/layout/AppShell';
import { PageHeading } from '../components/layout/PageHeading';
import { Notice } from '../components/feedback/Notice';
import { LoadingState } from '../components/feedback/LoadingState';
import { HandoffEditor } from '../features/handoffs/HandoffEditor';
import { apiRequest } from '../lib/api/client';
import { ApiError, messageForError } from '../lib/errors/api-error';
import type { Handoff } from '../types';

export const HandoffEditorPage = ({
  mode,
  id,
}: {
  mode: 'create' | 'edit';
  id?: string;
}) => {
  const [handoff, setHandoff] = useState<Handoff | null>(null);
  const [loading, setLoading] = useState(mode === 'edit');
  const [error, setError] = useState<unknown>(null);

  useEffect(() => {
    if (mode !== 'edit' || !id) return;
    let alive = true;
    void apiRequest<{ handoff: Handoff }>('/handoffs/' + id, { auth: true })
      .then((response) => {
        if (alive) {
          if (response.handoff.status !== 'draft') {
            setError(new Error('Only a draft handoff can be edited. Its current state is ' + response.handoff.status + '.'));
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

  return (
    <AppShell>
      <PageHeading
        title={mode === 'create' ? 'Create a handoff' : 'Edit draft'}
        description={
          mode === 'create'
            ? 'Write the note, choose its recipients, and set when it expires.'
            : 'Update the details while this handoff is still a draft.'
        }
      />
      {loading && <LoadingState label="Loading draft details" />}
      {error !== null && (
        <Notice
          tone="error"
          title="Draft details could not be loaded"
          requestId={error instanceof ApiError ? error.requestId : undefined}
        >
          {messageForError(error, 'Try again from your handoff list.')}
        </Notice>
      )}
      {mode === 'create' && <HandoffEditor mode="create" />}
      {mode === 'edit' && handoff && <HandoffEditor mode="edit" handoff={handoff} />}
    </AppShell>
  );
};

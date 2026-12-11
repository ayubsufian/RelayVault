import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { Button } from '../../components/form/Button';
import { Field, TextareaField } from '../../components/form/Field';
import { Notice } from '../../components/feedback/Notice';
import { LoadingState } from '../../components/feedback/LoadingState';
import { apiRequest } from '../../lib/api/client';
import { ApiError, messageForError } from '../../lib/errors/api-error';
import { navigate } from '../../lib/navigation';
import { useSession } from '../../app/providers/SessionProvider';
import { normalizeRecipients, validateHandoff } from '../../lib/validation/forms';
import { RecipientEmailField } from './RecipientEmailField';
import { openingPolicyDescription } from './opening-policy';
import type { Handoff } from '../../types';

const localDateTimeValue = (value: string) => {
  const date = new Date(value);
  if (!Number.isFinite(date.getTime())) return '';
  const local = new Date(date.getTime() - date.getTimezoneOffset() * 60_000);
  return local.toISOString().slice(0, 16);
};

const initialExpiry = () => {
  const value = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
  return localDateTimeValue(value.toISOString());
};

const latestExpiry = () => localDateTimeValue(new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString());

export const HandoffEditor = ({
  mode,
  handoff,
}: {
  mode: 'create' | 'edit';
  handoff?: Handoff;
}) => {
  const session = useSession();
  const [title, setTitle] = useState('');
  const [instructions, setInstructions] = useState('');
  const [recipients, setRecipients] = useState<string[]>([]);
  const [recipientInput, setRecipientInput] = useState('');
  const [maxOpenCount, setMaxOpenCount] = useState(1);
  const [expiresAt, setExpiresAt] = useState(initialExpiry());
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [requestError, setRequestError] = useState<unknown>(null);
  const [busy, setBusy] = useState(false);
  const [reauthBusy, setReauthBusy] = useState(false);
  const [saved, setSaved] = useState(false);
  const [formReady, setFormReady] = useState(mode === 'create' || Boolean(handoff));

  useEffect(() => {
    if (mode !== 'edit' || !handoff) return;
    setTitle(handoff.title);
    setRecipients(handoff.recipientEmails);
    setMaxOpenCount(handoff.maxOpenCount ?? 1);
    setRecipientInput('');
    setExpiresAt(localDateTimeValue(handoff.expiresAt));
    setFormReady(true);
  }, [mode, handoff]);

  const recipientText = [...recipients, recipientInput].join('\n');
  const parsedRecipients = normalizeRecipients(recipientText);
  const validation = useMemo(
    () => validateHandoff(title, instructions, recipientText, expiresAt, mode === 'create'),
    [title, instructions, recipientText, expiresAt, mode],
  );

  const signInAgain = async () => {
    setReauthBusy(true);
    await session.signOut();
    navigate('/login', true);
  };

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setRequestError(null);
    setSaved(false);
    setErrors(validation);
    if (Object.values(validation).some(Boolean)) return;
    const expiryIso = new Date(expiresAt).toISOString();
    setBusy(true);
    try {
      if (mode === 'create') {
        const response = await apiRequest<{ handoff: Handoff }>('/handoffs', {
          method: 'POST',
          auth: true,
          body: {
            title: title.trim(),
            instructions: instructions.trim(),
            recipientEmails: parsedRecipients.emails,
            maxOpenCount,
            expiresAt: expiryIso,
          },
        });
        setInstructions('');
        navigate('/app/handoffs/' + response.handoff.id);
        return;
      }

      if (!handoff) return;
      const updates: Record<string, unknown> = {};
      if (title.trim() !== handoff.title) updates.title = title.trim();
      if (parsedRecipients.emails.join('\n') !== handoff.recipientEmails.join('\n')) {
        updates.recipientEmails = parsedRecipients.emails;
      }
      if (maxOpenCount !== (handoff.maxOpenCount ?? 1)) updates.maxOpenCount = maxOpenCount;
      if (new Date(expiryIso).getTime() !== new Date(handoff.expiresAt).getTime()) {
        updates.expiresAt = expiryIso;
      }
      if (instructions.trim()) updates.instructions = instructions.trim();
      if (!Object.keys(updates).length) {
        setSaved(true);
        return;
      }
      const response = await apiRequest<{ handoff: Handoff }>(
        '/handoffs/' + handoff.id,
        { method: 'PATCH', auth: true, body: updates },
      );
      setInstructions('');
      navigate('/app/handoffs/' + response.handoff.id);
    } catch (error) {
      if (error instanceof ApiError && error.code === 'HANDOFF_EDIT_CONFLICT') {
        setRequestError(error);
      } else {
        setRequestError(error);
      }
    } finally {
      setBusy(false);
    }
  };

  if (!formReady) return <LoadingState label="Loading draft details" />;

  return (
    <form onSubmit={submit} className="grid gap-6">
      {requestError !== null && (
        <div className="grid justify-items-start gap-3">
          <Notice
            tone="error"
            title={requestError instanceof ApiError && requestError.code === 'HANDOFF_EDIT_CONFLICT'
              ? 'This draft can no longer be edited'
              : requestError instanceof ApiError && requestError.code === 'RECENT_AUTH_REQUIRED'
                ? 'Sign in again to save changes'
                : 'Your changes could not be saved'}
            requestId={requestError instanceof ApiError ? requestError.requestId : undefined}
          >
            {requestError instanceof ApiError && requestError.code === 'RECENT_AUTH_REQUIRED' ? (
              <>
                <p>Unsaved edits in this form will be lost when you sign out.</p>
                <Button
                  type="button"
                  tone="secondary"
                  size="small"
                  className="mt-3"
                  disabled={reauthBusy}
                  onClick={() => void signInAgain()}
                >
                  {reauthBusy ? 'Signing out…' : 'Sign out and sign in again'}
                </Button>
              </>
            ) : messageForError(requestError, 'Check your connection and try again.')}
          </Notice>
          {requestError instanceof ApiError && requestError.code === 'HANDOFF_EDIT_CONFLICT' && handoff && (
            <Button tone="secondary" onClick={() => navigate('/app/handoffs/' + handoff.id)}>
              View current instructions
            </Button>
          )}
        </div>
      )}
      {saved && <Notice tone="success">No changes to save.</Notice>}
      <Field
        label="Title"
        value={title}
        onChange={(event) => setTitle(event.target.value)}
        maxLength={120}
        required
        autoFocus
        error={errors.title}
      />
      <TextareaField
        label="Instructions"
        value={instructions}
        onChange={(event) => setInstructions(event.target.value)}
        maxLength={20000}
        required={mode === 'create'}
        hint={
          mode === 'create'
            ? 'These instructions stay sealed and are never shown in your instructions list.'
            : 'Existing instructions are never returned to the app. Leave this blank to keep them; add text only to replace them.'
        }
        error={errors.instructions}
      />
      <RecipientEmailField
        emails={recipients}
        inputValue={recipientInput}
        onEmailsChange={(emails) => {
          setRecipients(emails);
          setMaxOpenCount((current) => Math.min(current, Math.max(1, emails.length)));
          setErrors((current) => ({ ...current, recipients: '' }));
        }}
        onInputValueChange={(value) => {
          setRecipientInput(value);
          setErrors((current) => ({ ...current, recipients: '' }));
        }}
        error={errors.recipients}
      />
      <div className="grid max-w-xl gap-1.5">
        {recipients.length > 1 ? (
          <>
            <label htmlFor="handoff-open-limit" className="cursor-pointer text-sm font-semibold text-ink">
              How many recipient links can reveal the instructions?
            </label>
            <div className="flex items-center gap-3">
              <div className="relative w-24">
                <select
                  id="handoff-open-limit"
                  value={maxOpenCount}
                  onChange={(event) => setMaxOpenCount(Number(event.target.value))}
                  aria-describedby="handoff-open-limit-hint"
                  className="min-h-11 w-full appearance-none rounded-control border border-line bg-white py-2.5 pl-3 pr-9 text-center text-base tabular-nums text-ink focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-relay"
                >
                  {Array.from({ length: recipients.length }, (_, index) => index + 1).map((count) => (
                    <option key={count} value={count}>{count}</option>
                  ))}
                </select>
                <svg
                  aria-hidden="true"
                  viewBox="0 0 20 20"
                  fill="none"
                  className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted"
                >
                  <path d="m5.5 7.5 4.5 4.5 4.5-4.5" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </div>
              <span className="text-sm text-muted">of {recipients.length}</span>
            </div>
            <p id="handoff-open-limit-hint" className="text-sm leading-5 text-muted">
              {openingPolicyDescription(maxOpenCount, recipients.length)}
            </p>
          </>
        ) : (
          <div className="border-l-2 border-seal pl-4 text-sm leading-6 text-muted" role="status" aria-live="polite">
            <p className="font-semibold text-ink">Opening limit</p>
            <p>One link can reveal the instructions by default. Add at least two recipients to choose a higher limit.</p>
          </div>
        )}
      </div>
      <Field
        label="Expires on"
        type="datetime-local"
        value={expiresAt}
        onChange={(event) => setExpiresAt(event.target.value)}
        min={localDateTimeValue(new Date().toISOString())}
        max={latestExpiry()}
        required
        hint="The recipient link stops working at this time."
        error={errors.expiresAt}
      />
      <div className="border-l-2 border-seal pl-4 text-sm leading-6 text-muted">
        {mode === 'create'
          ? 'Saving creates a private draft. No one is emailed until you share it.'
          : 'This draft remains private until you share it. Saving does not send email.'}
      </div>
      <div className="flex flex-col-reverse gap-3 border-t border-line pt-5 sm:flex-row sm:justify-between">
        <Button tone="secondary" onClick={() => navigate(mode === 'edit' && handoff ? '/app/handoffs/' + handoff.id : '/app')}>
          Cancel
        </Button>
        <Button type="submit" disabled={busy}>
          {busy ? 'Saving…' : mode === 'create' ? 'Save draft' : 'Save changes'}
        </Button>
      </div>
    </form>
  );
};

import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { AppShell } from '../components/layout/AppShell';
import { PageHeading } from '../components/layout/PageHeading';
import { Button } from '../components/form/Button';
import { Field, TextareaField } from '../components/form/Field';
import { Notice } from '../components/feedback/Notice';
import { LoadingState } from '../components/feedback/LoadingState';
import { HandoffEditor } from '../features/handoffs/HandoffEditor';
import { RecipientEmailField } from '../features/handoffs/RecipientEmailField';
import type { InstructionDraft } from '../features/instructions/types';
import { SafetyCheckInManager } from './SafetyInstructions';
import { apiRequest } from '../lib/api/client';
import { ApiError, messageForError } from '../lib/errors/api-error';
import { navigate } from '../lib/navigation';
import { normalizeRecipients, validateHandoff } from '../lib/validation/forms';
import { useSession } from '../app/providers/SessionProvider';
import type { Handoff, SafetyCheckIn } from '../types';

const localDateTimeValue = (value: string) => {
  const date = new Date(value);
  if (!Number.isFinite(date.getTime())) return '';
  const local = new Date(date.getTime() - date.getTimezoneOffset() * 60_000);
  return local.toISOString().slice(0, 16);
};

const initialExpiry = () => localDateTimeValue(new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString());
const latestExpiry = () => localDateTimeValue(new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString());

export const HandoffEditorPage = ({
  mode,
  id,
  kind,
}: {
  mode: 'create' | 'edit';
  id?: string;
  kind?: 'share' | 'check-in';
}) => {
  const session = useSession();
  const [handoff, setHandoff] = useState<Handoff | null>(null);
  const [selectedKind, setSelectedKind] = useState<'share' | 'check-in' | null>(kind || null);
  const [title, setTitle] = useState('');
  const [instructions, setInstructions] = useState('');
  const [recipients, setRecipients] = useState<string[]>([]);
  const [recipientInput, setRecipientInput] = useState('');
  const [sharedErrors, setSharedErrors] = useState<Record<string, string>>({});
  const [maxOpenCount, setMaxOpenCount] = useState(1);
  const [expiresAt, setExpiresAt] = useState(initialExpiry);
  const [requestError, setRequestError] = useState<unknown>(null);
  const [busy, setBusy] = useState(false);
  const [reauthBusy, setReauthBusy] = useState(false);
  const [loading, setLoading] = useState(mode === 'edit');
  const [error, setError] = useState<unknown>(null);
  const [hasExistingCheckIn, setHasExistingCheckIn] = useState<boolean | undefined>(undefined);
  const [scheduleLookupPending, setScheduleLookupPending] = useState(kind === 'check-in');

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

  useEffect(() => {
    setSelectedKind(kind || null);
    setHasExistingCheckIn(undefined);
    setScheduleLookupPending(kind === 'check-in');
  }, [kind]);

  const onScheduleResolved = useCallback((checkIn: SafetyCheckIn | null) => {
    setHasExistingCheckIn(Boolean(checkIn));
    if (checkIn) {
      setTitle((current) => current.trim() ? current : checkIn.instructionsTitle);
      setInstructions((current) => current.trim() ? current : checkIn.instructions);
    }
  }, []);

  const prepareScheduledDraft = useCallback((requireRecipients: boolean): InstructionDraft | null => {
    const normalized = normalizeRecipients([...recipients, recipientInput].join('\n'));
    const errors = {
      title: title.trim().length < 1 || title.trim().length > 120 ? 'Use a title between 1 and 120 characters.' : '',
      instructions: instructions.trim().length < 1 || instructions.trim().length > 20_000
        ? 'Add instructions up to 20,000 characters.'
        : '',
      recipients: requireRecipients
        ? normalized.emails.length > 10
          ? 'Scheduled check-ins support up to 10 trusted contacts.'
          : normalized.error
        : '',
    };
    setSharedErrors(errors);
    if (Object.values(errors).some(Boolean)) return null;
    if (requireRecipients) {
      setRecipients(normalized.emails);
      setRecipientInput('');
    }
    return {
      title: title.trim(),
      instructions: instructions.trim(),
      recipientEmails: requireRecipients ? normalized.emails : [],
    };
  }, [instructions, recipientInput, recipients, title]);

  const onLookupLoadingChange = useCallback((isLoading: boolean) => {
    setScheduleLookupPending(isLoading);
  }, []);

  const selectKind = (nextKind: 'share' | 'check-in') => {
    setSelectedKind(nextKind);
    setRequestError(null);
    setSharedErrors({});
    if (nextKind === 'check-in') {
      setHasExistingCheckIn(undefined);
      setScheduleLookupPending(true);
    } else {
      setHasExistingCheckIn(undefined);
      setScheduleLookupPending(false);
    }
  };

  const submitDirectShare = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setRequestError(null);
    const recipientText = [...recipients, recipientInput].join('\n');
    const nextErrors: Record<string, string> = validateHandoff(title, instructions, recipientText, expiresAt, true);
    const normalized = normalizeRecipients(recipientText);
    if (maxOpenCount > normalized.emails.length) {
      nextErrors.maxOpenCount = 'Choose an opening limit no higher than the number of recipients.';
    }
    setSharedErrors(nextErrors);
    if (Object.values(nextErrors).some(Boolean)) return;

    setBusy(true);
    try {
      const response = await apiRequest<{ handoff: Handoff }>('/handoffs', {
        method: 'POST',
        auth: true,
        body: {
          title: title.trim(),
          instructions: instructions.trim(),
          recipientEmails: normalized.emails,
          maxOpenCount,
          expiresAt: new Date(expiresAt).toISOString(),
        },
      });
      navigate('/app/handoffs/' + response.handoff.id);
    } catch (requestError) {
      setRequestError(requestError);
    } finally {
      setBusy(false);
    }
  };

  const signInAgain = async () => {
    setReauthBusy(true);
    await session.signOut();
    navigate('/login', true);
  };

  const editingSchedule = mode === 'create' && selectedKind === 'check-in' && hasExistingCheckIn === true;
  const pageTitle = mode === 'edit'
    ? 'Edit instructions draft'
    : editingSchedule
      ? 'Update scheduled instructions'
      : 'Create instructions';
  const pageDescription = mode === 'edit'
    ? 'Update the details while these instructions are still a private draft.'
    : editingSchedule
      ? 'Update your existing schedule and instructions. Manage its trusted contacts below.'
      : 'Add the instructions and recipients once, then choose how and when they are shared.';
  const checkInRecipientLimitError = selectedKind === 'check-in' && !hasExistingCheckIn && recipients.length > 10
    ? 'Scheduled check-ins support up to 10 trusted contacts.'
    : '';

  return (
    <AppShell>
      <PageHeading title={pageTitle} description={pageDescription} />

      {loading && <LoadingState label="Loading draft details" />}
      {error !== null && (
        <Notice tone="error" title="Instructions could not be loaded" requestId={error instanceof ApiError ? error.requestId : undefined}>
          {messageForError(error, 'Return to your instructions and try again.')}
        </Notice>
      )}

      {mode === 'create' && <>
        <section aria-labelledby="shared-details-heading" className="mt-8 max-w-3xl">
          <h2 id="shared-details-heading" className="font-display text-2xl text-ink">Instructions and recipients</h2>
          <div className="mt-5 grid gap-5">
            <Field
              label="Title"
              value={title}
              onChange={(event) => {
                setTitle(event.target.value);
                setSharedErrors((current) => ({ ...current, title: '' }));
              }}
              maxLength={120}
              required
              autoFocus
              error={sharedErrors.title}
            />
            <TextareaField
              label="Instructions"
              value={instructions}
              onChange={(event) => {
                setInstructions(event.target.value);
                setSharedErrors((current) => ({ ...current, instructions: '' }));
              }}
              maxLength={20_000}
              required
              hint="These stay encrypted while stored. The delivery option below controls when recipients can access them."
              error={sharedErrors.instructions}
            />

            {selectedKind === 'check-in' && scheduleLookupPending ? (
              <LoadingState label="Checking your scheduled check-in" />
            ) : selectedKind === 'check-in' && hasExistingCheckIn ? (
              <div className="border-l-2 border-relay pl-4 text-sm leading-6 text-muted">
                <p className="font-semibold text-ink">Trusted contacts for this schedule</p>
                <p>Manage schedule contacts below. The recipients entered here are kept for direct sharing and won’t change this schedule’s contacts.</p>
              </div>
            ) : (
              <RecipientEmailField
                emails={recipients}
                inputValue={recipientInput}
                label="Recipient email addresses"
                hint={selectedKind === 'check-in'
                  ? 'Required. Add up to 10 trusted contacts. Each must confirm their email before receiving alerts or instructions links.'
                  : selectedKind === 'share'
                    ? 'Required. Add the people who should receive these instructions. Saving creates a private draft; no one is emailed until you share it.'
                    : 'Required. Add the people who should receive these instructions. Delivery details depend on the option you choose below.'}
                maxRecipients={selectedKind === 'check-in' ? 10 : 50}
                onEmailsChange={(emails) => {
                  setRecipients(emails);
                  setMaxOpenCount((current) => Math.min(current, Math.max(1, emails.length)));
                  setSharedErrors((current) => ({ ...current, recipients: '' }));
                }}
                onInputValueChange={(value) => {
                  setRecipientInput(value);
                  setSharedErrors((current) => ({ ...current, recipients: '' }));
                }}
                error={sharedErrors.recipients || checkInRecipientLimitError}
              />
            )}
          </div>
        </section>

        <fieldset className="mt-8 max-w-3xl border-t border-line pt-6">
          <legend className="pb-1 text-base font-semibold text-ink">How should people receive these instructions?</legend>
          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            <label className={'flex min-h-24 cursor-pointer gap-3 border p-4 focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-relay ' + (selectedKind === 'share' ? 'border-relay bg-relay-pale/50' : 'border-line bg-white')}>
              <input type="radio" name="instruction-delivery" value="share" checked={selectedKind === 'share'} onChange={() => selectKind('share')} className="mt-1 h-4 w-4 accent-relay" />
              <span>
                <span className="block text-sm font-semibold text-ink">Share directly</span>
                <span className="mt-1 block text-sm leading-5 text-muted">Choose recipients and share when you are ready.</span>
              </span>
            </label>
            <label className={'flex min-h-24 cursor-pointer gap-3 border p-4 focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-relay ' + (selectedKind === 'check-in' ? 'border-relay bg-relay-pale/50' : 'border-line bg-white')}>
              <input type="radio" name="instruction-delivery" value="check-in" checked={selectedKind === 'check-in'} onChange={() => selectKind('check-in')} className="mt-1 h-4 w-4 accent-relay" />
              <span>
                <span className="block text-sm font-semibold text-ink">After a missed check-in</span>
                <span className="mt-1 block text-sm leading-5 text-muted">Reminders and a grace period come first; contacts must confirm their email.</span>
              </span>
            </label>
          </div>
        </fieldset>

        {!selectedKind && <p className="mt-5 max-w-3xl text-sm leading-6 text-muted">Choose a delivery option to set its schedule or sharing details.</p>}

        {selectedKind === 'share' && <section aria-labelledby="direct-share-heading" className="mt-8 max-w-3xl border-t border-line pt-6">
          <h2 id="direct-share-heading" className="font-display text-2xl text-ink">Direct-share details</h2>
          <p className="mt-1 text-sm leading-6 text-muted">Choose when recipient links expire and how many can open the instructions.</p>
          <form onSubmit={submitDirectShare} className="mt-5 grid gap-5">
            {requestError !== null && (
              <Notice
                tone="error"
                title={requestError instanceof ApiError && requestError.code === 'RECENT_AUTH_REQUIRED' ? 'Sign in again to save this draft' : 'Your instructions could not be saved'}
                requestId={requestError instanceof ApiError && requestError.code !== 'RECENT_AUTH_REQUIRED' ? requestError.requestId : undefined}
              >
                {requestError instanceof ApiError && requestError.code === 'RECENT_AUTH_REQUIRED' ? (
                  <>
                    <p>Sign in again to protect this change. Your draft has not been created.</p>
                    <Button type="button" tone="secondary" size="small" className="mt-3" disabled={reauthBusy} onClick={() => void signInAgain()}>
                      {reauthBusy ? 'Signing out…' : 'Sign out and sign in again'}
                    </Button>
                  </>
                ) : messageForError(requestError, 'Check your connection and try again.')}
              </Notice>
            )}
            <div className="grid max-w-xl gap-1.5">
              {recipients.length > 1 ? <>
                <label htmlFor="handoff-open-limit" className="cursor-pointer text-sm font-semibold text-ink">How many recipient links can reveal the instructions?</label>
                <div className="flex items-center gap-3">
                  <select
                    id="handoff-open-limit"
                    value={maxOpenCount}
                    onChange={(event) => {
                      setMaxOpenCount(Number(event.target.value));
                      setSharedErrors((current) => ({ ...current, maxOpenCount: '' }));
                    }}
                    aria-describedby="handoff-open-limit-hint"
                    className="min-h-11 w-24 rounded-control border border-line bg-white px-3 text-center text-base tabular-nums text-ink focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-relay"
                  >
                    {Array.from({ length: recipients.length }, (_, index) => index + 1).map((count) => <option key={count} value={count}>{count}</option>)}
                  </select>
                  <span className="text-sm text-muted">of {recipients.length}</span>
                </div>
                <p id="handoff-open-limit-hint" className="text-sm leading-5 text-muted">{maxOpenCount === 1 ? 'Only the first recipient to open a link can reveal the instructions.' : `Up to ${maxOpenCount} recipient links can reveal the instructions.`}</p>
                {sharedErrors.maxOpenCount && <p role="alert" className="text-sm leading-5 text-berry">{sharedErrors.maxOpenCount}</p>}
              </> : (
                <div className="border-l-2 border-seal pl-4 text-sm leading-6 text-muted" role="status">
                  <p className="font-semibold text-ink">Opening limit</p>
                  <p>One recipient link can reveal the instructions. Add more recipients to choose a higher limit.</p>
                </div>
              )}
            </div>
            <Field
              label="Expires on"
              type="datetime-local"
              value={expiresAt}
              onChange={(event) => {
                setExpiresAt(event.target.value);
                setSharedErrors((current) => ({ ...current, expiresAt: '' }));
              }}
              min={localDateTimeValue(new Date().toISOString())}
              max={latestExpiry()}
              required
              hint="Recipient links stop working at this time."
              error={sharedErrors.expiresAt}
            />
            <div className="border-l-2 border-seal pl-4 text-sm leading-6 text-muted">Saving creates a private draft. No one is emailed until you share it.</div>
            <div className="flex flex-col-reverse gap-3 border-t border-line pt-5 sm:flex-row sm:justify-between">
              <Button type="button" tone="secondary" onClick={() => navigate('/app')}>Cancel</Button>
              <Button type="submit" disabled={busy || recipients.length > 50}>
                {busy ? 'Saving draft…' : 'Save draft'}
              </Button>
            </div>
          </form>
        </section>}

        {selectedKind === 'check-in' && <div className="mt-8 max-w-5xl">
          <SafetyCheckInManager
            prepareSharedDraft={prepareScheduledDraft}
            onScheduleResolved={onScheduleResolved}
            onLookupLoadingChange={onLookupLoadingChange}
          />
        </div>}
      </>}

      {mode === 'edit' && handoff && <HandoffEditor mode="edit" handoff={handoff} />}
    </AppShell>
  );
};

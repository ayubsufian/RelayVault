import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { AppShell } from '../components/layout/AppShell';
import { PageHeading } from '../components/layout/PageHeading';
import { Button } from '../components/form/Button';
import { Field, TextareaField } from '../components/form/Field';
import { Notice } from '../components/feedback/Notice';
import { LoadingState } from '../components/feedback/LoadingState';
import { HandoffEditor } from '../features/handoffs/HandoffEditor';
import { openingPolicyDescription } from '../features/handoffs/opening-policy';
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
  const [directRecipients, setDirectRecipients] = useState<string[]>([]);
  const [directRecipientInput, setDirectRecipientInput] = useState('');
  const [trustedContacts, setTrustedContacts] = useState<string[]>([]);
  const [trustedContactInput, setTrustedContactInput] = useState('');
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
  const [hasVisitedCheckIn, setHasVisitedCheckIn] = useState(kind === 'check-in');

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
    setHasVisitedCheckIn(kind === 'check-in');
  }, [kind]);

  const focusFirstInvalidField = (fieldErrors: Record<string, string>) => {
    const fieldIds: Record<string, string> = {
      title: 'instruction-title',
      instructions: 'instruction-body',
      recipients: 'instruction-recipients',
      trustedContacts: 'checkin-trusted-contacts',
      maxOpenCount: 'handoff-open-limit',
      expiresAt: 'instructions-expires-at',
    };
    const firstInvalidId = Object.keys(fieldErrors).find((name) => fieldErrors[name] && fieldIds[name]);
    if (!firstInvalidId) return;
    window.requestAnimationFrame(() => {
      const control = document.getElementById(fieldIds[firstInvalidId]) as HTMLElement | null;
      control?.focus();
      control?.scrollIntoView({ block: 'center', behavior: 'auto' });
    });
  };

  const onScheduleResolved = useCallback((checkIn: SafetyCheckIn | null) => {
    setHasExistingCheckIn(Boolean(checkIn));
    if (checkIn) {
      setTitle((current) => current.trim() ? current : checkIn.instructionsTitle);
      setInstructions((current) => current.trim() ? current : checkIn.instructions);
    }
  }, []);

  const prepareScheduledDraft = useCallback((requireTrustedContacts: boolean): InstructionDraft | null => {
    const normalized = normalizeRecipients([...trustedContacts, trustedContactInput].join('\n'));
    const trustedContactError = requireTrustedContacts
      ? normalized.emails.length > 10
        ? 'Scheduled check-ins support up to 10 trusted contacts.'
        : normalized.emails.length === 0
          ? 'Add at least one trusted contact email.'
          : normalized.error
      : '';
    const errors = {
      title: title.trim().length < 1 || title.trim().length > 120 ? 'Use a title between 1 and 120 characters.' : '',
      instructions: instructions.trim().length < 1 || instructions.trim().length > 20_000
        ? 'Add instructions up to 20,000 characters.'
        : '',
      trustedContacts: trustedContactError,
    };
    setSharedErrors(errors);
    if (Object.values(errors).some(Boolean)) {
      focusFirstInvalidField(errors);
      return null;
    }
    if (requireTrustedContacts) {
      setTrustedContacts(normalized.emails);
      setTrustedContactInput('');
    }
    return {
      title: title.trim(),
      instructions: instructions.trim(),
      recipientEmails: requireTrustedContacts ? normalized.emails : [],
    };
  }, [instructions, title, trustedContactInput, trustedContacts]);

  const onLookupLoadingChange = useCallback((isLoading: boolean) => {
    setScheduleLookupPending(isLoading);
  }, []);

  const selectKind = (nextKind: 'share' | 'check-in') => {
    setSelectedKind(nextKind);
    setRequestError(null);
    setSharedErrors({});
    if (nextKind === 'check-in' && !hasVisitedCheckIn) {
      setHasVisitedCheckIn(true);
      setHasExistingCheckIn(undefined);
      setScheduleLookupPending(true);
    }
  };

  const submitDirectShare = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setRequestError(null);
    const recipientText = [...directRecipients, directRecipientInput].join('\n');
    const nextErrors: Record<string, string> = validateHandoff(title, instructions, recipientText, expiresAt, true);
    const normalized = normalizeRecipients(recipientText);
    if (maxOpenCount > normalized.emails.length) {
      nextErrors.maxOpenCount = 'Choose an opening limit no higher than the number of recipients.';
    }
    setSharedErrors(nextErrors);
    if (Object.values(nextErrors).some(Boolean)) {
      focusFirstInvalidField(nextErrors);
      return;
    }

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
      ? 'Update the instructions and schedule settings.'
      : 'Add a title and instructions, then choose how people can receive them.';
  const sharedDetailsRequirement = selectedKind === 'share'
    ? 'Title, instructions, and recipient emails are required.'
    : selectedKind === 'check-in' && hasExistingCheckIn === false
      ? 'Title, instructions, and at least one trusted contact are required.'
      : 'Title and instructions are required.';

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
        <section aria-labelledby="shared-details-heading" className="mt-8 max-w-4xl">
          <div className="flex flex-col gap-1 sm:flex-row sm:items-baseline sm:justify-between sm:gap-4">
            <h2 id="shared-details-heading" className="font-display text-2xl text-ink">Shared details</h2>
            <p className="text-sm text-muted">{sharedDetailsRequirement}</p>
          </div>
          <div className="mt-5 grid max-w-3xl gap-5">
            <Field
              id="instruction-title"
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
              id="instruction-body"
              label="Instructions"
              value={instructions}
              onChange={(event) => {
                setInstructions(event.target.value);
                setSharedErrors((current) => ({ ...current, instructions: '' }));
              }}
              maxLength={20_000}
              required
              hint="Your instructions are encrypted while stored."
              error={sharedErrors.instructions}
            />

          </div>
        </section>

        <fieldset className="mt-8 max-w-4xl border-t border-line pt-6">
          <legend className="pb-1 text-base font-semibold text-ink">How should people receive these instructions?</legend>
          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            <label className={'flex min-h-24 cursor-pointer gap-3 border p-4 focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-relay ' + (selectedKind === 'share' ? 'border-relay bg-relay-pale/50' : 'border-line bg-white')}>
              <input type="radio" name="instruction-delivery" value="share" checked={selectedKind === 'share'} onChange={() => selectKind('share')} className="mt-0.5 h-5 w-5 shrink-0 accent-relay" />
              <span>
                <span className="block text-sm font-semibold text-ink">Share directly</span>
                <span className="mt-1 block text-sm leading-5 text-muted">Share manually when you are ready.</span>
              </span>
            </label>
            <label className={'flex min-h-24 cursor-pointer gap-3 border p-4 focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-relay ' + (selectedKind === 'check-in' ? 'border-relay bg-relay-pale/50' : 'border-line bg-white')}>
              <input type="radio" name="instruction-delivery" value="check-in" checked={selectedKind === 'check-in'} onChange={() => selectKind('check-in')} className="mt-0.5 h-5 w-5 shrink-0 accent-relay" />
              <span>
                <span className="block text-sm font-semibold text-ink">After a missed check-in</span>
                <span className="mt-1 block text-sm leading-5 text-muted">Reminders and a grace period come first.</span>
              </span>
            </label>
          </div>
        </fieldset>

        {selectedKind === 'check-in' && !scheduleLookupPending && hasExistingCheckIn === false && <section aria-labelledby="initial-contacts-heading" className="mt-6 max-w-4xl">
          <div className="max-w-2xl">
            <h2 id="initial-contacts-heading" className="font-display text-2xl text-ink">Trusted contacts</h2>
            <p className="mt-1 text-sm leading-6 text-muted">Add up to 10 contacts to notify if you miss a check-in. We’ll email them a confirmation link; at least one must confirm before check-ins start.</p>
          </div>
          <div className="mt-4 max-w-2xl">
            <RecipientEmailField
              id="checkin-trusted-contacts"
              emails={trustedContacts}
              inputValue={trustedContactInput}
              label="Trusted contact email addresses"
              itemName="trusted contact"
              hint="Press Enter after each address, or paste a list separated by commas, semicolons, or line breaks."
              maxRecipients={10}
              onEmailsChange={(emails) => {
                setTrustedContacts(emails);
                setSharedErrors((current) => ({ ...current, trustedContacts: '' }));
              }}
              onInputValueChange={(value) => {
                setTrustedContactInput(value);
                setSharedErrors((current) => ({ ...current, trustedContacts: '' }));
              }}
              error={sharedErrors.trustedContacts}
            />
          </div>
        </section>}

        {selectedKind === 'share' && <section aria-labelledby="direct-share-heading" className="mt-8 max-w-4xl border-t border-line pt-6">
          <h2 id="direct-share-heading" className="font-display text-2xl text-ink">Sharing settings</h2>
          <form onSubmit={submitDirectShare} className="mt-5 grid gap-5">
            <RecipientEmailField
              id="instruction-recipients"
              emails={directRecipients}
              inputValue={directRecipientInput}
              label="Recipient email addresses"
              hint="Press Enter after each address. Paste a list separated by commas, semicolons, or line breaks."
              maxRecipients={50}
              onEmailsChange={(emails) => {
                setDirectRecipients(emails);
                setMaxOpenCount((current) => Math.min(current, Math.max(1, emails.length)));
                setSharedErrors((current) => ({ ...current, recipients: '' }));
              }}
              onInputValueChange={(value) => {
                setDirectRecipientInput(value);
                setSharedErrors((current) => ({ ...current, recipients: '' }));
              }}
              error={sharedErrors.recipients}
            />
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
            {directRecipients.length > 0 && <div className="grid max-w-xl gap-1.5">
              {directRecipients.length > 1 && <>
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
                    {Array.from({ length: directRecipients.length }, (_, index) => index + 1).map((count) => <option key={count} value={count}>{count}</option>)}
                  </select>
                  <span className="text-sm text-muted">of {directRecipients.length}</span>
                </div>
                {sharedErrors.maxOpenCount && <p role="alert" className="text-sm leading-5 text-berry">{sharedErrors.maxOpenCount}</p>}
              </>}
              <p id={directRecipients.length > 1 ? 'handoff-open-limit-hint' : undefined} role="status" className="text-sm leading-5 text-muted">
                {openingPolicyDescription(maxOpenCount, directRecipients.length)}
              </p>
            </div>}
            <div className="max-w-xl">
              <Field
                id="instructions-expires-at"
                label="Recipient links expire"
                type="datetime-local"
                value={expiresAt}
                onChange={(event) => {
                  setExpiresAt(event.target.value);
                  setSharedErrors((current) => ({ ...current, expiresAt: '' }));
                }}
                min={localDateTimeValue(new Date().toISOString())}
                max={latestExpiry()}
                required
                hint="Choose a date and time in your device’s time zone, up to 30 days from now."
                error={sharedErrors.expiresAt}
              />
            </div>
            <div className="flex flex-col-reverse gap-3 border-t border-line pt-5 sm:flex-row sm:items-center sm:justify-between">
              <Button type="button" tone="secondary" onClick={() => navigate('/app')}>Cancel</Button>
              <div className="grid justify-items-start gap-3 sm:justify-items-end">
                <p className="text-sm leading-5 text-muted">Saving this draft does not send email.</p>
                <Button type="submit" disabled={busy || directRecipients.length > 50}>
                  {busy ? 'Saving draft…' : 'Save draft'}
                </Button>
              </div>
            </div>
          </form>
        </section>}

        {hasVisitedCheckIn && <div aria-hidden={selectedKind !== 'check-in'} className={selectedKind === 'check-in' ? 'mt-8 max-w-4xl' : 'hidden'}>
          <SafetyCheckInManager
            prepareScheduledDraft={prepareScheduledDraft}
            onScheduleResolved={onScheduleResolved}
            onLookupLoadingChange={onLookupLoadingChange}
          />
        </div>}
      </>}

      {mode === 'edit' && handoff && <HandoffEditor mode="edit" handoff={handoff} />}
    </AppShell>
  );
};

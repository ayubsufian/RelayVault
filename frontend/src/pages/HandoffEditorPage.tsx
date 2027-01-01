import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { AppShell } from '../components/layout/AppShell';
import { PageHeading } from '../components/layout/PageHeading';
import { Button } from '../components/form/Button';
import { Field, TextareaField } from '../components/form/Field';
import { Notice } from '../components/feedback/Notice';
import { LoadingState } from '../components/feedback/LoadingState';
import { ConfirmDialog } from '../components/feedback/ConfirmDialog';
import { HandoffEditor } from '../features/handoffs/HandoffEditor';
import { RecipientEmailField } from '../features/handoffs/RecipientEmailField';
import { OpeningLimitField } from '../features/handoffs/OpeningLimitField';
import { clampOpeningLimit } from '../features/handoffs/opening-policy';
import {
  PacketSectionBuilder,
  validatePacketSections,
  type PacketSectionDraft,
} from '../features/handoffs/PacketSectionBuilder';
import type { InstructionDraft } from '../features/instructions/types';
import { SafetyCheckInManager } from './SafetyInstructions';
import { apiRequest } from '../lib/api/client';
import { ApiError, messageForError } from '../lib/errors/api-error';
import { navigate } from '../lib/navigation';
import { normalizeRecipients, validateHandoffDetails } from '../lib/validation/forms';
import { useSession } from '../app/providers/SessionProvider';
import { useLanguage } from '../app/providers/LanguageProvider';
import { dashboardCopy } from '../lib/dashboardCopy';
import { handoffSetupCopy } from '../lib/handoffSetupCopy';
import type { Handoff, SafetyCheckIn } from '../types';

const localDateTimeValue = (value: string) => {
  const date = new Date(value);
  if (!Number.isFinite(date.getTime())) return '';
  const local = new Date(date.getTime() - date.getTimezoneOffset() * 60_000);
  return local.toISOString().slice(0, 16);
};

const initialExpiry = () => localDateTimeValue(new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString());
const latestExpiry = () => localDateTimeValue(new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString());
const scheduledInstructionFormId = 'scheduled-instruction-form';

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
  const { language } = useLanguage();
  const copy = handoffSetupCopy[language];
  const dashboard = dashboardCopy[language];
  const [handoff, setHandoff] = useState<Handoff | null>(null);
  const [selectedKind, setSelectedKind] = useState<'share' | 'check-in' | null>(kind || null);
  const [title, setTitle] = useState('');
  const [instructions, setInstructions] = useState('');
  const [packetSections, setPacketSections] = useState<PacketSectionDraft[]>([]);
  const [packetError, setPacketError] = useState('');
  const [savedPacketDraft, setSavedPacketDraft] = useState<{
    id: string;
    sectionIds: string[];
    sections: PacketSectionDraft[];
  } | null>(null);
  const [uploadedFileIds, setUploadedFileIds] = useState<string[]>([]);
  const [uploadErrors, setUploadErrors] = useState<Record<string, unknown>>({});
  const [directRecipients, setDirectRecipients] = useState<string[]>([]);
  const [directRecipientInput, setDirectRecipientInput] = useState('');
  const [maxOpenCount, setMaxOpenCount] = useState<number | null>(null);
  const [trustedContacts, setTrustedContacts] = useState<string[]>([]);
  const [trustedContactInput, setTrustedContactInput] = useState('');
  const [sharedErrors, setSharedErrors] = useState<Record<string, string>>({});
  const [expiresAt, setExpiresAt] = useState(initialExpiry);
  const [requestError, setRequestError] = useState<unknown>(null);
  const [busy, setBusy] = useState(false);
  const [reauthBusy, setReauthBusy] = useState(false);
  const [loading, setLoading] = useState(mode === 'edit');
  const [error, setError] = useState<unknown>(null);
  const [hasExistingCheckIn, setHasExistingCheckIn] = useState<boolean | undefined>(undefined);
  const [scheduleLookupPending, setScheduleLookupPending] = useState(kind === 'check-in');
  const [hasVisitedCheckIn, setHasVisitedCheckIn] = useState(kind === 'check-in');
  const [scheduleManagerBusy, setScheduleManagerBusy] = useState(false);
  const [scheduleDeleteOpen, setScheduleDeleteOpen] = useState(false);
  const [scheduleDeleteError, setScheduleDeleteError] = useState<unknown>(null);
  const [scheduleDeleteBusy, setScheduleDeleteBusy] = useState(false);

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
    if (savedPacketDraft) {
      setBusy(true);
      try { await uploadPacketFiles(savedPacketDraft); }
      finally { setBusy(false); }
      return;
    }
    const recipientText = [...directRecipients, directRecipientInput].join('\n');
    const nextErrors: Record<string, string> = validateHandoffDetails(title, recipientText, expiresAt);
    const normalized = normalizeRecipients(recipientText);
    const nextPacketError = validatePacketSections(packetSections, normalized.emails);
    setSharedErrors(nextErrors);
    setPacketError(nextPacketError);
    if (Object.values(nextErrors).some(Boolean) || nextPacketError) {
      focusFirstInvalidField(nextErrors);
      if (!Object.values(nextErrors).some(Boolean) && nextPacketError) {
        document.getElementById('packet-sections-heading')?.focus();
      }
      return;
    }

    setBusy(true);
    try {
      const response = await apiRequest<{ handoff: Handoff }>('/handoffs', {
        method: 'POST',
        auth: true,
        body: {
          title: title.trim(),
          sections: packetSections.map(({ category, title: sectionTitle, content, recipientEmails }) => ({
            category,
            title: sectionTitle.trim(),
            content: content.trim(),
            recipientEmails,
          })),
          recipientEmails: normalized.emails,
          maxOpenCount: maxOpenCount ?? normalized.emails.length,
          expiresAt: new Date(expiresAt).toISOString(),
        },
      });
      const draft = {
        id: response.handoff.id,
        sectionIds: response.handoff.sectionIds || [],
        sections: packetSections,
      };
      setSavedPacketDraft(draft);
      await uploadPacketFiles(draft);
    } catch (requestError) {
      setRequestError(requestError);
    } finally {
      setBusy(false);
    }
  };

  const uploadPacketFiles = async (draft: {
    id: string;
    sectionIds: string[];
    sections: PacketSectionDraft[];
  }) => {
    const completed = new Set(uploadedFileIds);
    const failures: Record<string, unknown> = {};
    for (const [sectionIndex, section] of draft.sections.entries()) {
      const sectionId = draft.sectionIds[sectionIndex];
      if (!sectionId && section.files.length) {
        failures[section.key] = new Error('This section could not be matched to its saved copy.');
        continue;
      }
      for (const { id: fileId, file } of section.files) {
        if (completed.has(fileId)) continue;
        try {
          await apiRequest('/handoffs/' + draft.id + '/sections/' + sectionId + '/attachments', {
            method: 'POST',
            auth: true,
            headers: {
              'X-Attachment-Name': encodeURIComponent(file.name),
              'X-Upload-Id': fileId,
            },
            body: new Blob([file], { type: 'application/octet-stream' }),
          });
          completed.add(fileId);
          setUploadedFileIds([...completed]);
          setUploadErrors((current) => {
            const next = { ...current };
            delete next[fileId];
            return next;
          });
        } catch (error) {
          failures[fileId] = error;
        }
      }
    }
    setUploadErrors((current) => ({ ...current, ...failures }));
    if (Object.keys(failures).length) return;
    navigate('/app/handoffs/' + draft.id);
  };

  const updatePacketSections = (nextSections: PacketSectionDraft[]) => {
    setPacketSections(nextSections);
    setPacketError('');
    const activeFileIds = new Set(nextSections.flatMap((section) => section.files.map(({ id }) => id)));
    setUploadErrors((current) => Object.fromEntries(
      Object.entries(current).filter(([id]) => activeFileIds.has(id)),
    ));
    if (savedPacketDraft) {
      setSavedPacketDraft({ ...savedPacketDraft, sections: nextSections });
    }
  };

  const signInAgain = async () => {
    setReauthBusy(true);
    await session.signOut();
    navigate('/login', true);
  };

  const deleteSchedule = async () => {
    if (!editingSchedule || busy || scheduleManagerBusy || scheduleDeleteBusy) return;
    setScheduleDeleteBusy(true);
    setScheduleDeleteError(null);
    try {
      await apiRequest<{ deleted: boolean }>('/safety-check-ins', { method: 'DELETE', auth: true });
      navigate('/app');
    } catch (deleteError) {
      setScheduleDeleteError(deleteError);
    } finally {
      setScheduleDeleteBusy(false);
    }
  };

  const editingSchedule = mode === 'create' && selectedKind === 'check-in' && hasExistingCheckIn === true;
  const scheduleDeleteNeedsSignIn = scheduleDeleteError instanceof ApiError &&
    (scheduleDeleteError.code === 'RECENT_AUTH_REQUIRED' || scheduleDeleteError.status === 401);
  const scheduleDeleteErrorTitle = scheduleDeleteNeedsSignIn
    ? scheduleDeleteError instanceof ApiError && scheduleDeleteError.code === 'RECENT_AUTH_REQUIRED' ? 'Recent sign-in required' : 'Sign-in required'
    : 'Scheduled instructions could not be deleted';
  const pageTitle = mode === 'edit'
    ? handoff?.sectionCount
      ? 'Edit emergency packet draft'
      : 'Edit instructions draft'
    : editingSchedule
      ? copy.updateScheduledTitle
      : selectedKind === 'share'
        ? copy.createPacketTitle
        : selectedKind === 'check-in'
          ? copy.createScheduledTitle
          : copy.prepareTitle;
  const pageDescription = mode === 'edit'
    ? undefined
    : editingSchedule
      ? copy.updateScheduledDescription
      : selectedKind === 'share'
        ? copy.createPacketDescription
        : selectedKind === 'check-in'
          ? copy.createScheduledDescription
          : undefined;
  const sharedDetailsRequirement = selectedKind === 'share'
    ? 'Required: title, recipients, and at least one section.'
    : selectedKind === 'check-in' && hasExistingCheckIn === false
      ? 'Required: title, instructions, and at least one trusted contact.'
      : 'Required: title and instructions.';

  return (
    <AppShell>
      <div className="mb-5">
        <a
          href="/app"
          onClick={(event) => {
            if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
            event.preventDefault();
            navigate('/app');
          }}
          className="-ml-3 inline-flex min-h-11 items-center gap-2 rounded-control px-3 text-sm font-semibold text-muted transition-colors hover:bg-surface hover:text-relay-deep focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-relay motion-reduce:transition-none"
        >
          <span aria-hidden="true">&larr;</span>
          <span>{copy.yourInstructions}</span>
        </a>
      </div>
      <PageHeading
        title={pageTitle}
        description={pageDescription}
        action={editingSchedule && <Button
          tone="secondary"
          size="icon"
          aria-label="Delete scheduled instructions"
          title="Delete scheduled instructions"
          className="border-berry/40 text-berry-deep hover:bg-berry-pale"
          disabled={busy || scheduleLookupPending || scheduleManagerBusy || scheduleDeleteBusy}
          onClick={() => {
            setScheduleDeleteError(null);
            setScheduleDeleteOpen(true);
          }}
        >
          <svg aria-hidden="true" focusable="false" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" className="h-5 w-5">
            <path d="M3.5 5.5h13m-11.5 0 .7 11h9.6l.7-11M8 5.5V3.8h4v1.7m-3.5 3v5m3-5v5" />
          </svg>
        </Button>}
      />

      {loading && <LoadingState label="Loading draft details" />}
      {error !== null && (
        <Notice tone="error" title="Instructions could not be loaded" requestId={error instanceof ApiError ? error.requestId : undefined}>
          {messageForError(error, 'Return to your instructions and try again.')}
        </Notice>
      )}

      {mode === 'create' && <>
        <fieldset disabled={Boolean(savedPacketDraft)} className="mt-8 max-w-3xl">
          <legend className="mb-4 font-display text-2xl text-ink">{copy.chooseDeliveryMethod}</legend>
          <div className="grid gap-3 sm:grid-cols-2">
            <label className={'flex min-h-28 cursor-pointer gap-3 border p-4 focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-relay ' + (selectedKind === 'share' ? 'border-relay bg-relay-pale' : 'border-line bg-surface hover:border-relay-deep')}>
              <input type="radio" name="instruction-delivery" value="share" checked={selectedKind === 'share'} onChange={() => selectKind('share')} className="mt-0.5 h-5 w-5 shrink-0 accent-relay" />
              <span>
                <span className="block text-sm font-semibold text-ink">{dashboard.shareDirect}</span>
                <span className="mt-1 block text-sm leading-5 text-muted">{copy.directShareDescription}</span>
              </span>
            </label>
            <label className={'flex min-h-28 cursor-pointer gap-3 border p-4 focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-relay ' + (selectedKind === 'check-in' ? 'border-relay bg-relay-pale' : 'border-line bg-surface hover:border-relay-deep')}>
              <input type="radio" name="instruction-delivery" value="check-in" checked={selectedKind === 'check-in'} onChange={() => selectKind('check-in')} className="mt-0.5 h-5 w-5 shrink-0 accent-relay" />
              <span>
                <span className="block text-sm font-semibold text-ink">{dashboard.afterMissedCheckIn}</span>
                <span className="mt-1 block text-sm leading-5 text-muted">{copy.missedCheckInDescription}</span>
              </span>
            </label>
          </div>
        </fieldset>

        {selectedKind && <section aria-labelledby="shared-details-heading" className="mt-9 max-w-4xl border-t border-line pt-7">
          <div className="max-w-3xl">
            <h2 id="shared-details-heading" className="font-display text-2xl text-ink">
              {selectedKind === 'share' ? 'Packet details' : 'Instruction details'}
            </h2>
            <p className="mt-1 text-sm leading-5 text-muted">{sharedDetailsRequirement}</p>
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
              hint="Up to 120 characters."
              form={selectedKind === 'check-in' ? scheduledInstructionFormId : undefined}
              disabled={Boolean(savedPacketDraft)}
              autoFocus
              error={sharedErrors.title}
            />
            {selectedKind === 'check-in' && <TextareaField
              id="instruction-body"
              label="Instructions"
              value={instructions}
              onChange={(event) => {
                setInstructions(event.target.value);
                setSharedErrors((current) => ({ ...current, instructions: '' }));
              }}
              maxLength={20_000}
              required
              form={scheduledInstructionFormId}
              hint="Up to 20,000 characters. Encrypted while stored."
              error={sharedErrors.instructions}
            />}
          </div>
        </section>}

        {selectedKind === 'check-in' && !scheduleLookupPending && hasExistingCheckIn === false && <section aria-labelledby="initial-contacts-heading" className="mt-6 max-w-4xl">
          <div className="max-w-2xl">
            <h2 id="initial-contacts-heading" className="font-display text-2xl text-ink">Trusted contacts</h2>
            <p className="mt-1 text-sm leading-6 text-muted">Add the people who should receive check-in alerts and the shared instructions.</p>
          </div>
          <div className="mt-4 max-w-2xl">
            <RecipientEmailField
              id="checkin-trusted-contacts"
              emails={trustedContacts}
              inputValue={trustedContactInput}
              label="Contact email addresses"
              form={scheduledInstructionFormId}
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
            <fieldset disabled={Boolean(savedPacketDraft)}>
              <RecipientEmailField
                id="instruction-recipients"
                emails={directRecipients}
                inputValue={directRecipientInput}
                label="Recipient email addresses"
                hint="Press Enter after each email, or paste a list separated by commas, semicolons, or line breaks. Duplicates count once."
                maxRecipients={50}
                onEmailsChange={(emails) => {
                  setDirectRecipients(emails);
                  setMaxOpenCount((current) => clampOpeningLimit(current, emails.length));
                  updatePacketSections(packetSections.map((section) => ({
                    ...section,
                    recipientEmails: section.recipientEmails.filter((email) => emails.includes(email)),
                  })));
                  setSharedErrors((current) => ({ ...current, recipients: '' }));
                }}
                onInputValueChange={(value) => {
                  setDirectRecipientInput(value);
                  setSharedErrors((current) => ({ ...current, recipients: '' }));
                }}
                error={sharedErrors.recipients}
              />
            </fieldset>
            <OpeningLimitField
              recipientCount={directRecipients.length}
              value={maxOpenCount}
              onChange={setMaxOpenCount}
              structuredPacket
              disabled={Boolean(savedPacketDraft)}
            />
            <PacketSectionBuilder
              sections={packetSections}
              recipients={directRecipients}
              onChange={updatePacketSections}
              error={packetError}
              uploadsLocked={Boolean(savedPacketDraft)}
            />
            <p className="max-w-2xl border-l-2 border-seal pl-4 text-sm leading-6 text-muted">
              Sections and attachments are encrypted before storage.
            </p>
            {Object.keys(uploadErrors).length > 0 && (
              <Notice tone="error" title="Your draft is saved, but some files did not upload">
                <p>Retry the upload or remove a file that was not accepted.</p>
                <ul className="mt-2 list-disc pl-5">
                  {packetSections.flatMap((section) => section.files
                    .filter(({ id }) => uploadErrors[id])
                    .map(({ id, file }) => (
                      <li key={id}>{file.name}: {messageForError(uploadErrors[id], 'The file could not be uploaded.')}</li>
                    )))}
                </ul>
              </Notice>
            )}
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
                disabled={Boolean(savedPacketDraft)}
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
                  {busy ? savedPacketDraft ? 'Encrypting attachments…' : 'Saving draft…' : savedPacketDraft ? 'Retry attachment upload' : 'Save private draft'}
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
            onBusyChange={setScheduleManagerBusy}
            scheduleFormId={scheduledInstructionFormId}
          />
        </div>}
      </>}

      {mode === 'edit' && handoff && <HandoffEditor mode="edit" handoff={handoff} />}
      <ConfirmDialog
        open={scheduleDeleteOpen}
        title="Delete scheduled instructions?"
        confirmLabel="Delete scheduled instructions"
        confirmDisabled={scheduleDeleteNeedsSignIn}
        danger
        busy={scheduleDeleteBusy}
        onCancel={() => {
          if (scheduleDeleteBusy) return;
          setScheduleDeleteOpen(false);
          setScheduleDeleteError(null);
        }}
        onConfirm={() => void deleteSchedule()}
      >
        <p>This permanently deletes the schedule, saved instructions, and attachments. Any active release links will stop working.</p>
        <p className="mt-2">Unsaved changes on this page will be discarded. Emails already sent or being sent can&apos;t be recalled.</p>
        {scheduleDeleteError !== null && <div className="mt-4">
          <Notice
            tone={scheduleDeleteNeedsSignIn ? 'warning' : 'error'}
            title={scheduleDeleteErrorTitle}
            requestId={scheduleDeleteError instanceof ApiError && !scheduleDeleteNeedsSignIn ? scheduleDeleteError.requestId : undefined}
          >
            {scheduleDeleteNeedsSignIn
              ? 'Sign in again to confirm your identity, then retry deleting the schedule.'
              : messageForError(scheduleDeleteError, 'Check your connection and try again.')}
            {scheduleDeleteNeedsSignIn && <div className="mt-3">
              <Button type="button" tone="secondary" size="small" disabled={reauthBusy} onClick={() => void signInAgain()}>
                {reauthBusy ? 'Signing out…' : 'Sign out and sign in again'}
              </Button>
            </div>}
          </Notice>
        </div>}
      </ConfirmDialog>
    </AppShell>
  );
};

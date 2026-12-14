import { useCallback, useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react';
import { Brand } from '../components/layout/Brand';
import { Button } from '../components/form/Button';
import { Field } from '../components/form/Field';
import { Notice } from '../components/feedback/Notice';
import { LoadingState } from '../components/feedback/LoadingState';
import { ConfirmDialog } from '../components/feedback/ConfirmDialog';
import { ApiError, messageForError } from '../lib/errors/api-error';
import { apiRequest } from '../lib/api/client';
import { useSession } from '../app/providers/SessionProvider';
import { navigate } from '../lib/navigation';
import type { SafetyCheckIn, SafetyRelease } from '../types';
import type { InstructionDraft } from '../features/instructions/types';

type ScheduleForm = {
  cadence: 'daily' | 'weekly';
  dayOfWeek: string;
  checkInTime: string;
  timeZone: string;
  gracePeriodHours: string;
  reminderIntervalHours: string;
};

const weekdays = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const localTimeZone = () => Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';
const emptyForm = (): ScheduleForm => ({
  cadence: 'daily',
  dayOfWeek: String(new Date().getDay()),
  checkInTime: '09:00',
  timeZone: localTimeZone(),
  gracePeriodHours: '24',
  reminderIntervalHours: '6',
});

const formFromCheckIn = (checkIn: SafetyCheckIn): ScheduleForm => ({
  cadence: checkIn.cadence,
  dayOfWeek: String(checkIn.dayOfWeek ?? new Date().getDay()),
  checkInTime: checkIn.checkInTime,
  timeZone: checkIn.timeZone,
  gracePeriodHours: String(checkIn.gracePeriodHours),
  reminderIntervalHours: String(checkIn.reminderIntervalHours),
});

const formattedDate = (value: string | null, timeZone?: string) => {
  if (!value) return 'Not scheduled';
  const date = new Date(value);
  if (!Number.isFinite(date.getTime())) return 'Date unavailable';
  try {
    return new Intl.DateTimeFormat(undefined, {
      dateStyle: 'medium',
      timeStyle: 'short',
      ...(timeZone ? { timeZone } : {}),
    }).format(date);
  } catch {
    return new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short' }).format(date);
  }
};

const localDateTimeValue = (value: string) => {
  const date = new Date(value);
  if (!Number.isFinite(date.getTime())) return '';
  const local = new Date(date.getTime() - date.getTimezoneOffset() * 60_000);
  return local.toISOString().slice(0, 16);
};

const graceDeadline = (checkIn: SafetyCheckIn) => {
  if (checkIn.graceEndsAt) return checkIn.graceEndsAt;
  if (!['grace', 'released'].includes(checkIn.status) || !checkIn.nextCheckInAt) return null;
  const dueAt = new Date(checkIn.nextCheckInAt).getTime();
  if (!Number.isFinite(dueAt)) return null;
  return new Date(dueAt + checkIn.gracePeriodHours * 60 * 60 * 1000).toISOString();
};

const statusCopy: Record<SafetyCheckIn['status'], { label: string; tone: 'info' | 'success' | 'warning' }> = {
  setup: { label: 'Setup incomplete', tone: 'info' },
  active: { label: 'On schedule', tone: 'success' },
  grace: { label: 'Check-in overdue', tone: 'warning' },
  released: { label: 'Instructions released', tone: 'warning' },
  paused: { label: 'Paused', tone: 'info' },
};

const statusStyles = {
  info: { badge: 'bg-paper text-muted', dot: 'bg-muted/65' },
  success: { badge: 'bg-relay-pale text-relay-deep', dot: 'bg-relay' },
  warning: { badge: 'bg-seal-pale text-ink', dot: 'bg-seal' },
};

const statusLabel = (checkIn: SafetyCheckIn) =>
  checkIn.status === 'setup' && checkIn.contacts.length > 0
    ? 'Waiting for confirmation'
    : statusCopy[checkIn.status].label;

const Timeline = ({ checkIn }: { checkIn: SafetyCheckIn }) => {
  const currentStep = checkIn.status === 'released' ? 2 : checkIn.status === 'grace' ? 1 : 0;
  const dateInZone = (value: string) => formattedDate(value, checkIn.timeZone);
  const graceEndsAt = graceDeadline(checkIn);
  const checkInDetail = checkIn.nextCheckInAt
    ? `${checkIn.status === 'active' ? 'Due' : 'Was due'} ${dateInZone(checkIn.nextCheckInAt)}.`
    : checkIn.status === 'active'
      ? 'Your next check-in time is unavailable.'
      : 'The missed check-in time is unavailable.';
  const graceDetail = checkIn.status === 'active'
    ? `If you miss your check-in, reminders arrive every ${checkIn.reminderIntervalHours === 1 ? 'hour' : `${checkIn.reminderIntervalHours} hours`} during the ${checkIn.gracePeriodHours}-hour grace period.`
    : checkIn.status === 'grace'
      ? graceEndsAt
        ? `Check in or snooze by ${dateInZone(graceEndsAt)}. Contacts are not alerted before then.`
        : 'Check in or snooze before contacts are alerted.'
      : graceEndsAt
        ? `Ended ${dateInZone(graceEndsAt)}.`
        : 'Your grace period has ended.';
  const releaseDetail = checkIn.releaseLinksExpireAt
    ? `Confirmed contacts can open their links until ${dateInZone(checkIn.releaseLinksExpireAt)}. Check in, snooze, or pause to revoke them.`
    : 'Confirmed contacts can open their links now. Check in, snooze, or pause to revoke them.';
  const steps = [
    {
      title: checkIn.status === 'active' ? 'Next check-in' : 'Check-in missed',
      detail: checkInDetail,
    },
    {
      title: checkIn.status === 'active' ? 'Reminders and grace period' : checkIn.status === 'grace' ? 'Grace period' : 'Grace period ended',
      detail: graceDetail,
    },
    {
      title: checkIn.status === 'released' ? 'Alert emails queued' : 'Trusted contacts',
      detail: checkIn.status === 'released'
        ? releaseDetail
        : 'If you haven’t checked in or snoozed by then, confirmed contacts receive an alert and a time-limited link to your instructions.',
    },
  ];
  return (
    <div className="mt-6">
      <p className="mb-3 text-xs leading-5 text-muted">Times shown in {checkIn.timeZone}.</p>
      <ol aria-label="Check-in progress">
        {steps.map((step, index) => {
          const complete = index < currentStep;
          const current = index === currentStep;
          return (
            <li key={step.title} aria-current={current ? 'step' : undefined} className="relative grid grid-cols-[1.25rem_minmax(0,1fr)] gap-3 pb-5 last:pb-0">
              {index < steps.length - 1 && <span aria-hidden="true" className={'absolute left-[0.57rem] top-5 h-full w-px ' + (complete ? 'bg-relay/55' : 'bg-line')} />}
              <span aria-hidden="true" className={'relative mt-0.5 grid h-5 w-5 place-items-center rounded-full border text-[0.65rem] ' + (current ? 'border-relay bg-relay text-white' : complete ? 'border-relay bg-relay-pale text-relay-deep' : 'border-line bg-white text-muted')}>
                {complete ? '✓' : index + 1}
              </span>
              <div>
                <p className={'text-sm font-semibold ' + (current ? 'text-ink' : complete ? 'text-relay-deep' : 'text-muted')}>{step.title}</p>
                <p className="mt-1 text-sm leading-5 text-muted">{step.detail}</p>
              </div>
            </li>
          );
        })}
      </ol>
    </div>
  );
};

const selectClass = 'min-h-11 w-full rounded-control border border-line bg-white px-3.5 py-2.5 text-base text-ink focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-relay';

export const SafetyCheckInManager = ({
  prepareScheduledDraft,
  onScheduleResolved,
  onLookupLoadingChange,
}: {
  prepareScheduledDraft: (requireTrustedContacts: boolean) => InstructionDraft | null;
  onScheduleResolved: (checkIn: SafetyCheckIn | null) => void;
  onLookupLoadingChange: (loading: boolean) => void;
}) => {
  const session = useSession();
  const [checkIn, setCheckIn] = useState<SafetyCheckIn | null>(null);
  const [form, setForm] = useState<ScheduleForm>(emptyForm);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<unknown>(null);
  const [actionError, setActionError] = useState<unknown>(null);
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState('');
  const [reauthBusy, setReauthBusy] = useState(false);
  const [initialInviteFailures, setInitialInviteFailures] = useState<string[]>([]);
  const contactInviteNeedsAttention = initialInviteFailures.length > 0;
  const [contactEmail, setContactEmail] = useState('');
  const [snoozeHours, setSnoozeHours] = useState('24');
  const [resumeDate, setResumeDate] = useState('');
  const [removeContactId, setRemoveContactId] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    onLookupLoadingChange(true);
    setLoadError(null);
    try {
      const response = await apiRequest<{ checkIn: SafetyCheckIn | null }>('/safety-check-ins', { auth: true });
      setCheckIn(response.checkIn);
      setForm(response.checkIn ? formFromCheckIn(response.checkIn) : emptyForm());
      onScheduleResolved(response.checkIn);
    } catch (error) {
      setLoadError(error);
    } finally {
      setLoading(false);
      onLookupLoadingChange(false);
    }
  }, [onLookupLoadingChange, onScheduleResolved]);

  useEffect(() => { void load(); }, [load]);

  const mutate = async (path: string, body: unknown, method: string, successMessage: string): Promise<boolean> => {
    setBusy(path);
    setActionError(null);
    setInitialInviteFailures([]);
    setNotice('');
    try {
      const response = await apiRequest<{ checkIn: SafetyCheckIn }>(path, { auth: true, method, body });
      setCheckIn(response.checkIn);
      if (path === '/safety-check-ins') setForm(formFromCheckIn(response.checkIn));
      setNotice(successMessage);
      setRemoveContactId(null);
      return true;
    } catch (error) {
      setActionError(error);
      return false;
    } finally {
      setBusy('');
    }
  };

  const saveSchedule = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const prepared = prepareScheduledDraft(!checkIn);
    if (!prepared) return;
    const hasConfirmedContact = Boolean(checkIn?.contacts.some((contact) => contact.confirmedAt));
    const successMessage = checkIn?.status === 'paused'
      ? 'Schedule saved. Check-ins remain paused.'
      : hasConfirmedContact
        ? 'Schedule saved. Your next check-in cycle has been reset.'
        : 'Schedule saved.';
    setBusy('/safety-check-ins');
    setActionError(null);
    setInitialInviteFailures([]);
    setNotice('');
    try {
      const response = await apiRequest<{ checkIn: SafetyCheckIn }>('/safety-check-ins', {
        auth: true,
        method: 'PUT',
        body: {
          cadence: form.cadence,
          dayOfWeek: form.cadence === 'weekly' ? Number(form.dayOfWeek) : null,
          checkInTime: form.checkInTime,
          timeZone: form.timeZone.trim(),
          gracePeriodHours: Number(form.gracePeriodHours),
          reminderIntervalHours: Number(form.reminderIntervalHours),
          instructionsTitle: prepared.title,
          instructions: prepared.instructions,
        },
      });
      setCheckIn(response.checkIn);
      setForm(formFromCheckIn(response.checkIn));
      if (!checkIn) {
        onScheduleResolved(response.checkIn);
        let latestCheckIn = response.checkIn;
        let invitationError: unknown = null;
        const failedEmails: string[] = [];
        for (const email of prepared.recipientEmails) {
          setBusy('contact');
          try {
            const contactResponse = await apiRequest<{ checkIn: SafetyCheckIn }>('/safety-check-ins/contacts', {
              auth: true,
              method: 'POST',
              body: { email },
            });
            latestCheckIn = contactResponse.checkIn;
            setCheckIn(latestCheckIn);
          } catch (error) {
            failedEmails.push(email);
            invitationError = error;
          }
        }
        if (failedEmails.length) {
          setCheckIn(latestCheckIn);
          setInitialInviteFailures(failedEmails);
          setActionError(invitationError);
          setNotice('');
        } else {
          setCheckIn(latestCheckIn);
          setNotice(`Schedule saved. Confirmation emails queued for ${prepared.recipientEmails.length} ${prepared.recipientEmails.length === 1 ? 'contact' : 'contacts'}.`);
        }
      } else {
        setNotice(successMessage);
      }
    } catch (error) {
      setActionError(error);
    } finally {
      setBusy('');
    }
  };

  const signInAgain = async () => {
    setReauthBusy(true);
    await session.signOut();
    navigate('/login', true);
  };

  const addContact = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setBusy('contact');
    setActionError(null);
    setInitialInviteFailures([]);
    setNotice('');
    try {
      const response = await apiRequest<{ checkIn: SafetyCheckIn }>('/safety-check-ins/contacts', {
        auth: true,
        method: 'POST',
        body: { email: contactEmail },
      });
      setCheckIn(response.checkIn);
      setContactEmail('');
      setNotice('Confirmation email queued. This contact can receive release links after confirming.');
    } catch (error) {
      setActionError(error);
    } finally {
      setBusy('');
    }
  };

  const resendContactConfirmation = async (contactId: string) => {
    await mutate('/safety-check-ins/contacts/' + encodeURIComponent(contactId) + '/resend', undefined, 'POST', 'A new confirmation email has been queued.');
  };

  const removeContact = async () => {
    if (!removeContactId) return;
    await mutate('/safety-check-ins/contacts/' + encodeURIComponent(removeContactId), undefined, 'DELETE', 'Contact removed.');
  };

  const pause = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const resumeAt = resumeDate ? new Date(resumeDate).toISOString() : null;
    const paused = await mutate('/safety-check-ins/pause', { resumeAt }, 'POST', resumeAt ? 'Check-ins paused until your return date.' : 'Check-ins paused. Resume them when you are ready.');
    if (paused) setResumeDate('');
  };

  const routineDescription = checkIn?.status === 'paused'
    ? 'Changes save without resuming check-ins. Times follow your selected time zone.'
    : checkIn && checkIn.status !== 'setup'
      ? 'Saving changes starts a new check-in cycle. Times follow your selected time zone through seasonal clock changes.'
      : '';
  const recentAuthRequired = actionError instanceof ApiError && actionError.code === 'RECENT_AUTH_REQUIRED';

  if (loading) return <section id="scheduled-instructions" aria-labelledby="scheduled-instructions-heading" className="border-t border-line pt-8"><h2 id="scheduled-instructions-heading" className="font-display text-2xl text-ink">Check-in schedule</h2><LoadingState label="Loading check-in schedule" /></section>;
  if (loadError) return (
    <section id="scheduled-instructions" aria-labelledby="scheduled-instructions-heading" className="border-t border-line pt-8">
      <h2 id="scheduled-instructions-heading" className="font-display text-2xl text-ink">Check-in schedule</h2>
        <Notice tone="error" title="Check-in schedule could not be loaded" requestId={loadError instanceof ApiError ? loadError.requestId : undefined}>{messageForError(loadError, 'Check your connection and try again.')}</Notice>
      <Button tone="secondary" className="mt-4" onClick={() => void load()}>Try again</Button>
    </section>
  );

  return (
    <section id="scheduled-instructions" aria-labelledby="scheduled-instructions-heading" className="border-t border-line pt-8">
      <div className="max-w-3xl">
        <h2 id="scheduled-instructions-heading" className="font-display text-2xl text-ink">Check-in schedule</h2>
        <p className="mt-1 text-sm leading-6 text-muted">Choose when to check in and how long contacts should wait.</p>
      </div>
      <div className="mt-4 max-w-3xl border-l-2 border-seal pl-4 text-sm leading-6 text-muted">
        <p><strong className="font-semibold text-ink">A missed check-in is a reason for trusted contacts to check on you, not proof of an emergency.</strong> RelayVault is not an emergency-response service.</p>
      </div>

      {notice && <div className="mt-4"><Notice tone="success">{notice}</Notice></div>}
      {actionError !== null && <div className="mt-4 max-w-3xl">
        <Notice
          tone={contactInviteNeedsAttention || recentAuthRequired ? 'warning' : 'error'}
          title={contactInviteNeedsAttention
            ? 'Schedule saved; invitations need review'
            : recentAuthRequired ? 'Sign in again to continue' : 'That change could not be saved'}
          requestId={actionError instanceof ApiError && !recentAuthRequired ? actionError.requestId : undefined}
        >
          {contactInviteNeedsAttention ? (
            <div className="space-y-3">
              <div>
                <p>We couldn’t confirm whether invitations were queued for these addresses:</p>
                <ul className="mt-1 list-disc space-y-1 pl-5">
                  {initialInviteFailures.map((email) => <li key={email} className="break-all">{email}</li>)}
                </ul>
              </div>
              <p>{recentAuthRequired
                ? 'Sign in again to review these contacts before retrying. Check-ins stay inactive until at least one contact confirms.'
                : 'Review these contacts below before retrying. Check-ins stay inactive until at least one contact confirms.'}</p>
              {recentAuthRequired && <p>Signing out won’t change the saved schedule or current links; it clears unsaved entries.</p>}
            </div>
          ) : recentAuthRequired ? (
            <p>A recent sign-in is required to change the schedule or manage trusted contacts. Signing out won’t change the saved schedule or current links; it clears unsaved entries.</p>
          ) : (
            <p>{messageForError(actionError, 'Try again shortly.')}</p>
          )}
          {recentAuthRequired ? (
            <Button type="button" tone="secondary" size="small" className="mt-3" disabled={reauthBusy} onClick={() => void signInAgain()}>
              {reauthBusy ? 'Signing out…' : 'Sign out and sign in again'}
            </Button>
          ) : contactInviteNeedsAttention ? (
            <a href="#trusted-contacts" className="mt-2 inline-flex min-h-11 items-center rounded-control font-semibold text-relay-deep underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-relay">
              Review trusted contacts
            </a>
          ) : null}
        </Notice>
      </div>}

      <div className="mt-7 grid items-start gap-9 lg:grid-cols-[minmax(0,1.05fr)_minmax(19rem,.95fr)] lg:gap-12">
        <section aria-labelledby="status-heading">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line pb-4">
            <h3 id="status-heading" className="font-display text-2xl text-ink">Check-in status</h3>
            {checkIn && <span role="status" className={'inline-flex items-center gap-2 rounded-full px-3 py-1.5 text-sm font-semibold ' + statusStyles[statusCopy[checkIn.status].tone].badge}>
              <span aria-hidden="true" className={'h-2 w-2 rounded-full ' + statusStyles[statusCopy[checkIn.status].tone].dot} />
              {statusLabel(checkIn)}
            </span>}
          </div>

          {checkIn ? (
            <>
              {checkIn.status === 'setup' && <div className="mt-5 border-l-2 border-relay pl-4">
                <p className="text-sm font-semibold text-ink">{checkIn.contacts.length > 0 ? 'Waiting for a trusted contact' : 'One step before check-ins start'}</p>
                <p className="mt-1 max-w-xl text-sm leading-6 text-muted">{checkIn.contacts.length > 0
                  ? 'At least one trusted contact must confirm their email. No check-ins or alerts are sent while setup is incomplete.'
                  : 'Add a trusted contact and ask them to confirm their email. No check-ins or alerts are sent until then.'}</p>
                <a href="#trusted-contacts" className="mt-3 inline-flex min-h-11 items-center rounded-control font-semibold text-relay-deep underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-relay">
                  {checkIn.contacts.length > 0 ? 'Review trusted contacts' : 'Add a trusted contact'}
                </a>
              </div>}
              {(checkIn.status === 'active' || checkIn.status === 'grace' || checkIn.status === 'released') && <Timeline checkIn={checkIn} />}
              {checkIn.status === 'paused' && <div className="mt-5 border-l-2 border-seal pl-4">
                <p className="text-sm font-semibold text-ink">Check-ins are paused{checkIn.resumeAt ? ` until ${formattedDate(checkIn.resumeAt, checkIn.timeZone)} (${checkIn.timeZone})` : ''}.</p>
                <p className="mt-1 text-sm leading-6 text-muted">No reminders or contact alerts will be sent while paused.</p>
              </div>}
              {checkIn.status !== 'setup' && checkIn.status !== 'paused' && (
                <div className="mt-7 border-t border-line pt-5">
                  <div className="flex flex-col gap-4 sm:flex-row sm:items-end">
                    <Button onClick={() => void mutate('/safety-check-ins/check-in', undefined, 'POST', 'You are marked OK. Your next check-in is scheduled.') } disabled={Boolean(busy)}>
                      {busy === '/safety-check-ins/check-in' ? 'Saving…' : 'I’m OK'}
                    </Button>
                    <div className="grid min-w-40 gap-1.5">
                      <label htmlFor="snooze-hours" className="text-sm font-semibold text-ink">Snooze for</label>
                      <div className="flex gap-2">
                        <select id="snooze-hours" value={snoozeHours} onChange={(event) => setSnoozeHours(event.target.value)} className={selectClass + ' min-w-0'}>
                          <option value="12">12 hours</option>
                          <option value="24">24 hours</option>
                          <option value="48">48 hours</option>
                        </select>
                        <Button tone="secondary" onClick={() => void mutate('/safety-check-ins/snooze', { hours: Number(snoozeHours) }, 'POST', `Check-in snoozed for ${snoozeHours} hours.`)} disabled={Boolean(busy)}>
                          {busy === '/safety-check-ins/snooze' ? 'Saving…' : 'Snooze'}
                        </Button>
                      </div>
                    </div>
                  </div>
                  <form onSubmit={pause} className="mt-5 grid gap-3 border-l-2 border-seal pl-4 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-start">
                    <Field
                      label="Resume on"
                      type="datetime-local"
                      value={resumeDate}
                      onChange={(event) => setResumeDate(event.target.value)}
                      min={localDateTimeValue(new Date(Math.ceil(Date.now() / 60_000) * 60_000).toISOString())}
                      max={localDateTimeValue(new Date(Date.now() + 365 * 24 * 60 * 60 * 1000).toISOString())}
                      hint="Choose a date within the next year in your device’s time zone, or leave blank to resume manually."
                    />
                    <Button tone="secondary" type="submit" className="w-full sm:mt-[1.625rem] sm:w-auto" disabled={Boolean(busy)}>{busy === '/safety-check-ins/pause' ? 'Pausing…' : 'Pause check-ins'}</Button>
                  </form>
                </div>
              )}
              {checkIn.status === 'paused' && <Button className="mt-6" onClick={() => void mutate('/safety-check-ins/resume', undefined, 'POST', 'Check-ins resumed.') } disabled={Boolean(busy)}>{busy === '/safety-check-ins/resume' ? 'Resuming…' : 'Resume check-ins'}</Button>}
            </>
          ) : (
            <div className="mt-5 border-l-2 border-relay pl-4">
              <p className="text-sm font-semibold text-ink">No check-in is scheduled yet.</p>
              <p className="mt-1 max-w-xl text-sm leading-6 text-muted">Choose a recurring check-in time. The schedule stays inactive until at least one trusted contact confirms their email.</p>
              <a href="#routine-heading" className="mt-3 inline-flex min-h-11 items-center rounded-control font-semibold text-relay-deep underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-relay lg:hidden">Go to schedule settings</a>
            </div>
          )}
        </section>

        <section aria-labelledby="routine-heading" className="border-t border-line pt-5 lg:border-l lg:border-t-0 lg:pl-8 lg:pt-0">
          <div className="mb-5">
            <h3 id="routine-heading" tabIndex={-1} className="scroll-mt-6 rounded-sm font-display text-2xl text-ink focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-relay">Timing and reminders</h3>
            {routineDescription && <p className="mt-1 text-sm leading-5 text-muted">{routineDescription}</p>}
          </div>
          <form onSubmit={saveSchedule} className="grid gap-4">
            <div className="grid gap-1.5">
              <label htmlFor="checkin-cadence" className="text-sm font-semibold text-ink">How often</label>
              <select id="checkin-cadence" className={selectClass} value={form.cadence} onChange={(event) => setForm({ ...form, cadence: event.target.value as ScheduleForm['cadence'] })}>
                <option value="daily">Every day</option>
                <option value="weekly">Every week</option>
              </select>
            </div>
            {form.cadence === 'weekly' && <div className="grid gap-1.5">
              <label htmlFor="checkin-day" className="text-sm font-semibold text-ink">Day of the week</label>
              <select id="checkin-day" className={selectClass} value={form.dayOfWeek} onChange={(event) => setForm({ ...form, dayOfWeek: event.target.value })}>
                {weekdays.map((day, index) => <option key={day} value={index}>{day}</option>)}
              </select>
            </div>}
            <Field label="Check-in time" type="time" value={form.checkInTime} onChange={(event) => setForm({ ...form, checkInTime: event.target.value })} required />
            <Field label="Time zone" value={form.timeZone} onChange={(event) => setForm({ ...form, timeZone: event.target.value })} hint="Use an IANA name, such as Africa/Addis_Ababa or Europe/London." maxLength={64} required />
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Grace period (hours)" type="number" min={1} max={168} value={form.gracePeriodHours} onChange={(event) => setForm({ ...form, gracePeriodHours: event.target.value })} hint="1 to 168 hours" required />
              <Field label="Reminder interval (hours)" type="number" min={1} max={24} value={form.reminderIntervalHours} onChange={(event) => setForm({ ...form, reminderIntervalHours: event.target.value })} hint="1 to 24 hours" required />
            </div>
            <div className="flex flex-col-reverse gap-3 border-t border-line pt-5 sm:flex-row sm:items-end sm:justify-between">
              <Button type="button" tone="secondary" className="w-full sm:w-fit" onClick={() => navigate('/app')}>Cancel</Button>
              <div className="grid w-full justify-items-start gap-2 sm:w-fit sm:justify-items-end">
                {!checkIn && <p className="max-w-xs text-sm leading-5 text-muted sm:text-right">We’ll email each contact a confirmation link.</p>}
                <Button type="submit" className="w-full sm:w-fit" disabled={Boolean(busy)}>
                  {busy === '/safety-check-ins' ? 'Saving schedule…' : busy === 'contact' ? 'Sending confirmations…' : checkIn ? 'Save schedule' : 'Create schedule'}
                </Button>
              </div>
            </div>
          </form>
        </section>
      </div>

      {checkIn && <section id="trusted-contacts" tabIndex={-1} aria-labelledby="contacts-heading" className="mt-10 scroll-mt-6 border-t border-line pt-7 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-relay">
        <div className="max-w-3xl">
          <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-2">
            <h2 id="contacts-heading" className="font-display text-2xl text-ink">Trusted contacts</h2>
            <p className="text-sm tabular-nums text-muted">{checkIn.contacts.length} of 10 contacts</p>
          </div>
          <p className="mt-1 text-sm leading-6 text-muted">After the grace period, confirmed contacts receive an alert and a time-limited instructions link. Managing contacts may require a recent sign-in.</p>
        </div>
        <form onSubmit={addContact} className="mt-5 grid max-w-2xl gap-3 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-start">
          <Field
            label="Contact email address"
            type="email"
            autoComplete="email"
            value={contactEmail}
            onChange={(event) => setContactEmail(event.target.value)}
            maxLength={254}
            required
            disabled={Boolean(busy) || checkIn.contacts.length >= 10}
            hint={checkIn.contacts.length >= 10 ? 'Contact limit reached. Remove one to add another.' : 'We’ll send a confirmation link to this address.'}
          />
          <Button type="submit" tone="secondary" className="w-full sm:mt-[1.625rem] sm:w-auto" disabled={Boolean(busy) || checkIn.contacts.length >= 10}>{busy === 'contact' ? 'Sending…' : 'Add contact'}</Button>
        </form>
        {checkIn.contacts.length > 0 && <ul className="mt-6 max-w-2xl divide-y divide-line border-y border-line">
          {checkIn.contacts.map((contact) => <li key={contact.id} className="grid gap-3 py-4 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center">
            <div className="min-w-0">
              <p className="break-all text-sm font-semibold text-ink">{contact.email}</p>
              <p className="mt-2">
                <span className={'inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ' + (contact.confirmedAt ? 'bg-relay-pale text-relay-deep' : 'bg-seal-pale text-ink')}>
                  {contact.confirmedAt ? 'Confirmed' : 'Waiting for email confirmation'}
                </span>
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2 sm:justify-end">
              {!contact.confirmedAt && <Button tone="secondary" size="small" aria-label={`Resend confirmation email to ${contact.email}`} onClick={() => void resendContactConfirmation(contact.id)} disabled={Boolean(busy)}>{busy === '/safety-check-ins/contacts/' + encodeURIComponent(contact.id) + '/resend' ? 'Sending…' : 'Resend email'}</Button>}
              <Button tone="secondary" size="small" aria-label={`Remove ${contact.email}`} className="border-berry/35 bg-berry-pale text-berry-deep hover:border-berry/50 hover:bg-berry/15" onClick={() => setRemoveContactId(contact.id)} disabled={Boolean(busy)}>Remove</Button>
            </div>
          </li>)}
        </ul>}
      </section>}

      <ConfirmDialog
        open={Boolean(removeContactId)}
        title="Remove this contact?"
        confirmLabel="Remove contact"
        danger
        busy={busy.startsWith('/safety-check-ins/contacts/')}
        onCancel={() => setRemoveContactId(null)}
        onConfirm={() => void removeContact()}
      >
        <p>If this is your last confirmed contact, the check-in schedule will stop until someone confirms again. Any active instructions link for this contact will be disabled.</p>
      </ConfirmDialog>
    </section>
  );
};

const PublicLayout = ({ children }: { children: ReactNode }) => (
  <main className="min-h-screen bg-paper px-4 py-8 sm:px-6 sm:py-12">
    <div className="mx-auto w-full max-w-2xl">
      <Brand />
      <div className="mt-8 border-t border-line pt-7">{children}</div>
    </div>
  </main>
);

export const SafetyContactConfirmationPage = ({ token }: { token: string }) => {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<unknown>(null);
  const [confirmed, setConfirmed] = useState(false);
  const confirm = async () => {
    setBusy(true);
    setError(null);
    try {
      await apiRequest<{ confirmed: boolean }>('/safety-check-ins/contacts/confirm', { method: 'POST', body: { token } });
      setConfirmed(true);
    } catch (requestError) {
      setError(requestError);
    } finally {
      setBusy(false);
    }
  };
  return <PublicLayout>
    <h1 className="font-display text-3xl text-ink">{confirmed ? 'Email confirmed' : token ? 'Confirm trusted contact email' : 'Confirmation link unavailable'}</h1>
    {confirmed ? (
      <div className="mt-4 max-w-xl">
        <Notice tone="success">You can receive an alert and a time-limited instructions link if the person misses a check-in and their grace period ends.</Notice>
      </div>
    ) : token ? <>
      <p className="mt-3 max-w-xl text-sm leading-6 text-muted">If the person misses a check-in and their grace period ends, you’ll receive an alert and a time-limited link to their instructions.</p>
      {error && <div className="mt-5 max-w-xl"><Notice tone="error" title="This link could not be confirmed">{messageForError(error, 'The link may have expired. Ask the person who invited you to send a new confirmation email.')}</Notice></div>}
      <Button className="mt-6" onClick={() => void confirm()} disabled={busy} aria-busy={busy}>{busy ? 'Confirming…' : error ? 'Try again' : 'Confirm email'}</Button>
    </> : (
      <div className="mt-4 max-w-xl">
        <Notice tone="warning" title="This link is incomplete">Ask the person who invited you to send a new confirmation email.</Notice>
      </div>
    )}
    <p className="mt-5 max-w-xl border-l-2 border-seal pl-4 text-sm leading-6 text-muted"><strong className="font-semibold text-ink">A missed check-in is a reason to check on the person, not proof of an emergency.</strong> RelayVault is not an emergency-response service.</p>
  </PublicLayout>;
};

export const SafetyReleasePage = ({ token }: { token: string }) => {
  const [release, setRelease] = useState<SafetyRelease | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<unknown>(null);
  const releasedHeadingRef = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    if (release) releasedHeadingRef.current?.focus();
  }, [release]);
  const openInstructions = async () => {
    setBusy(true);
    setError(null);
    try {
      const response = await apiRequest<{ handoff: SafetyRelease }>('/safety-check-ins/redeem/' + encodeURIComponent(token), { method: 'POST' });
      setRelease(response.handoff);
    } catch (requestError) {
      setError(requestError);
    } finally {
      setBusy(false);
    }
  };
  return <PublicLayout>
    <h1 className="font-display text-3xl text-ink">Check-in instructions</h1>
    {!release && token && <p className="mt-3 max-w-xl text-sm leading-6 text-muted">A trusted contact sent you this time-limited link. Open it only if you’re the intended recipient.</p>}
    {token && <div className="mt-4 max-w-xl">
      <Notice tone="warning" title="Check on the person directly">A missed check-in isn’t proof of an emergency. RelayVault isn’t an emergency-response service.</Notice>
    </div>}
    {release ? (
      <section className="mt-4 border border-line bg-white p-5 sm:p-7" aria-labelledby="released-title">
        <p className="text-sm text-muted">Shared by {release.ownerName || 'a RelayVault member'}</p>
        <h2 id="released-title" ref={releasedHeadingRef} tabIndex={-1} className="mt-1 break-words rounded-sm font-display text-2xl text-ink focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-relay">{release.title}</h2>
        <p className="mt-4 whitespace-pre-wrap break-words text-sm leading-7 text-ink">{release.instructions}</p>
        <p className="mt-6 border-t border-line pt-4 text-sm leading-6 text-muted"><strong className="font-semibold text-ink">Link expires</strong> <time dateTime={release.expiresAt}>{formattedDate(release.expiresAt)}</time> (your local time). Anyone who has it can view these instructions, so keep it private.</p>
      </section>
    ) : token ? (
      <>
        {error && <div className="mt-4 max-w-xl"><Notice tone="error" title="Instructions are unavailable">{messageForError(error, 'This link may have expired or been disabled.')}</Notice></div>}
        <Button className="mt-6 w-full sm:w-fit" onClick={() => void openInstructions()} disabled={busy} aria-busy={busy}>{busy ? 'Opening…' : error ? 'Try again' : 'Open instructions'}</Button>
      </>
    ) : (
      <div className="mt-4 max-w-xl">
        <Notice tone="warning" title="This link is incomplete">Ask the person who shared the instructions to send you a new link.</Notice>
      </div>
    )}
  </PublicLayout>;
};

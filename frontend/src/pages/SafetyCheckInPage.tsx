import { useCallback, useEffect, useState, type FormEvent, type ReactNode } from 'react';
import { AppShell } from '../components/layout/AppShell';
import { Brand } from '../components/layout/Brand';
import { PageHeading } from '../components/layout/PageHeading';
import { Button } from '../components/form/Button';
import { Field, TextareaField } from '../components/form/Field';
import { Notice } from '../components/feedback/Notice';
import { LoadingState } from '../components/feedback/LoadingState';
import { ConfirmDialog } from '../components/feedback/ConfirmDialog';
import { ApiError, messageForError } from '../lib/errors/api-error';
import { apiRequest } from '../lib/api/client';
import { useSession } from '../app/providers/SessionProvider';
import { navigate } from '../lib/navigation';
import type { SafetyCheckIn, SafetyRelease } from '../types';

type ScheduleForm = {
  cadence: 'daily' | 'weekly';
  dayOfWeek: string;
  checkInTime: string;
  timeZone: string;
  gracePeriodHours: string;
  reminderIntervalHours: string;
  instructionsTitle: string;
  instructions: string;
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
  instructionsTitle: 'Instructions for my trusted contacts',
  instructions: '',
});

const formFromCheckIn = (checkIn: SafetyCheckIn): ScheduleForm => ({
  cadence: checkIn.cadence,
  dayOfWeek: String(checkIn.dayOfWeek ?? new Date().getDay()),
  checkInTime: checkIn.checkInTime,
  timeZone: checkIn.timeZone,
  gracePeriodHours: String(checkIn.gracePeriodHours),
  reminderIntervalHours: String(checkIn.reminderIntervalHours),
  instructionsTitle: checkIn.instructionsTitle,
  instructions: checkIn.instructions,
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

const statusCopy: Record<SafetyCheckIn['status'], { label: string; tone: 'info' | 'success' | 'warning' }> = {
  setup: { label: 'Finish setup', tone: 'info' },
  active: { label: 'On schedule', tone: 'success' },
  grace: { label: 'Check-in overdue', tone: 'warning' },
  released: { label: 'Alerts queued', tone: 'warning' },
  paused: { label: 'Paused', tone: 'info' },
};

const Timeline = ({ checkIn }: { checkIn: SafetyCheckIn }) => {
  const currentStep = checkIn.status === 'released' ? 2 : checkIn.status === 'grace' ? 1 : 0;
  const steps = [
    { title: 'Scheduled check-in', detail: checkIn.status === 'setup' ? 'Confirm a contact to start your schedule.' : checkIn.status === 'paused' ? 'The schedule is paused.' : checkIn.status === 'grace' || checkIn.status === 'released' ? `Was due ${formattedDate(checkIn.nextCheckInAt, checkIn.timeZone)}.` : formattedDate(checkIn.nextCheckInAt, checkIn.timeZone) },
    { title: 'Reminder and grace period', detail: checkIn.status === 'paused' ? 'No reminders while paused.' : checkIn.status === 'setup' ? `Your grace period will last ${checkIn.gracePeriodHours} hours.` : checkIn.status === 'grace' ? `Grace period ends ${formattedDate(checkIn.graceEndsAt, checkIn.timeZone)}.` : checkIn.status === 'released' ? 'The grace period ended.' : `If missed, reminders continue for ${checkIn.gracePeriodHours} hours.` },
    { title: 'Trusted contacts notified', detail: checkIn.status === 'released' ? `Fresh links expire ${formattedDate(checkIn.releaseLinksExpireAt, checkIn.timeZone)}.` : checkIn.status === 'paused' ? 'No contact alerts while paused.' : 'Only confirmed contacts receive an instructions link after the grace period.' },
  ];
  return (
    <ol aria-label="What happens after a check-in is missed" className="mt-6">
      {steps.map((step, index) => {
        const complete = index < currentStep;
        const current = index === currentStep;
        return (
          <li key={step.title} className="relative grid grid-cols-[1.25rem_minmax(0,1fr)] gap-3 pb-5 last:pb-0">
            {index < steps.length - 1 && <span aria-hidden="true" className={'absolute left-[0.57rem] top-5 h-full w-px ' + (complete ? 'bg-relay/55' : 'bg-line')} />}
            <span aria-hidden="true" className={'relative mt-0.5 grid h-5 w-5 place-items-center rounded-full border text-[0.65rem] ' + (current ? 'border-relay bg-relay text-white' : complete ? 'border-relay bg-relay-pale text-relay-deep' : 'border-line bg-white text-muted')}>
              {complete ? '✓' : index + 1}
            </span>
            <div>
              <p className={'text-sm font-semibold ' + (current ? 'text-ink' : 'text-muted')}>{step.title}</p>
              <p className="mt-1 text-sm leading-5 text-muted">{step.detail}</p>
            </div>
          </li>
        );
      })}
    </ol>
  );
};

const selectClass = 'min-h-11 w-full rounded-control border border-line bg-white px-3.5 py-2.5 text-base text-ink focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-relay';

export const SafetyCheckInPage = () => {
  const session = useSession();
  const [checkIn, setCheckIn] = useState<SafetyCheckIn | null>(null);
  const [form, setForm] = useState<ScheduleForm>(emptyForm);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<unknown>(null);
  const [actionError, setActionError] = useState<unknown>(null);
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState('');
  const [reauthBusy, setReauthBusy] = useState(false);
  const [contactEmail, setContactEmail] = useState('');
  const [snoozeHours, setSnoozeHours] = useState('24');
  const [resumeDate, setResumeDate] = useState('');
  const [removeContactId, setRemoveContactId] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const response = await apiRequest<{ checkIn: SafetyCheckIn | null }>('/safety-check-ins', { auth: true });
      setCheckIn(response.checkIn);
      setForm(response.checkIn ? formFromCheckIn(response.checkIn) : emptyForm());
    } catch (error) {
      setLoadError(error);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { void load(); }, [load]);

  const mutate = async (path: string, body: unknown, method: string, successMessage: string) => {
    setBusy(path);
    setActionError(null);
    setNotice('');
    try {
      const response = await apiRequest<{ checkIn: SafetyCheckIn }>(path, { auth: true, method, body });
      setCheckIn(response.checkIn);
      if (path === '/safety-check-ins') setForm(formFromCheckIn(response.checkIn));
      setNotice(successMessage);
      setRemoveContactId(null);
    } catch (error) {
      setActionError(error);
    } finally {
      setBusy('');
    }
  };

  const saveSchedule = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const hasConfirmedContact = Boolean(checkIn?.contacts.some((contact) => contact.confirmedAt));
    const successMessage = checkIn?.status === 'paused'
      ? 'Routine saved. Check-ins remain paused.'
      : hasConfirmedContact
        ? 'Routine saved. Your next check-in cycle has been reset.'
        : 'Routine saved. Check-ins will start after at least one trusted contact confirms their email.';
    await mutate('/safety-check-ins', {
      cadence: form.cadence,
      dayOfWeek: form.cadence === 'weekly' ? Number(form.dayOfWeek) : null,
      checkInTime: form.checkInTime,
      timeZone: form.timeZone.trim(),
      gracePeriodHours: Number(form.gracePeriodHours),
      reminderIntervalHours: Number(form.reminderIntervalHours),
      instructionsTitle: form.instructionsTitle,
      instructions: form.instructions,
    }, 'PUT', successMessage);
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
    setNotice('');
    try {
      const response = await apiRequest<{ checkIn: SafetyCheckIn }>('/safety-check-ins/contacts', {
        auth: true,
        method: 'POST',
        body: { email: contactEmail },
      });
      setCheckIn(response.checkIn);
      setContactEmail('');
      setNotice('Confirmation email queued. This contact will be eligible for release links after confirming.');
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
    await mutate('/safety-check-ins/pause', { resumeAt }, 'POST', resumeAt ? 'Check-ins paused until your return date.' : 'Check-ins paused. Resume them when you are ready.');
    setResumeDate('');
  };

  if (loading) return <AppShell section="check-ins"><LoadingState label="Loading your check-in schedule" /></AppShell>;
  if (loadError) return (
    <AppShell section="check-ins">
      <PageHeading title="Scheduled check-ins" description="A missed check-in is a reason to check on someone, not proof of an emergency." />
      <Notice tone="error" title="Your check-in schedule could not be loaded" requestId={loadError instanceof ApiError ? loadError.requestId : undefined}>{messageForError(loadError, 'Check your connection and try again.')}</Notice>
      <Button tone="secondary" className="mt-4" onClick={() => void load()}>Try again</Button>
    </AppShell>
  );

  return (
    <AppShell section="check-ins">
      <PageHeading title="Scheduled check-ins" description="Set a recurring time to check in. If you miss it, RelayVault sends reminders, waits through your grace period, then alerts confirmed contacts with the instructions you chose." />
      <Notice tone="info" title="A missed check-in is a prompt to check in">
        <p>It does not prove that anything is wrong. Reminders and your grace period help reduce false alarms. RelayVault is not an emergency-response service.</p>
      </Notice>

      {notice && <div className="mt-4"><Notice tone="success">{notice}</Notice></div>}
      {actionError !== null && <div className="mt-4">
        <Notice
          tone="error"
          title={actionError instanceof ApiError && actionError.code === 'RECENT_AUTH_REQUIRED' ? 'Recent sign-in required' : 'That change could not be saved'}
          requestId={actionError instanceof ApiError && actionError.code !== 'RECENT_AUTH_REQUIRED' ? actionError.requestId : undefined}
        >
          {actionError instanceof ApiError && actionError.code === 'RECENT_AUTH_REQUIRED' ? (
            <>
              <p>For your security, changing a saved routine or managing trusted contacts requires a recent sign-in. Your saved schedule and current links are unchanged. Unsaved entries will be cleared when you sign out.</p>
              <Button type="button" tone="secondary" size="small" className="mt-3" disabled={reauthBusy} onClick={() => void signInAgain()}>
                {reauthBusy ? 'Signing out…' : 'Sign out and sign in again'}
              </Button>
            </>
          ) : messageForError(actionError, 'Try again shortly.')}
        </Notice>
      </div>}

      <div className="mt-7 grid items-start gap-9 lg:grid-cols-[minmax(0,1.05fr)_minmax(19rem,.95fr)] lg:gap-12">
        <section aria-labelledby="status-heading">
          <div className="flex flex-wrap items-start justify-between gap-4 border-b border-line pb-4">
            <div>
              <h2 id="status-heading" className="font-display text-2xl text-ink">Your check-in</h2>
              <p className="mt-1 text-sm text-muted">{checkIn ? `Repeats ${checkIn.cadence === 'daily' ? 'every day' : `every ${weekdays[checkIn.dayOfWeek ?? 0]}`}` : 'No schedule saved yet'}</p>
            </div>
            {checkIn && <span className={'rounded-control border px-3 py-1.5 text-sm font-semibold ' + (statusCopy[checkIn.status].tone === 'success' ? 'border-relay/35 bg-relay-pale text-relay-deep' : statusCopy[checkIn.status].tone === 'warning' ? 'border-seal/55 bg-seal-pale text-ink' : 'border-line bg-white text-muted')}>{statusCopy[checkIn.status].label}</span>}
          </div>

          {checkIn ? (
            <>
              {checkIn.status === 'setup' && <p className="mt-4 max-w-xl text-sm leading-6 text-muted">Save your routine and add at least one contact. Check-ins begin after a contact confirms their email.</p>}
              {checkIn.status === 'active' && <p className="mt-4 text-sm leading-6 text-muted">Next check-in by <strong className="font-semibold text-ink">{formattedDate(checkIn.nextCheckInAt, checkIn.timeZone)}</strong> ({checkIn.timeZone}).</p>}
              {checkIn.status === 'grace' && <p className="mt-4 text-sm leading-6 text-ink">Your check-in was missed. You can check in or snooze before <strong>{formattedDate(checkIn.graceEndsAt, checkIn.timeZone)}</strong>. This is a reason for your contacts to check on you, not proof of an emergency.</p>}
              {checkIn.status === 'released' && <p className="mt-4 text-sm leading-6 text-ink">RelayVault queued an alert and a fresh instructions link for each confirmed contact. Check in now to disable those links. They expire <strong>{formattedDate(checkIn.releaseLinksExpireAt, checkIn.timeZone)}</strong>.</p>}
              {checkIn.status === 'paused' && <p className="mt-4 text-sm leading-6 text-muted">No reminders or contact alerts will be sent while paused{checkIn.resumeAt ? ` until ${formattedDate(checkIn.resumeAt, checkIn.timeZone)}` : ''}.</p>}
              <Timeline checkIn={checkIn} />
              {checkIn.status !== 'setup' && checkIn.status !== 'paused' && (
                <div className="mt-7 border-t border-line pt-5">
                  <div className="flex flex-col gap-4 sm:flex-row sm:items-end">
                    <Button onClick={() => void mutate('/safety-check-ins/check-in', undefined, 'POST', 'You are marked OK. Your next check-in is scheduled.') } disabled={Boolean(busy)}>
                      {busy === '/safety-check-ins/check-in' ? 'Saving…' : 'I’m OK'}
                    </Button>
                    <div className="grid min-w-40 gap-1.5">
                      <label htmlFor="snooze-hours" className="text-sm font-semibold text-ink">Need more time?</label>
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
                  <form onSubmit={pause} className="mt-5 grid gap-3 border-l-2 border-seal pl-4 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-end">
                    <Field label="Pause until (optional)" type="datetime-local" value={resumeDate} onChange={(event) => setResumeDate(event.target.value)} hint="Leave blank to pause until you resume manually. Uses your device’s time zone." />
                    <Button tone="secondary" type="submit" disabled={Boolean(busy)}>{busy === '/safety-check-ins/pause' ? 'Pausing…' : 'Pause check-ins'}</Button>
                  </form>
                </div>
              )}
              {checkIn.status === 'paused' && <Button className="mt-6" onClick={() => void mutate('/safety-check-ins/resume', undefined, 'POST', 'Check-ins resumed.') } disabled={Boolean(busy)}>{busy === '/safety-check-ins/resume' ? 'Resuming…' : 'Resume check-ins'}</Button>}
            </>
          ) : (
            <div className="mt-5 border-l-2 border-relay pl-4">
              <p className="text-sm leading-6 text-muted">Choose when we should check in with you and what your trusted contacts can see if you miss it.</p>
              <p className="mt-3 text-sm font-semibold text-ink">The routine starts only after at least one contact confirms their email.</p>
            </div>
          )}
        </section>

        <section aria-labelledby="routine-heading" className="border-t border-line pt-5 lg:border-l lg:border-t-0 lg:pl-8 lg:pt-0">
          <div className="mb-5">
            <h2 id="routine-heading" className="font-display text-2xl text-ink">Your routine</h2>
            <p className="mt-1 text-sm leading-5 text-muted">Saving changes starts a new check-in cycle. Your time zone keeps the chosen local time through seasonal clock changes.</p>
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
            <Field label="Instructions title" value={form.instructionsTitle} onChange={(event) => setForm({ ...form, instructionsTitle: event.target.value })} maxLength={120} required />
            <TextareaField label="Instructions for your contacts" value={form.instructions} onChange={(event) => setForm({ ...form, instructions: event.target.value })} maxLength={20_000} required hint="Encrypted while stored. These instructions are shared only after the grace period, through a fresh link that expires after 72 hours." />
            <Button type="submit" className="sm:w-fit" disabled={Boolean(busy)}>{busy === '/safety-check-ins' ? 'Saving…' : checkIn ? 'Save routine' : 'Create routine'}</Button>
          </form>
        </section>
      </div>

      <section aria-labelledby="contacts-heading" className="mt-10 border-t border-line pt-7">
        <div className="max-w-2xl">
          <h2 id="contacts-heading" className="font-display text-2xl text-ink">Trusted contacts</h2>
          <p className="mt-1 text-sm leading-6 text-muted">Contacts must confirm their email before receiving an alert or instructions link. Managing contacts requires a recent sign-in. You can add up to 10.</p>
        </div>
        <form onSubmit={addContact} className="mt-5 grid max-w-2xl gap-3 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-end">
          <Field label="Contact email address" type="email" autoComplete="email" value={contactEmail} onChange={(event) => setContactEmail(event.target.value)} maxLength={254} required disabled={!checkIn || Boolean(busy) || checkIn.contacts.length >= 10} hint={!checkIn ? 'Save your routine before adding contacts.' : checkIn.contacts.length >= 10 ? 'You can add up to 10 contacts.' : undefined} />
          <Button type="submit" tone="secondary" disabled={!checkIn || Boolean(busy) || checkIn.contacts.length >= 10}>{busy === 'contact' ? 'Sending…' : 'Add contact'}</Button>
        </form>
        {checkIn && checkIn.contacts.length > 0 && <ul className="mt-6 max-w-2xl divide-y divide-line border-y border-line">
          {checkIn.contacts.map((contact) => <li key={contact.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
            <div className="min-w-0">
              <p className="break-all text-sm font-semibold text-ink">{contact.email}</p>
              <p className="mt-1 text-sm text-muted">{contact.confirmedAt ? 'Confirmed' : 'Waiting for email confirmation'}</p>
            </div>
            <div className="flex items-center gap-1">
              {!contact.confirmedAt && <Button tone="quiet" size="small" onClick={() => void resendContactConfirmation(contact.id)} disabled={Boolean(busy)}>{busy.endsWith('/resend') ? 'Sending…' : 'Resend email'}</Button>}
              <Button tone="quiet" size="small" className="text-berry" onClick={() => setRemoveContactId(contact.id)} disabled={Boolean(busy)}>Remove</Button>
            </div>
          </li>)}
        </ul>}
        {checkIn && checkIn.contacts.length === 0 && <p className="mt-5 border-y border-dashed border-line py-5 text-sm text-muted">No contacts added yet. Add someone you trust, then ask them to confirm the email.</p>}
      </section>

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
    </AppShell>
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
    <h1 className="font-display text-3xl text-ink">Confirm trusted contact email</h1>
    <p className="mt-3 max-w-xl text-sm leading-6 text-muted">Confirm that this email address can receive an alert and a time-limited instructions link if someone misses a scheduled check-in.</p>
    {confirmed ? <div className="mt-6"><Notice tone="success" title="Email confirmed">You can receive check-in updates and a fresh instructions link if the person misses a check-in and their grace period ends.</Notice></div> : <>
      {error && <div className="mt-5"><Notice tone="error" title="This link could not be confirmed">{messageForError(error, 'The link may have expired. Ask the sender to add your email again.')}</Notice></div>}
      <Button className="mt-6" onClick={() => void confirm()} disabled={busy || !token}>{busy ? 'Confirming…' : 'Confirm this email'}</Button>
      <p className="mt-5 text-sm leading-6 text-muted">A missed check-in is a reason to check on someone, not proof of an emergency. RelayVault is not an emergency-response service.</p>
    </>}
  </PublicLayout>;
};

export const SafetyReleasePage = ({ token }: { token: string }) => {
  const [release, setRelease] = useState<SafetyRelease | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<unknown>(null);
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
    {!release ? <>
      <p className="mt-3 max-w-xl text-sm leading-6 text-muted">A trusted contact has shared instructions through this time-limited RelayVault link. Open them only if you are the intended recipient.</p>
      <Notice tone="info" title="A missed check-in is not proof of an emergency" >Please try to contact the person directly. RelayVault is not an emergency-response service.</Notice>
      {error && <div className="mt-4"><Notice tone="error" title="Instructions are unavailable">{messageForError(error, 'This link may have expired or been disabled.')}</Notice></div>}
      <Button className="mt-6" onClick={() => void openInstructions()} disabled={busy || !token}>{busy ? 'Opening…' : 'Open instructions'}</Button>
    </> : <section className="mt-6 border border-line bg-white p-5 sm:p-7" aria-labelledby="released-title">
      <p className="text-sm text-muted">Shared by {release.ownerName || 'a RelayVault member'}</p>
      <h2 id="released-title" className="mt-1 break-words font-display text-2xl text-ink">{release.title}</h2>
      <p className="mt-4 whitespace-pre-wrap break-words text-sm leading-7 text-ink">{release.instructions}</p>
      <p className="mt-6 border-t border-line pt-4 text-sm leading-6 text-muted">This link expires {formattedDate(release.expiresAt)}. Anyone with the link can open these instructions until it expires. Do not forward it.</p>
    </section>}
  </PublicLayout>;
};

import { useCallback, useEffect, useMemo, useState } from 'react';
import { AppShell } from '../components/layout/AppShell';
import { PageHeading } from '../components/layout/PageHeading';
import { Button } from '../components/form/Button';
import { Field } from '../components/form/Field';
import { Notice } from '../components/feedback/Notice';
import { LoadingState } from '../components/feedback/LoadingState';
import { HandoffStatus } from '../components/handoff/HandoffStatus';
import { formatDateTime } from '../components/handoff/HandoffList';
import { ApiError, messageForError } from '../lib/errors/api-error';
import { apiRequest } from '../lib/api/client';
import { navigate } from '../lib/navigation';
import type { Handoff, SafetyCheckIn } from '../types';

type LoadState = 'loading' | 'ready';
type InstructionKind = 'share' | 'check-in';
type SortBy = 'updated' | 'title';
type StatusTone = 'info' | 'success' | 'warning' | 'error';

type InstructionItem = {
  id: string;
  kind: InstructionKind;
  kindLabel: string;
  title: string;
  people: string;
  status: string;
  statusTone?: StatusTone;
  handoffStatus?: Handoff['status'];
  updatedAt: string | null;
  nextEvent: string;
  href: string;
  searchText: string;
};

const PAGE_SIZE = 10;
const toneClasses: Record<StatusTone, string> = {
  info: 'bg-paper text-muted',
  success: 'bg-relay-pale text-relay-deep',
  warning: 'bg-seal-pale text-ink',
  error: 'bg-berry-pale text-berry-deep',
};

const formatRoutineDateTime = (value: string, timeZone: string) => {
  try {
    const date = new Date(value);
    if (!Number.isFinite(date.getTime())) return 'Date unavailable';
    return new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short', timeZone }).format(date) + ' (' + timeZone + ')';
  } catch {
    return formatDateTime(value);
  }
};

const routineStatus = (checkIn: SafetyCheckIn | null) => {
  if (!checkIn) return { label: 'Not set up', tone: 'info' as const };
  if (checkIn.status === 'setup') return {
    label: checkIn.contacts.length ? 'Waiting for confirmation' : 'Setup incomplete',
    tone: 'info' as const,
  };
  if (checkIn.status === 'active') return { label: 'On schedule', tone: 'success' as const };
  if (checkIn.status === 'grace') return { label: 'Check-in overdue', tone: 'warning' as const };
  if (checkIn.status === 'released') return { label: 'Instructions released', tone: 'warning' as const };
  return { label: 'Paused', tone: 'info' as const };
};

const routineNextEvent = (checkIn: SafetyCheckIn | null) => {
  if (!checkIn) return 'Choose a schedule to begin';
  if (checkIn.status === 'active' && checkIn.nextCheckInAt) return 'Next check-in ' + formatRoutineDateTime(checkIn.nextCheckInAt, checkIn.timeZone);
  if (checkIn.status === 'grace' && checkIn.graceEndsAt) return 'Grace period ends ' + formatRoutineDateTime(checkIn.graceEndsAt, checkIn.timeZone);
  if (checkIn.status === 'released' && checkIn.releaseLinksExpireAt) return 'Links expire ' + formatRoutineDateTime(checkIn.releaseLinksExpireAt, checkIn.timeZone);
  if (checkIn.status === 'paused') return checkIn.resumeAt ? 'Paused until ' + formatRoutineDateTime(checkIn.resumeAt, checkIn.timeZone) : 'Paused until resumed';
  return checkIn.contacts.length ? 'Starts after a contact confirms' : 'Add a trusted contact to start';
};

const routinePeople = (checkIn: SafetyCheckIn | null) => {
  if (!checkIn) return 'Add contacts after saving';
  const confirmed = checkIn.contacts.filter((contact) => contact.confirmedAt).length;
  if (!checkIn.contacts.length) return 'No trusted contacts';
  return confirmed + ' confirmed of ' + checkIn.contacts.length + ' contacts';
};

export const EmptyDashboardState = () => (
  <section className="grid min-h-[320px] place-items-center border border-dashed border-line bg-white px-5 py-12 text-center">
    <div className="max-w-md">
      <h2 className="font-display text-2xl text-ink">No instructions yet</h2>
      <p className="mt-2 text-sm leading-6 text-muted">Prepare instructions to share directly or release after a missed check-in.</p>
      <Button className="mt-6" onClick={() => navigate('/app/handoffs/new')}>Create instructions</Button>
    </div>
  </section>
);

const toHandoffItem = (handoff: Handoff): InstructionItem => {
  const status = handoff.status === 'active' && Date.parse(handoff.expiresAt) <= Date.now()
    ? 'expired'
    : handoff.status;
  return {
    id: handoff.id,
    kind: 'share',
    kindLabel: 'Share directly',
    title: handoff.title,
    people: handoff.recipientEmails.length + (handoff.recipientEmails.length === 1 ? ' recipient' : ' recipients'),
    status: status === 'viewed' ? 'Opened' : status.charAt(0).toUpperCase() + status.slice(1),
    handoffStatus: status,
    updatedAt: handoff.updatedAt,
    nextEvent: 'Expires ' + formatDateTime(handoff.expiresAt),
    href: '/app/handoffs/' + handoff.id,
    searchText: [handoff.title, ...handoff.recipientEmails, 'share directly', status].join(' ').toLocaleLowerCase(),
  };
};

const toRoutineItem = (checkIn: SafetyCheckIn | null, error?: unknown): InstructionItem => {
  const status = routineStatus(checkIn);
  const title = checkIn?.instructionsTitle || 'Scheduled instructions';
  const statusLabel = error ? 'Status unavailable' : status.label;
  return {
    id: 'scheduled-instructions',
    kind: 'check-in',
    kindLabel: 'After a missed check-in',
    title,
    people: error ? 'Unavailable' : routinePeople(checkIn),
    status: statusLabel,
    statusTone: error ? 'error' : status.tone,
    updatedAt: checkIn?.updatedAt || null,
    nextEvent: error ? 'Try again to load this schedule' : routineNextEvent(checkIn),
    href: '/app/handoffs/new?kind=check-in',
    searchText: [title, checkIn?.contacts.map((contact) => contact.email).join(' ') || '', 'after a missed check-in', statusLabel].join(' ').toLocaleLowerCase(),
  };
};

export const DashboardPage = () => {
  const [handoffs, setHandoffs] = useState<Handoff[]>([]);
  const [checkIn, setCheckIn] = useState<SafetyCheckIn | null>(null);
  const [state, setState] = useState<LoadState>('loading');
  const [handoffError, setHandoffError] = useState<unknown>(null);
  const [checkInError, setCheckInError] = useState<unknown>(null);
  const [search, setSearch] = useState('');
  const [kindFilter, setKindFilter] = useState<'all' | InstructionKind>('all');
  const [sortBy, setSortBy] = useState<SortBy>('updated');
  const [page, setPage] = useState(1);

  const query = search.trim().toLocaleLowerCase();
  const items = useMemo(() => {
    const all = [
      ...handoffs.map(toHandoffItem),
      toRoutineItem(checkIn, checkInError || undefined),
    ];
    return all
      .filter((item) => kindFilter === 'all' || item.kind === kindFilter)
      .filter((item) => !query || item.searchText.includes(query))
      .sort((left, right) => {
        return sortBy === 'title'
          ? left.title.localeCompare(right.title, undefined, { sensitivity: 'base', numeric: true })
          : (Date.parse(right.updatedAt || '') || 0) - (Date.parse(left.updatedAt || '') || 0);
      });
  }, [handoffs, checkIn, checkInError, kindFilter, query, sortBy]);

  const pageCount = Math.ceil(items.length / PAGE_SIZE);
  const currentPage = Math.min(page, Math.max(pageCount, 1));
  const pageItems = items.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);

  const load = useCallback(async () => {
    setState('loading');
    setHandoffError(null);
    setCheckInError(null);
    setHandoffs([]);
    setCheckIn(null);
    const [handoffResult, checkInResult] = await Promise.allSettled([
      apiRequest<{ handoffs: Handoff[] }>('/handoffs', { auth: true }),
      apiRequest<{ checkIn: SafetyCheckIn | null }>('/safety-check-ins', { auth: true }),
    ]);
    if (handoffResult.status === 'fulfilled') setHandoffs(handoffResult.value.handoffs);
    else setHandoffError(handoffResult.reason);
    if (checkInResult.status === 'fulfilled') setCheckIn(checkInResult.value.checkIn);
    else setCheckInError(checkInResult.reason);
    setPage(1);
    setState('ready');
  }, []);

  useEffect(() => { void load(); }, [load]);

  const pageSummary = items.length === 0
    ? 'No instructions match your search.'
    : 'Showing ' + ((currentPage - 1) * PAGE_SIZE + 1) + '–' + Math.min(currentPage * PAGE_SIZE, items.length) + ' of ' + items.length + (items.length === 1 ? ' instruction' : ' instructions');

  return (
    <AppShell>
      <PageHeading
        title="Instructions"
        description="Share instructions directly, or make them available to confirmed contacts after a missed check-in and grace period."
        action={<Button onClick={() => navigate('/app/handoffs/new')}>Create instructions</Button>}
      />
      <p className="mt-4 max-w-3xl border-l-2 border-seal pl-4 text-sm leading-6 text-muted">
        A missed check-in is a reason for trusted contacts to check on you, not proof of an emergency. RelayVault is not an emergency-response service.
      </p>

      {state === 'loading' && <div className="mt-7"><LoadingState label="Loading your instructions" /></div>}
      {state === 'ready' && handoffError !== null && <div className="mt-6">
        <Notice tone="error" title="Shared instructions could not be loaded" requestId={handoffError instanceof ApiError ? handoffError.requestId : undefined}>
          {messageForError(handoffError, 'Check your connection and try again.')}
          <Button tone="secondary" size="small" className="mt-3" onClick={() => void load()}>Try again</Button>
        </Notice>
      </div>}
      {state === 'ready' && checkInError !== null && <div className="mt-4">
        <Notice tone="error" title="Scheduled instructions could not be loaded" requestId={checkInError instanceof ApiError ? checkInError.requestId : undefined}>
          {messageForError(checkInError, 'Check your connection and try again.')}
          <Button tone="secondary" size="small" className="mt-3" onClick={() => void load()}>Try again</Button>
        </Notice>
      </div>}

      {state === 'ready' && <section aria-labelledby="instructions-list-heading" className="mt-8">
        <div className="mb-4 flex flex-wrap items-end justify-between gap-4 border-b border-line pb-4">
          <div>
            <h2 id="instructions-list-heading" className="font-display text-2xl text-ink">Your instructions</h2>
            <p className="mt-1 text-sm leading-5 text-muted">Each entry shows when and how people can access it.</p>
          </div>
        </div>

        <div className="mb-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-[minmax(0,1fr)_minmax(11rem,13rem)_minmax(11rem,13rem)]">
          <div className="min-w-0 sm:col-span-2 lg:col-span-1">
            <Field
              label="Search instructions"
              type="search"
              placeholder="Title or recipient email"
              value={search}
              className="min-w-0"
              onChange={(event) => { setSearch(event.target.value); setPage(1); }}
            />
          </div>
          <div className="grid gap-1.5">
            <label htmlFor="instruction-kind-filter" className="text-sm font-semibold text-ink">Release method</label>
            <select id="instruction-kind-filter" value={kindFilter} onChange={(event) => { setKindFilter(event.target.value as typeof kindFilter); setPage(1); }} className="min-h-11 w-full min-w-0 rounded-control border border-line bg-white px-3 text-base text-ink focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-relay">
              <option value="all">All instructions</option>
              <option value="share">Share directly</option>
              <option value="check-in">After a missed check-in</option>
            </select>
          </div>
          <div className="grid gap-1.5">
            <label htmlFor="instruction-sort" className="text-sm font-semibold text-ink">Sort by</label>
            <select id="instruction-sort" value={sortBy} onChange={(event) => { setSortBy(event.target.value as SortBy); setPage(1); }} className="min-h-11 w-full min-w-0 rounded-control border border-line bg-white px-3 text-base text-ink focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-relay">
              <option value="updated">Recently updated</option>
              <option value="title">Title</option>
            </select>
          </div>
        </div>

        <div className="mb-3 flex min-h-9 items-center justify-between gap-3">
          <p className="text-sm text-muted" role="status" aria-live="polite">{pageSummary}</p>
          {(query || kindFilter !== 'all') && <Button tone="quiet" size="small" className="text-muted underline underline-offset-4" onClick={() => { setSearch(''); setKindFilter('all'); setPage(1); }}>Clear filters</Button>}
        </div>

        {items.length === 0 ? (
          <div className="border-y border-line bg-white px-5 py-10 text-center">
            <p className="text-sm text-muted">Try another title, email address, or release method.</p>
          </div>
        ) : (
          <div role="region" aria-label="Instructions list" tabIndex={0} className="overflow-x-auto border-y border-line focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-relay">
            <table className="w-full min-w-[58rem] border-collapse text-left">
              <caption className="sr-only">Your instructions</caption>
              <thead className="bg-white text-sm leading-5 text-ink">
                <tr className="border-b border-line">
                  <th scope="col" className="whitespace-nowrap px-4 py-3 font-semibold">Release method</th>
                  <th scope="col" className="whitespace-nowrap px-4 py-3 font-semibold">Title</th>
                  <th scope="col" className="whitespace-nowrap px-4 py-3 font-semibold">Recipients</th>
                  <th scope="col" className="whitespace-nowrap px-4 py-3 font-semibold">Status</th>
                  <th scope="col" className="whitespace-nowrap px-4 py-3 font-semibold">Updated</th>
                  <th scope="col" className="whitespace-nowrap px-4 py-3 font-semibold">Next event or expiry</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {pageItems.map((item) => <tr key={item.id} className="bg-paper align-top">
                  <td className="px-4 py-4 text-sm leading-5 text-muted">{item.kindLabel}</td>
                  <th scope="row" className="min-w-[13rem] px-4 py-4 text-left font-normal">
                    <a href={item.href} onClick={(event) => {
                      if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
                      event.preventDefault();
                      navigate(item.href);
                    }} className="rounded-sm text-sm font-semibold leading-5 text-ink underline-offset-4 hover:text-relay-deep hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-relay">
                      {item.title}
                    </a>
                  </th>
                  <td className="px-4 py-4 text-sm leading-5 text-muted">{item.people}</td>
                  <td className="whitespace-nowrap px-4 py-4">
                    {item.handoffStatus ? <HandoffStatus status={item.handoffStatus} /> : <span className={'inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ' + toneClasses[item.statusTone || 'info']}>{item.status}</span>}
                  </td>
                  <td className="whitespace-nowrap px-4 py-4 text-sm leading-5 text-muted">{item.updatedAt ? formatDateTime(item.updatedAt) : '—'}</td>
                  <td className="min-w-[12rem] px-4 py-4 text-sm leading-5 text-muted">{item.nextEvent}</td>
                </tr>)}
              </tbody>
            </table>
          </div>
        )}
        {pageCount > 1 && <nav aria-label="Instructions pages" className="mt-5 flex flex-col gap-3 text-sm sm:flex-row sm:items-center sm:justify-between">
          <p>Page {currentPage} of {pageCount}</p>
          <div className="flex gap-2">
            <Button tone="secondary" size="small" disabled={currentPage === 1} onClick={() => setPage((current) => Math.max(1, current - 1))}>Previous</Button>
            <Button tone="secondary" size="small" disabled={currentPage === pageCount} onClick={() => setPage((current) => Math.min(pageCount, current + 1))}>Next</Button>
          </div>
        </nav>}
      </section>}
    </AppShell>
  );
};

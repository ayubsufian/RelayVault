import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';
import { AppShell } from '../components/layout/AppShell';
import { PageHeading } from '../components/layout/PageHeading';
import { Button } from '../components/form/Button';
import { Field } from '../components/form/Field';
import { Notice } from '../components/feedback/Notice';
import { LoadingState } from '../components/feedback/LoadingState';
import { StatusBadge, type StatusBadgeTone } from '../components/feedback/StatusBadge';
import { HandoffStatus } from '../components/handoff/HandoffStatus';
import { formatDateTime } from '../components/handoff/HandoffList';
import { getCheckInStatusBadgeDetails, unavailableCheckInStatusBadge } from '../features/check-ins/status';
import { ApiError, messageForError } from '../lib/errors/api-error';
import { apiRequest } from '../lib/api/client';
import { navigate } from '../lib/navigation';
import type { Handoff, SafetyCheckIn } from '../types';

type LoadState = 'loading' | 'ready';
type InstructionKind = 'share' | 'check-in';
type SortBy = 'title' | 'recipients' | 'updated' | 'expiry';
type SortDirection = 'ascending' | 'descending';

type InstructionItem = {
  id: string;
  kind: InstructionKind;
  kindLabel: string;
  title: string;
  recipients: string;
  status: string;
  statusTone?: StatusBadgeTone;
  handoffStatus?: Handoff['status'];
  updatedAt: string | null;
  expiry: string;
  expiryAt: string | null;
  href: string;
  searchText: string;
};

const PAGE_SIZE = 10;
const SHARE_STATUS_FILTERS = ['Draft', 'Active', 'Opened', 'Expired', 'Revoked'] as const;
const CHECK_IN_STATUS_FILTERS = [
  'Setup needed',
  'Awaiting confirmation',
  'On schedule',
  'Overdue',
  'Released',
  'Paused',
  'Status unavailable',
] as const;

type SortableColumnHeaderProps = {
  label: string;
  column: SortBy;
  sortBy: SortBy;
  sortDirection: SortDirection;
  onSort: (column: SortBy) => void;
  alignRight?: boolean;
};

type HeaderFilterSelectProps = {
  label: string;
  value: string;
  title: string;
  onChange: (value: string) => void;
  children: ReactNode;
};

const HeaderFilterSelect = ({ label, value, title, onChange, children }: HeaderFilterSelectProps) => (
  <span
    title={title}
    className={'relative grid h-10 w-10 shrink-0 place-items-center rounded-control focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-relay ' + (value === 'all' ? 'text-muted hover:bg-paper hover:text-ink' : 'bg-paper text-relay-deep')}
  >
    <svg aria-hidden="true" viewBox="0 0 16 16" className="h-4 w-4">
      <path d="m4 6 4 4 4-4" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
    <select
      aria-label={'Filter by ' + label}
      value={value}
      onChange={(event) => onChange(event.target.value)}
      className="absolute inset-0 h-full w-full cursor-pointer appearance-none opacity-0"
    >
      {children}
    </select>
  </span>
);

const SortableColumnHeader = ({ label, column, sortBy, sortDirection, onSort, alignRight = false }: SortableColumnHeaderProps) => {
  const isActive = sortBy === column;
  return (
    <th scope="col" aria-sort={isActive ? sortDirection : undefined} className={'whitespace-nowrap px-4 py-3 align-middle font-semibold ' + (alignRight ? 'text-right' : 'text-left')}>
      <button
        type="button"
        onClick={() => onSort(column)}
        className={'flex min-h-10 w-full items-center gap-2 rounded-sm hover:text-relay-deep focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-relay ' + (alignRight ? 'justify-end text-right' : 'justify-start text-left')}
      >
        <span>{label}</span>
        <svg aria-hidden="true" viewBox="0 0 16 16" className={'h-4 w-4 shrink-0 ' + (isActive ? 'text-relay-deep' : 'text-muted')}>
          {isActive ? (
            <path
              d={sortDirection === 'ascending' ? 'm4 10 4-4 4 4' : 'm4 6 4 4 4-4'}
              fill="none"
              stroke="currentColor"
              strokeWidth="1.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          ) : (
            <path d="M5 6h6l-2-2m2 6H5l2 2" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
          )}
        </svg>
      </button>
    </th>
  );
};

const compareNumbersWithMissingLast = (left: number, right: number, direction: SortDirection) => {
  const leftMissing = !Number.isFinite(left);
  const rightMissing = !Number.isFinite(right);
  if (leftMissing) return rightMissing ? 0 : 1;
  if (rightMissing) return -1;
  return (left - right) * (direction === 'ascending' ? 1 : -1);
};

const formatRoutineDateTime = (value: string, timeZone: string) => {
  try {
    const date = new Date(value);
    if (!Number.isFinite(date.getTime())) return 'Date unavailable';
    return new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short', timeZone }).format(date);
  } catch {
    return formatDateTime(value);
  }
};

const routineExpiry = (checkIn: SafetyCheckIn | null) => checkIn?.status === 'released' && checkIn.releaseLinksExpireAt
  ? formatRoutineDateTime(checkIn.releaseLinksExpireAt, checkIn.timeZone)
  : '—';

const routineRecipients = (checkIn: SafetyCheckIn | null) => checkIn
  ? String(checkIn.contacts.filter((contact) => contact.confirmedAt).length)
  : '—';

export const EmptyDashboardState = () => (
  <section className="grid min-h-[320px] place-items-center border border-dashed border-line bg-surface px-5 py-12 text-center">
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
    recipients: String(handoff.recipientEmails.length),
    status: status === 'viewed' ? 'Opened' : status.charAt(0).toUpperCase() + status.slice(1),
    handoffStatus: status,
    updatedAt: handoff.updatedAt,
    expiry: formatDateTime(handoff.expiresAt),
    expiryAt: handoff.expiresAt,
    href: '/app/handoffs/' + handoff.id,
    searchText: [handoff.title, ...handoff.recipientEmails, 'share directly', status].join(' ').toLocaleLowerCase(),
  };
};

const toRoutineItem = (checkIn: SafetyCheckIn | null, error?: unknown): InstructionItem => {
  const status = error ? unavailableCheckInStatusBadge : getCheckInStatusBadgeDetails(checkIn);
  const title = checkIn?.instructionsTitle || 'Scheduled instructions';
  return {
    id: 'scheduled-instructions',
    kind: 'check-in',
    kindLabel: 'After a missed check-in',
    title,
    recipients: error ? 'Unavailable' : routineRecipients(checkIn),
    status: status.label,
    statusTone: status.tone,
    updatedAt: checkIn?.updatedAt || null,
    expiry: error ? '—' : routineExpiry(checkIn),
    expiryAt: !error && checkIn?.status === 'released' ? checkIn.releaseLinksExpireAt : null,
    href: '/app/handoffs/new?kind=check-in',
    searchText: [title, checkIn?.contacts.map((contact) => contact.email).join(' ') || '', 'after a missed check-in', status.label].join(' ').toLocaleLowerCase(),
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
  const [statusFilter, setStatusFilter] = useState('all');
  const [sortBy, setSortBy] = useState<SortBy>('updated');
  const [sortDirection, setSortDirection] = useState<SortDirection>('descending');
  const [page, setPage] = useState(1);

  const query = search.trim().toLocaleLowerCase();
  const items = useMemo(() => {
    const all = [
      ...handoffs.map(toHandoffItem),
      ...(checkIn || checkInError ? [toRoutineItem(checkIn, checkInError || undefined)] : []),
    ];
    return all
      .filter((item) => kindFilter === 'all' || item.kind === kindFilter)
      .filter((item) => statusFilter === 'all' || item.status === statusFilter)
      .filter((item) => !query || item.searchText.includes(query))
      .sort((left, right) => {
        if (sortBy === 'title') {
          return left.title.localeCompare(right.title, undefined, { sensitivity: 'base', numeric: true }) * (sortDirection === 'ascending' ? 1 : -1);
        }
        const leftValue = sortBy === 'recipients'
          ? Number(left.recipients)
          : Date.parse(sortBy === 'updated' ? left.updatedAt || '' : left.expiryAt || '');
        const rightValue = sortBy === 'recipients'
          ? Number(right.recipients)
          : Date.parse(sortBy === 'updated' ? right.updatedAt || '' : right.expiryAt || '');
        return compareNumbersWithMissingLast(leftValue, rightValue, sortDirection);
      });
  }, [handoffs, checkIn, checkInError, kindFilter, statusFilter, query, sortBy, sortDirection]);

  const pageCount = Math.ceil(items.length / PAGE_SIZE);
  const currentPage = Math.min(page, Math.max(pageCount, 1));
  const pageItems = items.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);
  const hasActiveFilters = Boolean(query) || kindFilter !== 'all' || statusFilter !== 'all';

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

  const sortByColumn = (column: SortBy) => {
    if (sortBy === column) {
      setSortDirection((current) => current === 'ascending' ? 'descending' : 'ascending');
    } else {
      setSortBy(column);
      setSortDirection(column === 'updated' || column === 'expiry' ? 'descending' : 'ascending');
    }
    setPage(1);
  };

  const pageSummary = items.length === 0
    ? hasActiveFilters
      ? 'No instructions match your search and filters.'
      : handoffError !== null
        ? 'Shared instructions are unavailable.'
        : 'No instructions yet.'
    : 'Showing ' + ((currentPage - 1) * PAGE_SIZE + 1) + '–' + Math.min(currentPage * PAGE_SIZE, items.length) + ' of ' + items.length + (items.length === 1 ? ' instruction' : ' instructions');

  return (
    <AppShell>
      <PageHeading
        title="Instructions"
        description="Share instructions directly or release them to confirmed contacts after a missed check-in and grace period."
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

      {state === 'ready' && <div className="mt-8">
        <div className="mb-5 max-w-3xl">
          <Field
            label="Search instructions"
            type="search"
            placeholder="Title or email address"
            value={search}
            onChange={(event) => { setSearch(event.target.value); setPage(1); }}
          />
        </div>

        <div className="mb-3 flex min-h-9 items-center justify-between gap-3">
          <p className="text-sm text-muted" role="status" aria-live="polite">{pageSummary}</p>
          {(query || kindFilter !== 'all' || statusFilter !== 'all') && <Button tone="quiet" size="small" className="text-muted underline underline-offset-4" onClick={() => { setSearch(''); setKindFilter('all'); setStatusFilter('all'); setPage(1); }}>Clear filters</Button>}
        </div>

        <div role="region" aria-label="Instructions list" tabIndex={0} className="overflow-x-auto border-y border-line focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-relay">
          <table className="w-full min-w-[72rem] table-fixed border-collapse text-left">
            <caption className="sr-only">Instruction records</caption>
            <colgroup>
              <col className="w-[17%]" />
              <col className="w-[20%]" />
              <col className="w-[16%]" />
              <col className="w-[12%]" />
              <col className="w-[17%]" />
              <col className="w-[18%]" />
            </colgroup>
            <thead className="bg-surface text-sm leading-5 text-ink">
              <tr className="border-b border-line">
                <SortableColumnHeader label="Title" column="title" sortBy={sortBy} sortDirection={sortDirection} onSort={sortByColumn} />
                <th scope="col" className="px-4 py-3 align-middle text-left font-semibold">
                  <div className="flex min-h-10 items-center justify-between gap-2">
                    <span>Release method</span>
                    <HeaderFilterSelect
                      label="release method"
                      value={kindFilter}
                      title={'Release method: ' + (kindFilter === 'all' ? 'All methods' : kindFilter === 'share' ? 'Share directly' : 'After a missed check-in')}
                      onChange={(value) => { setKindFilter(value as typeof kindFilter); setStatusFilter('all'); setPage(1); }}
                    >
                      <option value="all">All methods</option>
                      <option value="share">Share directly</option>
                      <option value="check-in">After a missed check-in</option>
                    </HeaderFilterSelect>
                  </div>
                </th>
                <th scope="col" className="px-4 py-3 align-middle text-center font-semibold">
                  <div className="relative flex min-h-10 items-center justify-center">
                    <span>Status</span>
                    <div className="absolute right-0">
                      <HeaderFilterSelect
                        label="status"
                        value={statusFilter}
                        title={'Status: ' + (statusFilter === 'all' ? 'All statuses' : statusFilter)}
                        onChange={(value) => { setStatusFilter(value); setPage(1); }}
                      >
                        <option value="all">All statuses</option>
                        {kindFilter !== 'check-in' && <optgroup label="Share directly">
                          {SHARE_STATUS_FILTERS.map((status) => <option key={status} value={status}>{status}</option>)}
                        </optgroup>}
                        {kindFilter !== 'share' && <optgroup label="After a missed check-in">
                          {CHECK_IN_STATUS_FILTERS.map((status) => <option key={status} value={status}>{status}</option>)}
                        </optgroup>}
                      </HeaderFilterSelect>
                    </div>
                  </div>
                </th>
                <SortableColumnHeader label="Recipients" column="recipients" sortBy={sortBy} sortDirection={sortDirection} onSort={sortByColumn} alignRight />
                <SortableColumnHeader label="Updated" column="updated" sortBy={sortBy} sortDirection={sortDirection} onSort={sortByColumn} />
                <SortableColumnHeader label="Expires" column="expiry" sortBy={sortBy} sortDirection={sortDirection} onSort={sortByColumn} />
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {pageItems.length === 0 ? (
                <tr className="bg-paper">
                  <td colSpan={6} className="px-4 py-8 text-center text-sm text-muted">
                    {hasActiveFilters
                      ? 'Change or clear a filter to see instructions.'
                      : handoffError !== null
                        ? 'Shared instructions could not be loaded.'
                        : 'Create instructions to add them to this list.'}
                  </td>
                </tr>
              ) : pageItems.map((item) => <tr key={item.id} className="bg-paper align-middle">
                  <th scope="row" className="px-4 py-3 text-left font-normal">
                    <a href={item.href} onClick={(event) => {
                      if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
                      event.preventDefault();
                      navigate(item.href);
                    }} className="rounded-sm text-sm font-semibold leading-5 text-ink underline-offset-4 hover:text-relay-deep hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-relay">
                      {item.title}
                    </a>
                  </th>
                  <td className="px-4 py-3 text-sm leading-5 text-muted">{item.kindLabel}</td>
                  <td className="whitespace-nowrap px-4 py-3 text-center">
                    {item.handoffStatus ? <HandoffStatus status={item.handoffStatus} /> : <StatusBadge label={item.status} tone={item.statusTone || 'info'} />}
                  </td>
                  <td className="whitespace-nowrap px-4 py-3 text-right text-sm leading-5 tabular-nums text-muted">{item.recipients}</td>
                  <td className="px-4 py-3 text-sm leading-5 text-muted">{item.updatedAt ? formatDateTime(item.updatedAt) : '—'}</td>
                  <td className="px-4 py-3 text-sm leading-5 text-muted">{item.expiry}</td>
              </tr>)}
            </tbody>
          </table>
        </div>
        {pageCount > 1 && <nav aria-label="Instructions pages" className="mt-5 flex flex-col gap-3 text-sm sm:flex-row sm:items-center sm:justify-between">
          <p>Page {currentPage} of {pageCount}</p>
          <div className="flex gap-2">
            <Button tone="secondary" size="small" disabled={currentPage === 1} onClick={() => setPage((current) => Math.max(1, current - 1))}>Previous</Button>
            <Button tone="secondary" size="small" disabled={currentPage === pageCount} onClick={() => setPage((current) => Math.min(pageCount, current + 1))}>Next</Button>
          </div>
        </nav>}
      </div>}
    </AppShell>
  );
};

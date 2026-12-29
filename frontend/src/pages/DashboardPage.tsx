import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { AppShell } from '../components/layout/AppShell';
import { PageHeading } from '../components/layout/PageHeading';
import { Button } from '../components/form/Button';
import { Field } from '../components/form/Field';
import { Notice } from '../components/feedback/Notice';
import { ConfirmDialog } from '../components/feedback/ConfirmDialog';
import { LoadingState } from '../components/feedback/LoadingState';
import { StatusBadge, type StatusBadgeTone } from '../components/feedback/StatusBadge';
import { HandoffStatus } from '../components/handoff/HandoffStatus';
import { getCheckInStatusBadgeDetails, unavailableCheckInStatusBadge } from '../features/check-ins/status';
import { ApiError } from '../lib/errors/api-error';
import { apiRequest } from '../lib/api/client';
import { navigate } from '../lib/navigation';
import { dashboardCopy, formatDashboardCopy, type DashboardCopy } from '../lib/dashboardCopy';
import type { LanguageCode } from '../lib/i18n';
import { useLanguage } from '../app/providers/LanguageProvider';
import { useSession } from '../app/providers/SessionProvider';
import type { Handoff, SafetyCheckIn } from '../types';

type LoadState = 'loading' | 'ready';
type InstructionKind = 'share' | 'check-in';
type SortBy = 'title' | 'recipients' | 'updated' | 'expiry';
type SortDirection = 'ascending' | 'descending';
type DeleteRequest =
  | { kind: 'item'; item: InstructionItem }
  | { kind: 'all' }
  | { kind: 'matching'; handoffIds: string[]; scheduledInstructionId: string | null; count: number };

type DashboardAnnouncement =
  | { type: 'already-deleted-all' }
  | { type: 'deleted-count'; count: number }
  | { type: 'already-deleted-matching' }
  | { type: 'deleted-only-matching' }
  | { type: 'deleted-all-matching'; count: number }
  | { type: 'deleted-some-matching'; deleted: number; total: number }
  | { type: 'already-deleted-item' }
  | { type: 'deleted-item'; title: string };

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
  filterBy: string;
  value: string;
  title: string;
  onChange: (value: string) => void;
  children: ReactNode;
};

const TrashIcon = ({ className }: { className: string }) => (
  <svg aria-hidden="true" viewBox="0 0 20 20" className={className}>
    <path d="M3.5 5.5h13m-11.5 0 .7 11h9.6l.7-11M8 5.5V3.8h4v1.7m-3.5 3v5m3-5v5" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

const HeaderFilterSelect = ({ label, filterBy, value, title, onChange, children }: HeaderFilterSelectProps) => (
  <span
    title={title}
    className={'relative grid h-10 w-10 shrink-0 place-items-center rounded-control focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-relay ' + (value === 'all' ? 'text-muted hover:bg-paper hover:text-ink' : 'bg-paper text-relay-deep')}
  >
    <svg aria-hidden="true" viewBox="0 0 16 16" className="h-4 w-4">
      <path d="m4 6 4 4 4-4" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
    <select
      aria-label={formatDashboardCopy(filterBy, { label })}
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

const dateLocales: Record<LanguageCode, string> = { am: 'am-ET', om: 'om-ET', ti: 'ti-ER', en: 'en' };

const formatDashboardDateTime = (value: string, language: LanguageCode, timeZone?: string, unavailable = '—') => {
  try {
    const date = new Date(value);
    if (!Number.isFinite(date.getTime())) return unavailable;
    return new Intl.DateTimeFormat(dateLocales[language], {
      dateStyle: 'medium',
      timeStyle: 'short',
      ...(timeZone ? { timeZone } : {}),
    }).format(date);
  } catch {
    return unavailable;
  }
};

const routineExpiry = (checkIn: SafetyCheckIn | null, language: LanguageCode, unavailable: string) => checkIn?.status === 'released' && checkIn.releaseLinksExpireAt
  ? formatDashboardDateTime(checkIn.releaseLinksExpireAt, language, checkIn.timeZone, unavailable)
  : '—';

const routineRecipients = (checkIn: SafetyCheckIn | null) => checkIn
  ? String(checkIn.contacts.filter((contact) => contact.confirmedAt).length)
  : '—';

const defaultEmptyStateCopy = dashboardCopy.en;

export const EmptyDashboardState = ({ copy = defaultEmptyStateCopy }: { copy?: Pick<DashboardCopy, 'emptyTitle' | 'emptyDescription' | 'create'> }) => (
  <section className="grid min-h-80 place-items-center border border-dashed border-line bg-surface px-5 py-12 text-center">
    <div className="max-w-md">
      <h2 className="font-display text-2xl text-ink">{copy.emptyTitle}</h2>
      <p className="mt-2 text-sm leading-6 text-muted">{copy.emptyDescription}</p>
      <Button className="mt-6" onClick={() => navigate('/app/handoffs/new')}>{copy.create}</Button>
    </div>
  </section>
);

const toHandoffItem = (handoff: Handoff, language: LanguageCode, copy: DashboardCopy): InstructionItem => {
  const status = handoff.status === 'active' && Date.parse(handoff.expiresAt) <= Date.now()
    ? 'expired'
    : handoff.status;
  const statusKey = status === 'viewed' ? 'Opened' : status.charAt(0).toUpperCase() + status.slice(1);
  return {
    id: handoff.id,
    kind: 'share',
    kindLabel: copy.shareDirect,
    title: handoff.title,
    recipients: String(handoff.recipientEmails.length),
    status: statusKey,
    handoffStatus: status,
    updatedAt: handoff.updatedAt,
    expiry: formatDashboardDateTime(handoff.expiresAt, language, undefined, copy.statuses.Unavailable),
    expiryAt: handoff.expiresAt,
    href: '/app/handoffs/' + handoff.id,
    searchText: [handoff.title, ...handoff.recipientEmails, 'share directly', copy.shareDirect, statusKey, copy.statuses[statusKey]].join(' ').toLocaleLowerCase(),
  };
};

const toRoutineItem = (checkIn: SafetyCheckIn | null, language: LanguageCode, copy: DashboardCopy, error?: unknown): InstructionItem => {
  const status = error ? unavailableCheckInStatusBadge : getCheckInStatusBadgeDetails(checkIn);
  const title = checkIn?.instructionsTitle || copy.scheduledTitle;
  return {
    id: 'scheduled-instructions',
    kind: 'check-in',
    kindLabel: copy.afterMissedCheckIn,
    title,
    recipients: error ? copy.statuses.Unavailable : routineRecipients(checkIn),
    status: status.label,
    statusTone: status.tone,
    updatedAt: checkIn?.updatedAt || null,
    expiry: error ? '—' : routineExpiry(checkIn, language, copy.statuses.Unavailable),
    expiryAt: !error && checkIn?.status === 'released' ? checkIn.releaseLinksExpireAt : null,
    href: '/app/handoffs/new?kind=check-in',
    searchText: [title, checkIn?.contacts.map((contact) => contact.email).join(' ') || '', 'after a missed check-in', copy.afterMissedCheckIn, status.label, copy.statuses[status.label]].join(' ').toLocaleLowerCase(),
  };
};

export const DashboardPage = () => {
  const { language, t } = useLanguage();
  const copy = dashboardCopy[language];
  const session = useSession();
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
  const [deleteRequest, setDeleteRequest] = useState<DeleteRequest | null>(null);
  const [deleteError, setDeleteError] = useState<unknown>(null);
  const [deleteBusy, setDeleteBusy] = useState(false);
  const [reauthBusy, setReauthBusy] = useState(false);
  const [announcement, setAnnouncement] = useState<DashboardAnnouncement | null>(null);
  const [focusSummary, setFocusSummary] = useState(false);
  const summaryRef = useRef<HTMLParagraphElement>(null);
  const reauthButtonRef = useRef<HTMLButtonElement>(null);

  const deleteNeedsSignIn = deleteError instanceof ApiError &&
    (deleteError.code === 'RECENT_AUTH_REQUIRED' || deleteError.status === 401);
  const deleteErrorTitle = deleteNeedsSignIn
    ? deleteError instanceof ApiError && deleteError.code === 'RECENT_AUTH_REQUIRED' ? copy.deleteErrorRecentTitle : copy.deleteErrorSignInTitle
    : copy.deleteErrorTitle;

  const dashboardErrorMessage = (error: unknown, fallback: string) => {
    if (!(error instanceof ApiError)) return fallback;
    if (error.code === 'RECENT_AUTH_REQUIRED') return copy.recentSignInMessage;
    if (error.status === 401) return copy.sessionMessage;
    if (error.status === 403) return copy.actionUnavailableMessage;
    if (error.status === 404) return copy.itemNotFoundMessage;
    if (error.status === 429) return copy.rateLimitedMessage;
    if (error.status >= 500) return copy.serverErrorMessage;
    return copy.requestError;
  };

  useEffect(() => {
    if (!focusSummary) return;
    summaryRef.current?.focus();
    setFocusSummary(false);
  }, [focusSummary]);

  useEffect(() => {
    if (deleteNeedsSignIn) reauthButtonRef.current?.focus();
  }, [deleteNeedsSignIn]);

  const query = search.trim().toLocaleLowerCase();
  const items = useMemo(() => {
    const all = [
      ...handoffs.map((handoff) => toHandoffItem(handoff, language, copy)),
      ...(checkIn || checkInError ? [toRoutineItem(checkIn, language, copy, checkInError || undefined)] : []),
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
  }, [handoffs, checkIn, checkInError, kindFilter, statusFilter, query, sortBy, sortDirection, language, copy]);

  const pageCount = Math.ceil(items.length / PAGE_SIZE);
  const currentPage = Math.min(page, Math.max(pageCount, 1));
  const pageItems = items.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);
  const hasActiveFilters = Boolean(query) || kindFilter !== 'all' || statusFilter !== 'all';
  const knownInstructionCount = handoffs.length + (checkIn ? 1 : 0);
  const allInstructionsLoaded = state === 'ready' && handoffError === null && checkInError === null;
  const showBulkDelete = hasActiveFilters
    ? items.length > 0
    : knownInstructionCount > 0 || handoffError !== null || checkInError !== null;

  const load = useCallback(async () => {
    setAnnouncement(null);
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
    setAnnouncement(null);
    if (sortBy === column) {
      setSortDirection((current) => current === 'ascending' ? 'descending' : 'ascending');
    } else {
      setSortBy(column);
      setSortDirection(column === 'updated' || column === 'expiry' ? 'descending' : 'ascending');
    }
    setPage(1);
  };

  const openDeleteDialog = (request: DeleteRequest) => {
    setAnnouncement(null);
    setDeleteError(null);
    setDeleteRequest(request);
  };

  const openBulkDeleteDialog = () => {
    if (!hasActiveFilters) {
      openDeleteDialog({ kind: 'all' });
      return;
    }
    openDeleteDialog({
      kind: 'matching',
      handoffIds: items.filter((item) => item.kind === 'share').map((item) => item.id),
      scheduledInstructionId: items.some((item) => item.kind === 'check-in') ? checkIn?.id || null : null,
      count: items.length,
    });
  };

  const deleteInstructions = async () => {
    if (!deleteRequest || deleteBusy) return;
    setDeleteBusy(true);
    setDeleteError(null);
    try {
      if (deleteRequest.kind === 'all') {
        const result = await apiRequest<{
          deletedHandoffs: number;
          deletedScheduledInstructions: boolean;
        }>('/instructions', { method: 'DELETE', auth: true });
        const deletedCount = result.deletedHandoffs + Number(result.deletedScheduledInstructions);
        if (deletedCount === 0) {
          setDeleteRequest(null);
          await load();
          setAnnouncement({ type: 'already-deleted-all' });
          setFocusSummary(true);
          return;
        }
        setHandoffs([]);
        setCheckIn(null);
        setHandoffError(null);
        setCheckInError(null);
        setPage(1);
        setAnnouncement({ type: 'deleted-count', count: deletedCount });
      } else if (deleteRequest.kind === 'matching') {
        const result = await apiRequest<{
          deletedHandoffs: number;
          deletedScheduledInstructions: boolean;
        }>('/instructions/bulk-delete', {
          method: 'POST',
          body: {
            handoffIds: deleteRequest.handoffIds,
            scheduledInstructionId: deleteRequest.scheduledInstructionId,
          },
          auth: true,
        });
        const deletedCount = result.deletedHandoffs + Number(result.deletedScheduledInstructions);
        setDeleteRequest(null);
        await load();
        setAnnouncement(deletedCount === 0
          ? { type: 'already-deleted-matching' }
          : deletedCount === deleteRequest.count
            ? deletedCount === 1 ? { type: 'deleted-only-matching' } : { type: 'deleted-all-matching', count: deletedCount }
            : { type: 'deleted-some-matching', deleted: deletedCount, total: deleteRequest.count });
        setFocusSummary(true);
        return;
      } else if (deleteRequest.item.kind === 'share') {
        const result = await apiRequest<{ deleted: boolean }>(
          '/handoffs/' + encodeURIComponent(deleteRequest.item.id),
          { method: 'DELETE', auth: true },
        );
        if (!result.deleted) {
          setDeleteRequest(null);
          await load();
          setAnnouncement({ type: 'already-deleted-item' });
          setFocusSummary(true);
          return;
        }
        setHandoffs((current) => current.filter((handoff) => handoff.id !== deleteRequest.item.id));
        setPage(1);
        setAnnouncement({ type: 'deleted-item', title: deleteRequest.item.title });
      } else {
        const result = await apiRequest<{ deleted: boolean }>(
          '/safety-check-ins',
          { method: 'DELETE', auth: true },
        );
        if (!result.deleted) {
          setDeleteRequest(null);
          await load();
          setAnnouncement({ type: 'already-deleted-item' });
          setFocusSummary(true);
          return;
        }
        setCheckIn(null);
        setCheckInError(null);
        setPage(1);
        setAnnouncement({ type: 'deleted-item', title: deleteRequest.item.title });
      }
      setDeleteRequest(null);
      setFocusSummary(true);
    } catch (error) {
      setDeleteError(error);
    } finally {
      setDeleteBusy(false);
    }
  };

  const signInAgain = async () => {
    setReauthBusy(true);
    await session.signOut();
    navigate('/login', true);
  };

  const pageSummary = items.length === 0
    ? hasActiveFilters
      ? copy.noMatchSummary
      : handoffError !== null
        ? copy.sharedUnavailableSummary
        : copy.emptySummary
    : formatDashboardCopy(copy.showingSummary, {
      start: (currentPage - 1) * PAGE_SIZE + 1,
      end: Math.min(currentPage * PAGE_SIZE, items.length),
      count: items.length,
      instructionWord: items.length === 1 ? 'instruction' : 'instructions',
    });

  const announcementText = announcement === null ? '' : (() => {
    const instructionWord = announcement.type === 'deleted-count' && announcement.count === 1 ? 'instruction' : 'instructions';
    switch (announcement.type) {
      case 'already-deleted-all': return copy.alreadyDeletedAll;
      case 'deleted-count': return formatDashboardCopy(copy.deletedCount, { count: announcement.count, instructionWord });
      case 'already-deleted-matching': return copy.alreadyDeletedMatching;
      case 'deleted-only-matching': return copy.deletedOnlyMatching;
      case 'deleted-all-matching': return formatDashboardCopy(copy.deletedAllMatching, { count: announcement.count });
      case 'deleted-some-matching': return formatDashboardCopy(copy.deletedSomeMatching, { deleted: announcement.deleted, total: announcement.total });
      case 'already-deleted-item': return copy.alreadyDeletedItem;
      case 'deleted-item': return formatDashboardCopy(copy.deletedItem, { title: announcement.title });
    }
  })();

  return (
    <AppShell>
      <PageHeading
        title={t('instructions')}
        description={copy.description}
        action={<Button onClick={() => navigate('/app/handoffs/new')}>{copy.create}</Button>}
      />
      <p className="mt-4 max-w-3xl border-l-2 border-seal pl-4 text-sm leading-6 text-muted">
        {copy.disclaimer}
      </p>

      {state === 'loading' && <div className="mt-7"><LoadingState label={copy.loading} /></div>}
      {state === 'ready' && handoffError !== null && <div className="mt-6">
        <Notice tone="error" title={copy.sharedLoadTitle} requestId={handoffError instanceof ApiError ? handoffError.requestId : undefined}>
          {dashboardErrorMessage(handoffError, copy.connectionError)}
          <Button tone="secondary" size="small" className="mt-3" onClick={() => void load()}>{copy.tryAgain}</Button>
        </Notice>
      </div>}
      {state === 'ready' && checkInError !== null && <div className="mt-4">
        <Notice tone="error" title={copy.scheduledLoadTitle} requestId={checkInError instanceof ApiError ? checkInError.requestId : undefined}>
          {dashboardErrorMessage(checkInError, copy.connectionError)}
          <Button tone="secondary" size="small" className="mt-3" onClick={() => void load()}>{copy.tryAgain}</Button>
        </Notice>
      </div>}

      {state === 'ready' && <div className="mt-8">
        <div className="mb-5 max-w-3xl">
          <Field
            label={copy.searchLabel}
            type="search"
            placeholder={copy.searchPlaceholder}
            value={search}
            onChange={(event) => { setAnnouncement(null); setSearch(event.target.value); setPage(1); }}
          />
        </div>

        <div className="mb-3 flex min-h-11 flex-wrap items-center justify-between gap-3">
          <p ref={summaryRef} tabIndex={-1} className="text-sm text-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-relay" role="status" aria-live="polite">{announcementText || pageSummary}</p>
          <div className="flex flex-wrap items-center justify-end gap-2">
            {(query || kindFilter !== 'all' || statusFilter !== 'all') && <Button tone="quiet" size="small" className="text-muted underline underline-offset-4" onClick={() => { setAnnouncement(null); setSearch(''); setKindFilter('all'); setStatusFilter('all'); setPage(1); }}>{copy.clearFilters}</Button>}
            {showBulkDelete && <Button
              tone="secondary"
              size="small"
              className="border-berry/40 text-berry-deep hover:bg-berry-pale"
              aria-label={hasActiveFilters ? copy.deleteAllMatchingAria : copy.deleteAllAria}
              onClick={openBulkDeleteDialog}
              disabled={!allInstructionsLoaded}
              title={!allInstructionsLoaded
                ? hasActiveFilters ? copy.loadBeforeDeleteMatching : copy.loadBeforeDeleteAll
                : undefined}
            >{hasActiveFilters ? copy.deleteAllMatching : copy.deleteAll}</Button>}
          </div>
        </div>

        <div role="region" aria-label={copy.listLabel} tabIndex={0} className="overflow-x-auto border-y border-line focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-relay">
          <table className="w-full min-w-6xl table-fixed border-collapse text-left">
            <caption className="sr-only">{copy.recordCaption}</caption>
            <colgroup>
              <col className="w-[20%]" />
              <col className="w-[18%]" />
              <col className="w-[16%]" />
              <col className="w-[12%]" />
              <col className="w-[16%]" />
              <col className="w-[18%]" />
            </colgroup>
            <thead className="bg-surface text-sm leading-5 text-ink">
              <tr className="border-b border-line">
                <SortableColumnHeader label={copy.title} column="title" sortBy={sortBy} sortDirection={sortDirection} onSort={sortByColumn} />
                <th scope="col" className="px-4 py-3 align-middle text-left font-semibold">
                  <div className="flex min-h-10 items-center justify-between gap-2">
                    <span>{copy.releaseMethod}</span>
                    <HeaderFilterSelect
                      label={copy.releaseMethod}
                      filterBy={copy.filterBy}
                      value={kindFilter}
                      title={copy.releaseMethod + ': ' + (kindFilter === 'all' ? copy.allMethods : kindFilter === 'share' ? copy.shareDirect : copy.afterMissedCheckIn)}
                      onChange={(value) => { setAnnouncement(null); setKindFilter(value as typeof kindFilter); setStatusFilter('all'); setPage(1); }}
                    >
                      <option value="all">{copy.allMethods}</option>
                      <option value="share">{copy.shareDirect}</option>
                      <option value="check-in">{copy.afterMissedCheckIn}</option>
                    </HeaderFilterSelect>
                  </div>
                </th>
                <th scope="col" className="px-4 py-3 align-middle text-center font-semibold">
                  <div className="relative flex min-h-10 items-center justify-center">
                    <span>{copy.status}</span>
                    <div className="absolute right-0">
                      <HeaderFilterSelect
                        label={copy.status}
                        filterBy={copy.filterBy}
                        value={statusFilter}
                        title={copy.status + ': ' + (statusFilter === 'all' ? copy.allStatuses : copy.statuses[statusFilter] || statusFilter)}
                        onChange={(value) => { setAnnouncement(null); setStatusFilter(value); setPage(1); }}
                      >
                        <option value="all">{copy.allStatuses}</option>
                        {kindFilter !== 'check-in' && <optgroup label={copy.shareDirect}>
                          {SHARE_STATUS_FILTERS.map((status) => <option key={status} value={status}>{copy.statuses[status]}</option>)}
                        </optgroup>}
                        {kindFilter !== 'share' && <optgroup label={copy.afterMissedCheckIn}>
                          {CHECK_IN_STATUS_FILTERS.map((status) => <option key={status} value={status}>{copy.statuses[status]}</option>)}
                        </optgroup>}
                      </HeaderFilterSelect>
                    </div>
                  </div>
                </th>
                <SortableColumnHeader label={copy.recipients} column="recipients" sortBy={sortBy} sortDirection={sortDirection} onSort={sortByColumn} alignRight />
                <SortableColumnHeader label={copy.updated} column="updated" sortBy={sortBy} sortDirection={sortDirection} onSort={sortByColumn} />
                <SortableColumnHeader label={copy.expires} column="expiry" sortBy={sortBy} sortDirection={sortDirection} onSort={sortByColumn} />
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {pageItems.length === 0 ? (
                <tr className="bg-paper">
                  <td colSpan={6} className="px-4 py-8 text-center text-sm text-muted">
                    {hasActiveFilters
                      ? copy.emptyFiltered
                      : handoffError !== null
                        ? copy.emptyLoad
                        : copy.emptyCreate}
                  </td>
                </tr>
              ) : pageItems.map((item) => <tr key={item.id} className="instruction-row bg-paper align-middle">
                  <th scope="row" className="px-4 py-2 text-left font-normal">
                    <div className="flex min-h-11 items-center gap-2">
                      <a href={item.href} onClick={(event) => {
                        if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
                        event.preventDefault();
                        navigate(item.href);
                      }} className="min-w-0 flex-1 rounded-sm text-sm font-semibold leading-5 text-ink underline-offset-4 hover:text-relay-deep hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-relay">
                        {item.title}
                      </a>
                      <Button
                        tone="quiet"
                        size="icon"
                        className="instruction-delete-action shrink-0 text-muted hover:bg-berry-pale hover:text-berry-ink"
                        aria-label={formatDashboardCopy(copy.deleteItem, { title: item.title })}
                        title={formatDashboardCopy(copy.deleteItem, { title: item.title })}
                        onClick={() => openDeleteDialog({ kind: 'item', item })}
                      >
                        <TrashIcon className="h-5 w-5" />
                      </Button>
                    </div>
                  </th>
                  <td className="px-4 py-3 text-sm leading-5 text-muted">{item.kindLabel}</td>
                  <td className="whitespace-nowrap px-4 py-3 text-center">
                    {item.handoffStatus ? <HandoffStatus status={item.handoffStatus} label={copy.statuses[item.status]} /> : <StatusBadge label={copy.statuses[item.status] || item.status} tone={item.statusTone || 'info'} />}
                  </td>
                  <td className="whitespace-nowrap px-4 py-3 text-right text-sm leading-5 tabular-nums text-muted">{item.recipients}</td>
                  <td className="px-4 py-3 text-sm leading-5 text-muted">{item.updatedAt ? formatDashboardDateTime(item.updatedAt, language, undefined, copy.statuses.Unavailable) : '—'}</td>
                  <td className="px-4 py-3 text-sm leading-5 text-muted">{item.expiry}</td>
              </tr>)}
            </tbody>
          </table>
        </div>
        {pageCount > 1 && <nav aria-label={copy.pageLabel} className="mt-5 flex flex-col gap-3 text-sm sm:flex-row sm:items-center sm:justify-between">
          <p>{formatDashboardCopy(copy.pageOf, { page: currentPage, count: pageCount })}</p>
          <div className="flex gap-2">
            <Button tone="secondary" size="small" disabled={currentPage === 1} onClick={() => { setAnnouncement(null); setPage((current) => Math.max(1, current - 1)); }}>{copy.previous}</Button>
            <Button tone="secondary" size="small" disabled={currentPage === pageCount} onClick={() => { setAnnouncement(null); setPage((current) => Math.min(pageCount, current + 1)); }}>{copy.next}</Button>
          </div>
        </nav>}
      </div>}
      <ConfirmDialog
        open={deleteRequest !== null}
        title={deleteRequest?.kind === 'matching' ? copy.deleteMatchingTitle : deleteRequest?.kind === 'all' ? copy.deleteAllTitle : copy.deleteItemTitle}
        confirmLabel={deleteRequest?.kind === 'matching' ? copy.deleteMatchingLabel : deleteRequest?.kind === 'all' ? copy.deleteAllLabel : copy.deleteItemLabel}
        cancelLabel={copy.cancel}
        busyLabel={copy.working}
        confirmDisabled={deleteNeedsSignIn}
        danger
        busy={deleteBusy}
        onCancel={() => {
          if (deleteBusy) return;
          setDeleteRequest(null);
          setDeleteError(null);
        }}
        onConfirm={() => void deleteInstructions()}
      >
        <p>
          {deleteRequest?.kind === 'matching'
            ? deleteRequest.count === 1
              ? copy.deleteMatchingOne
              : formatDashboardCopy(copy.deleteMatchingMany, { count: deleteRequest.count })
            : deleteRequest?.kind === 'all'
            ? knownInstructionCount === 1
              ? copy.deleteAllOne
              : formatDashboardCopy(copy.deleteAllMany, { count: knownInstructionCount })
            : formatDashboardCopy(copy.deleteSingleItem, { title: deleteRequest?.kind === 'item' ? deleteRequest.item.title : '' })}
          {' '}{copy.recallWarning}
        </p>
        {deleteError !== null && <div className="mt-4">
          <Notice
            tone={deleteNeedsSignIn ? 'warning' : 'error'}
            title={deleteErrorTitle}
            requestId={deleteError instanceof ApiError && !deleteNeedsSignIn ? deleteError.requestId : undefined}
          >
            {deleteNeedsSignIn
              ? copy.noInstructionsDeleted + ' ' + dashboardErrorMessage(deleteError, copy.connectionError)
              : dashboardErrorMessage(deleteError, copy.connectionError)}
            {deleteNeedsSignIn && <div className="mt-3">
              <Button ref={reauthButtonRef} tone="secondary" size="small" className="w-full sm:w-auto" disabled={reauthBusy} onClick={() => void signInAgain()}>
                {reauthBusy ? copy.signingOut : copy.signOutAndSignIn}
              </Button>
            </div>}
          </Notice>
        </div>}
      </ConfirmDialog>
    </AppShell>
  );
};

import { useCallback, useEffect, useMemo, useState } from 'react';
import { AppShell } from '../components/layout/AppShell';
import { PageHeading } from '../components/layout/PageHeading';
import { Button } from '../components/form/Button';
import { Field } from '../components/form/Field';
import { Notice } from '../components/feedback/Notice';
import { LoadingState } from '../components/feedback/LoadingState';
import { displayStatus, HandoffList, type HandoffSortOption, type HandoffSortOrder } from '../components/handoff/HandoffList';
import { SealMark } from '../components/handoff/SealMark';
import { ApiError, messageForError } from '../lib/errors/api-error';
import { apiRequest } from '../lib/api/client';
import { navigate } from '../lib/navigation';
import type { Handoff } from '../types';

type LoadState = 'loading' | 'ready' | 'error';
const PAGE_SIZE = 10;

const compareDates = (left: string, right: string, descending = false) => {
  const leftValue = Date.parse(left);
  const rightValue = Date.parse(right);
  const leftInvalid = !Number.isFinite(leftValue);
  const rightInvalid = !Number.isFinite(rightValue);
  if (leftInvalid || rightInvalid) {
    if (leftInvalid === rightInvalid) return 0;
    return leftInvalid ? 1 : -1;
  }
  const difference = leftValue - rightValue;
  return descending ? -difference : difference;
};

export const EmptyDashboardState = () => (
  <section className="grid min-h-[360px] place-items-center border border-dashed border-line bg-white px-5 py-12 text-center">
    <div className="max-w-md">
      <div className="mx-auto grid h-16 w-16 place-items-center rounded-panel border border-seal/60 bg-seal-pale">
        <SealMark />
      </div>
      <h2 className="mt-6 font-display text-2xl text-ink">Nothing prepared yet</h2>
      <p className="mt-2 text-sm leading-6 text-muted">
        Write the instructions someone may need, choose the recipients, and set a time for the handoff to expire.
      </p>
      <Button className="mt-6" onClick={() => navigate('/app/handoffs/new')}>Create handoff</Button>
    </div>
  </section>
);

export const DashboardPage = () => {
  const [handoffs, setHandoffs] = useState<Handoff[]>([]);
  const [state, setState] = useState<LoadState>('loading');
  const [error, setError] = useState<unknown>(null);
  const [search, setSearch] = useState('');
  const [statusFilters, setStatusFilters] = useState<Handoff['status'][]>([]);
  const [sortBy, setSortBy] = useState<HandoffSortOption>('created');
  const [sortOrder, setSortOrder] = useState<HandoffSortOrder>('descending');
  const [page, setPage] = useState(1);

  const query = search.trim().toLocaleLowerCase();
  const matchingHandoffs = useMemo(() => {
    const matching = handoffs.filter((handoff) => {
      const matchesStatus = statusFilters.length === 0 || statusFilters.includes(displayStatus(handoff));
      const matchesQuery = !query ||
        handoff.title.toLocaleLowerCase().includes(query) ||
        handoff.recipientEmails.some((email) => email.toLocaleLowerCase().includes(query));
      return matchesStatus && matchesQuery;
    });

    return matching.sort((left, right) => {
      if (sortBy === 'recipients') {
        const countOrder = left.recipientEmails.length - right.recipientEmails.length;
        return sortOrder === 'ascending' ? countOrder : -countOrder;
      }
      if (sortBy === 'title') {
        const titleOrder = left.title.localeCompare(right.title, undefined, { sensitivity: 'base', numeric: true });
        return sortOrder === 'ascending' ? titleOrder : -titleOrder;
      }
      const leftDate = sortBy === 'expiry' ? left.expiresAt : sortBy === 'updated' ? left.updatedAt : left.createdAt;
      const rightDate = sortBy === 'expiry' ? right.expiresAt : sortBy === 'updated' ? right.updatedAt : right.createdAt;
      return compareDates(leftDate, rightDate, sortOrder === 'descending');
    });
  }, [handoffs, query, sortBy, sortOrder, statusFilters]);

  const pageCount = Math.ceil(matchingHandoffs.length / PAGE_SIZE);
  const currentPage = Math.min(page, Math.max(pageCount, 1));
  const pageHandoffs = matchingHandoffs.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);
  const hasFilters = Boolean(query) || statusFilters.length > 0;
  const summary = matchingHandoffs.length === 0
    ? 'No handoffs match your search and filters.'
    : matchingHandoffs.length > PAGE_SIZE || hasFilters
      ? 'Showing ' + ((currentPage - 1) * PAGE_SIZE + 1) + '–' + Math.min(currentPage * PAGE_SIZE, matchingHandoffs.length) + ' of ' + matchingHandoffs.length + ' ' + (matchingHandoffs.length === 1 ? 'handoff' : 'handoffs')
      : handoffs.length + ' ' + (handoffs.length === 1 ? 'handoff' : 'handoffs');

  const clearFilters = () => {
    setSearch('');
    setStatusFilters([]);
    setPage(1);
  };

  const toggleStatus = (status: Handoff['status']) => {
    setStatusFilters((current) => current.includes(status)
      ? current.filter((selected) => selected !== status)
      : [...current, status]);
    setPage(1);
  };

  const sortByHeader = (nextSortBy: HandoffSortOption) => {
    if (nextSortBy === sortBy) {
      setSortOrder((current) => current === 'ascending' ? 'descending' : 'ascending');
    } else {
      setSortBy(nextSortBy);
      setSortOrder(nextSortBy === 'created' || nextSortBy === 'updated' ? 'descending' : 'ascending');
    }
    setPage(1);
  };

  const load = useCallback(async () => {
    setState('loading');
    setError(null);
    try {
      const response = await apiRequest<{ handoffs: Handoff[] }>('/handoffs', { auth: true });
      setHandoffs(response.handoffs);
      setPage(1);
      setState('ready');
    } catch (requestError) {
      setError(requestError);
      setState('error');
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  return (
    <AppShell>
      <PageHeading
        title="Your handoffs"
        description="Choose who receives each handoff and how many recipient links can reveal it."
        action={state === 'ready' && handoffs.length > 0 ? (
          <Button onClick={() => navigate('/app/handoffs/new')}>Create handoff</Button>
        ) : undefined}
      />
      {state === 'loading' && <LoadingState label="Loading your handoffs" />}
      {state === 'error' && (
        <div className="grid justify-items-start gap-4">
          <Notice
            tone="error"
            title="Your handoffs could not be loaded"
            requestId={error instanceof ApiError ? error.requestId : undefined}
          >
            {messageForError(error, 'Check your connection and try again.')}
          </Notice>
          <Button tone="secondary" onClick={() => void load()}>Try again</Button>
        </div>
      )}
      {state === 'ready' && handoffs.length === 0 && (
        <EmptyDashboardState />
      )}
      {state === 'ready' && handoffs.length > 0 && (
        <>
          <section aria-label="Search handoffs" className="mb-4 max-w-xl">
            <Field
              label="Search handoffs"
              type="search"
              placeholder="Title or recipient email"
              value={search}
              onChange={(event) => {
                setSearch(event.target.value);
                setPage(1);
              }}
            />
          </section>
          <div className="mb-3 flex min-h-11 flex-wrap items-center justify-between gap-2">
            <p className="text-sm text-muted" role="status" aria-live="polite">{summary}</p>
            {hasFilters && (
              <Button tone="quiet" size="small" onClick={clearFilters} className="text-muted underline underline-offset-4 hover:text-ink">
                Clear search and filters
              </Button>
            )}
          </div>
          {matchingHandoffs.length === 0 ? (
            <div className="border-y border-line bg-white px-5 py-10 text-center">
              <p className="text-sm text-muted">Try a different search or choose other statuses.</p>
            </div>
          ) : (
            <>
              <HandoffList
                handoffs={pageHandoffs}
                sortBy={sortBy}
                sortOrder={sortOrder}
                statusFilters={statusFilters}
                onSort={sortByHeader}
                onToggleStatus={toggleStatus}
                onClearStatuses={() => {
                  setStatusFilters([]);
                  setPage(1);
                }}
              />
              {pageCount > 1 && (
                <nav aria-label="Handoff pages" className="mt-5 flex flex-col gap-3 text-sm sm:flex-row sm:items-center sm:justify-between">
                  <p>Page {currentPage} of {pageCount}</p>
                  <div className="flex gap-2">
                    <Button
                      tone="secondary"
                      size="small"
                      disabled={currentPage === 1}
                      onClick={() => setPage((current) => Math.max(1, current - 1))}
                    >
                      Previous
                    </Button>
                    <Button
                      tone="secondary"
                      size="small"
                      disabled={currentPage === pageCount}
                      onClick={() => setPage((current) => Math.min(pageCount, current + 1))}
                    >
                      Next
                    </Button>
                  </div>
                </nav>
              )}
            </>
          )}
        </>
      )}
    </AppShell>
  );
};

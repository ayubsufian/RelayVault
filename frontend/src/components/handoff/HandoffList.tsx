import { useState } from 'react';
import type { Handoff } from '../../types';
import { HandoffStatus } from './HandoffStatus';
import { navigate } from '../../lib/navigation';

export type HandoffSortOption = 'created' | 'updated' | 'expiry' | 'title' | 'recipients';
export type HandoffSortOrder = 'ascending' | 'descending';

const statusOptions: Array<{ value: Handoff['status']; label: string }> = [
  { value: 'draft', label: 'Draft' },
  { value: 'active', label: 'Active' },
  { value: 'viewed', label: 'Viewed' },
  { value: 'expired', label: 'Expired' },
  { value: 'revoked', label: 'Revoked' },
];

export const displayStatus = (handoff: Handoff) => {
  if (handoff.status === 'active' && new Date(handoff.expiresAt).getTime() <= Date.now()) {
    return 'expired';
  }
  return handoff.status;
};

export const formatDateTime = (value: string) => {
  const date = new Date(value);
  if (!Number.isFinite(date.getTime())) return 'Date unavailable';
  return new Intl.DateTimeFormat(undefined, {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(date);
};

const activityLabel = (handoff: Handoff, status: Handoff['status']) => {
  if (handoff.viewedAt && status !== 'viewed') return 'Opened ' + formatDateTime(handoff.viewedAt);
  if (handoff.sharedAt) return 'Shared ' + formatDateTime(handoff.sharedAt);
  return null;
};

type SortableHeaderProps = {
  label: string;
  sortKey: HandoffSortOption;
  sortBy: HandoffSortOption;
  sortOrder: HandoffSortOrder;
  onSort: (sortKey: HandoffSortOption) => void;
  alignRight?: boolean;
  alignCenter?: boolean;
};

const SortableHeader = ({ label, sortKey, sortBy, sortOrder, onSort, alignRight = false, alignCenter = false }: SortableHeaderProps) => {
  const isActive = sortBy === sortKey;
  const currentOrder = isActive ? sortOrder : null;
  const headerAlignment = alignCenter ? 'text-center' : alignRight ? 'text-right' : 'text-left';
  const buttonAlignment = alignCenter ? 'w-full justify-center text-center' : alignRight ? 'w-full justify-end text-right' : 'text-left';

  return (
    <th scope="col" aria-sort={currentOrder || 'none'} className={'whitespace-nowrap px-4 py-2.5 font-semibold ' + headerAlignment}>
      <button
        type="button"
        onClick={() => onSort(sortKey)}
        aria-label={'Sort by ' + label + (currentOrder ? ', currently ' + currentOrder : '')}
        className={'inline-flex min-h-10 items-center gap-2 rounded-control px-2 hover:bg-paper focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-relay ' + buttonAlignment}
      >
        <span>{label}</span>
        <svg aria-hidden="true" viewBox="0 0 16 16" className="h-4 w-4 shrink-0 text-relay-deep">
          {currentOrder ? (
            <path
              d={currentOrder === 'ascending' ? 'm4 10 4-4 4 4' : 'm4 6 4 4 4-4'}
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

type HandoffListProps = {
  handoffs: Handoff[];
  sortBy: HandoffSortOption;
  sortOrder: HandoffSortOrder;
  statusFilters: Handoff['status'][];
  onSort: (sortKey: HandoffSortOption) => void;
  onToggleStatus: (status: Handoff['status']) => void;
  onClearStatuses: () => void;
};

export const HandoffList = ({
  handoffs,
  sortBy,
  sortOrder,
  statusFilters,
  onSort,
  onToggleStatus,
  onClearStatuses,
}: HandoffListProps) => {
  const [statusFilterOpen, setStatusFilterOpen] = useState(false);
  const allStatusesSelected = statusFilters.length === 0 || statusFilters.length === statusOptions.length;
  const statusFilterLabel = allStatusesSelected
    ? 'All'
    : statusFilters.length === 1
      ? statusOptions.find((option) => option.value === statusFilters[0])?.label || '1 selected'
      : statusFilters.length + ' selected';

  return (
  <div role="region" aria-label="Handoff list" tabIndex={0} className="overflow-x-auto border-y border-line focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-relay">
    <table className="w-full min-w-[62rem] border-collapse text-left">
      <caption className="sr-only">Your handoffs</caption>
      <thead className="bg-white text-sm leading-5 text-ink">
        <tr className="border-b border-line">
          <SortableHeader label="Title" sortKey="title" sortBy={sortBy} sortOrder={sortOrder} onSort={onSort} />
          <SortableHeader label="Recipients" sortKey="recipients" sortBy={sortBy} sortOrder={sortOrder} onSort={onSort} alignCenter />
          <th scope="col" aria-sort="none" className="px-4 py-2.5 text-center text-sm font-semibold leading-5 text-ink">
            <button
              type="button"
              aria-expanded={statusFilterOpen}
              aria-label={'Filter by status, ' + statusFilterLabel}
              onClick={() => setStatusFilterOpen((open) => !open)}
              className="inline-flex min-h-10 w-full items-center justify-center gap-2 rounded-control px-2 text-center hover:bg-paper focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-relay"
            >
              <span>Status</span>
              <span className="rounded-full border border-line bg-paper px-2 py-0.5 text-xs font-normal text-muted">{statusFilterLabel}</span>
              <svg aria-hidden="true" viewBox="0 0 16 16" className={'h-4 w-4 shrink-0 transition-transform ' + (statusFilterOpen ? 'rotate-180' : '')}>
                <path d="m4 6 4 4 4-4" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </button>
          </th>
          <SortableHeader label="Created" sortKey="created" sortBy={sortBy} sortOrder={sortOrder} onSort={onSort} />
          <SortableHeader label="Updated" sortKey="updated" sortBy={sortBy} sortOrder={sortOrder} onSort={onSort} />
          <SortableHeader label="Expires" sortKey="expiry" sortBy={sortBy} sortOrder={sortOrder} onSort={onSort} />
        </tr>
        {statusFilterOpen && (
          <tr id="handoff-status-filter" className="border-b border-line bg-paper">
            <td colSpan={6} className="px-4 py-3">
              <fieldset>
                <legend className="mb-2 text-sm font-semibold leading-5 text-muted">Filter by status</legend>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    aria-pressed={allStatusesSelected}
                    onClick={onClearStatuses}
                    className={'inline-flex min-h-9 items-center rounded-control border px-3 text-sm font-medium leading-5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-relay ' + (allStatusesSelected ? 'border-relay bg-relay-pale text-relay-deep' : 'border-line bg-white text-ink hover:bg-paper')}
                  >
                    All
                  </button>
                  {statusOptions.map((option) => (
                    <label key={option.value} className="inline-flex min-h-9 cursor-pointer items-center gap-2 rounded-control border border-line bg-white px-3 text-sm font-medium leading-5 text-ink hover:bg-paper">
                      <input
                        type="checkbox"
                        checked={statusFilters.includes(option.value)}
                        onChange={() => onToggleStatus(option.value)}
                        className="h-4 w-4 shrink-0 accent-relay focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-relay"
                      />
                      {option.label}
                    </label>
                  ))}
                </div>
              </fieldset>
            </td>
          </tr>
        )}
      </thead>
      <tbody className="divide-y divide-line">
        {handoffs.map((handoff) => {
          const status = displayStatus(handoff);
          const activity = activityLabel(handoff, status);
          return (
            <tr key={handoff.id} className="bg-paper">
              <th scope="row" className="min-w-[15rem] px-4 py-4 text-left font-normal">
                <a
                  href={'/app/handoffs/' + handoff.id}
                  onClick={(event) => {
                    if (
                      event.defaultPrevented ||
                      event.button !== 0 ||
                      event.metaKey ||
                      event.ctrlKey ||
                      event.shiftKey ||
                      event.altKey
                    ) return;
                    event.preventDefault();
                    navigate('/app/handoffs/' + handoff.id);
                  }}
                  className="rounded-sm font-display text-xl leading-6 text-ink underline-offset-4 hover:text-relay-deep hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-relay"
                >
                  {handoff.title}
                </a>
                {activity && <p className="mt-1 text-xs leading-5 text-muted">{activity}</p>}
              </th>
              <td className="whitespace-nowrap px-4 py-4 text-center text-sm leading-5 tabular-nums text-ink">{handoff.recipientEmails.length}</td>
              <td className="whitespace-nowrap px-4 py-4 text-center"><HandoffStatus status={status} /></td>
              <td className="whitespace-nowrap px-4 py-4 text-sm leading-5 text-muted">{formatDateTime(handoff.createdAt)}</td>
              <td className="whitespace-nowrap px-4 py-4 text-sm leading-5 text-muted">{formatDateTime(handoff.updatedAt)}</td>
              <td className="whitespace-nowrap px-4 py-4 text-sm leading-5 text-muted">{formatDateTime(handoff.expiresAt)}</td>
            </tr>
          );
        })}
      </tbody>
    </table>
  </div>
  );
};

import type { Handoff } from '../../types';
import { HandoffStatus } from './HandoffStatus';
import { navigate } from '../../lib/navigation';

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
  if (status === 'revoked') return 'Never shared';
  return null;
};

const statusDateLabel = (handoff: Handoff, status: Handoff['status']) => {
  if (status === 'revoked') {
    return handoff.revokedAt ? 'Revoked ' + formatDateTime(handoff.revokedAt) : null;
  }
  if (status === 'expired') return 'Expired ' + formatDateTime(handoff.expiresAt);
  if (status === 'viewed') return handoff.viewedAt ? 'Opened ' + formatDateTime(handoff.viewedAt) : null;
  return 'Expires ' + formatDateTime(handoff.expiresAt);
};

export const HandoffList = ({ handoffs }: { handoffs: Handoff[] }) => (
  <div role="region" aria-label="Handoff list" tabIndex={0} className="overflow-x-auto border-y border-line focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-relay">
    <table className="w-full min-w-[38rem] border-collapse text-left">
      <caption className="sr-only">Your handoffs</caption>
      <thead className="bg-white text-xs font-semibold text-muted">
        <tr className="border-b border-line">
          <th scope="col" className="px-4 py-3">Handoff</th>
          <th scope="col" className="px-4 py-3">Recipients</th>
          <th scope="col" className="px-4 py-3">Status</th>
          <th scope="col" className="px-4 py-3">Date</th>
        </tr>
      </thead>
      <tbody className="divide-y divide-line">
        {handoffs.map((handoff) => {
          const status = displayStatus(handoff);
          const activity = activityLabel(handoff, status);
          const statusDate = statusDateLabel(handoff, status);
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
              <td className="whitespace-nowrap px-4 py-4 text-sm text-ink">{handoff.recipientEmails.length}</td>
              <td className="whitespace-nowrap px-4 py-4"><HandoffStatus status={status} /></td>
              <td className="whitespace-nowrap px-4 py-4 text-sm text-muted">{statusDate || '—'}</td>
            </tr>
          );
        })}
      </tbody>
    </table>
  </div>
);

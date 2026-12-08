import type { Handoff } from '../../types';
import { HandoffStatus } from './HandoffStatus';
import { SealMark } from './SealMark';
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
  if (handoff.viewedAt) return 'Opened ' + formatDateTime(handoff.viewedAt);
  if (handoff.sharedAt) return 'Shared ' + formatDateTime(handoff.sharedAt);
  if (status === 'revoked') return 'Never shared';
  return null;
};

const statusDateLabel = (handoff: Handoff, status: Handoff['status']) => {
  if (status === 'revoked') {
    return handoff.revokedAt ? 'Revoked ' + formatDateTime(handoff.revokedAt) : null;
  }
  if (status === 'expired') return 'Expired ' + formatDateTime(handoff.expiresAt);
  if (status === 'viewed') return null;
  return 'Expires ' + formatDateTime(handoff.expiresAt);
};

export const HandoffList = ({ handoffs }: { handoffs: Handoff[] }) => (
  <ul className="divide-y divide-line border-y border-line" aria-label="Your handoffs">
    {handoffs.map((handoff) => {
      const status = displayStatus(handoff);
      const activity = activityLabel(handoff, status);
      const statusDate = statusDateLabel(handoff, status);
      return (
        <li key={handoff.id}>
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
            className="group grid min-w-0 gap-4 py-5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-relay sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center"
          >
            <div className="flex min-w-0 items-start gap-3.5">
              <SealMark status={status} />
              <div className="min-w-0">
                <h2 className="break-words font-display text-xl leading-6 text-ink group-hover:text-relay-deep">
                  {handoff.title}
                </h2>
                <p className="mt-1.5 text-sm leading-5 text-muted">
                  {handoff.recipientEmails.length} {handoff.recipientEmails.length === 1 ? 'recipient' : 'recipients'}
                </p>
                {activity && <p className="mt-1 text-xs leading-5 text-muted">{activity}</p>}
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-3 pl-[3.375rem] sm:justify-end sm:pl-0">
              <HandoffStatus status={status} />
              {statusDate && <span className="text-sm text-muted">{statusDate}</span>}
            </div>
          </a>
        </li>
      );
    })}
  </ul>
);

import { formatDateTime } from '../../components/handoff/HandoffList';
import type { RecipientDelivery } from '../../types';

const deliveryStatuses: Record<
  RecipientDelivery['status'],
  { label: string; className: string }
> = {
  pending: {
    label: 'Queued',
    className: 'border-line bg-paper text-muted',
  },
  processing: {
    label: 'Sending',
    className: 'border-seal/50 bg-seal-pale text-ink',
  },
  sent: {
    label: 'Sent',
    className: 'border-relay/35 bg-relay-pale text-relay-deep',
  },
  failed: {
    label: 'Could not be sent',
    className: 'border-berry/30 bg-berry-pale text-berry-deep',
  },
};

type StatusPresentation = { label: string; className: string };

const openedStatus = {
  label: 'Opened',
  className: 'border-status-viewed/35 bg-status-viewed-pale text-status-viewed-deep',
};

const unattributedOpenedStatus = {
  ...openedStatus,
  label: 'Opened (recipient unknown)',
};

const neutralStatus = (label: string) => ({
  label,
  className: 'border-line bg-white text-muted',
});

export const DeliveryStatus = ({
  recipientEmails,
  recipients,
  notShared,
  unavailable,
  trackingEnabled,
  handoffViewed,
  viewedRecipientIndex,
}: {
  recipientEmails: string[];
  recipients: RecipientDelivery[];
  notShared: boolean;
  unavailable: boolean;
  trackingEnabled: boolean;
  handoffViewed: boolean;
  viewedRecipientIndex: number | null;
}) => {
  const deliveryByIndex = new Map(
    recipients.map((recipient) => [recipient.recipientIndex, recipient]),
  );
  const hasTrackedRecipient =
    Number.isInteger(viewedRecipientIndex) &&
    viewedRecipientIndex !== null &&
    viewedRecipientIndex >= 0 &&
    viewedRecipientIndex < recipientEmails.length;

  return (
    <ul className="mt-4 divide-y divide-line border-y border-line">
      {recipientEmails.map((email, recipientIndex) => {
        const recipient = deliveryByIndex.get(recipientIndex);
        let deliveryStatus: StatusPresentation;
        if (unavailable || (!notShared && !recipient)) {
          deliveryStatus = neutralStatus('Unavailable');
        } else if (notShared) {
          deliveryStatus = neutralStatus('Not shared');
        } else if (recipient) {
          deliveryStatus = deliveryStatuses[recipient.status];
        } else {
          deliveryStatus = neutralStatus('Unavailable');
        }
        const openedByRecipient = trackingEnabled && hasTrackedRecipient &&
          viewedRecipientIndex === recipientIndex;
        const openedRecipientUnknown = handoffViewed &&
          (!trackingEnabled || !hasTrackedRecipient);
        let status = deliveryStatus;
        if (openedByRecipient) {
          status = openedStatus;
        } else if (openedRecipientUnknown) {
          status = unattributedOpenedStatus;
        }
        const sentAt = recipient?.status === 'sent' ? recipient.sentAt : undefined;
        const detail = recipient?.status === 'processing' && recipient.nextAttemptAt
          ? 'Next attempt ' + formatDateTime(recipient.nextAttemptAt)
          : null;
        return (
          <li key={email} className="flex min-w-0 flex-wrap items-center justify-between gap-x-4 gap-y-2 py-3.5">
            <div className="min-w-0 flex-1">
              <span className="break-all text-sm leading-6 text-ink">{email}</span>
            </div>
            <span className="inline-flex shrink-0 flex-wrap items-center justify-end gap-2">
              <span
                className={[
                  'inline-flex min-h-8 items-center rounded-full border px-2.5 text-sm font-semibold leading-5',
                  status.className,
                ].join(' ')}
              >
                {status.label}
              </span>
              {sentAt && <time dateTime={sentAt} className="text-xs leading-5 text-muted">{formatDateTime(sentAt)}</time>}
              {!sentAt && detail && <span className="text-xs leading-5 text-muted">{detail}</span>}
            </span>
          </li>
        );
      })}
    </ul>
  );
};

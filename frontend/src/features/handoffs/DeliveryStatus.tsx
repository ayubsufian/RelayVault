import { formatDateTime } from '../../components/handoff/HandoffList';
import type { OpenedRecipient, RecipientDelivery } from '../../types';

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

const neutralStatus = (label: string) => ({
  label,
  className: 'border-line bg-surface text-muted',
});

export const DeliveryStatus = ({
  recipientEmails,
  recipients,
  unavailable,
  trackingEnabled,
  openedRecipients,
}: {
  recipientEmails: string[];
  recipients: RecipientDelivery[];
  unavailable: boolean;
  trackingEnabled: boolean;
  openedRecipients: OpenedRecipient[];
}) => {
  const deliveryByIndex = new Map(
    recipients.map((recipient) => [recipient.recipientIndex, recipient]),
  );
  const openedByIndex = new Map(
    openedRecipients
      .filter((opened) => Number.isInteger(opened.recipientIndex) && opened.recipientIndex !== null)
      .map((opened) => [opened.recipientIndex as number, opened]),
  );

  return (
    <ul className="divide-y divide-line border-y border-line">
      {recipientEmails.map((email, recipientIndex) => {
        const recipient = deliveryByIndex.get(recipientIndex);
        const deliveryStatus = unavailable || !recipient
          ? neutralStatus('Unavailable')
          : deliveryStatuses[recipient.status];
        const openedRecipient = trackingEnabled ? openedByIndex.get(recipientIndex) : undefined;
        const status = openedRecipient ? openedStatus : deliveryStatus;
        const sentAt = recipient?.status === 'sent' ? recipient.sentAt : undefined;
        const openedAt = openedRecipient?.openedAt;
        const nextAttemptAt = recipient?.status === 'processing'
          ? recipient.nextAttemptAt
          : null;
        return (
          <li key={email} className="min-w-0 py-4">
            <span className="break-all text-sm leading-6 text-ink">{email}</span>
            <div className="mt-2 grid justify-items-start gap-2">
              <span
                className={[
                  'inline-flex min-h-8 items-center rounded-full border px-2.5 text-sm font-semibold leading-5',
                  status.className,
                ].join(' ')}
              >
                {status.label}
              </span>
              {(sentAt || openedAt || nextAttemptAt) && (
                <div className="grid gap-1 text-xs leading-5 text-muted">
                  {sentAt && (
                    <p>Sent <time dateTime={sentAt}>{formatDateTime(sentAt)}</time></p>
                  )}
                  {openedAt && (
                    <p>Opened <time dateTime={openedAt}>{formatDateTime(openedAt)}</time></p>
                  )}
                  {!sentAt && nextAttemptAt && (
                    <p>Next attempt <time dateTime={nextAttemptAt}>{formatDateTime(nextAttemptAt)}</time></p>
                  )}
                </div>
              )}
            </div>
          </li>
        );
      })}
    </ul>
  );
};

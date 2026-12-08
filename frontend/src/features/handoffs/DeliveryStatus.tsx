import { formatDateTime } from '../../components/handoff/HandoffList';
import type { RecipientDelivery } from '../../types';

const labels: Record<RecipientDelivery['status'], string> = {
  pending: 'Queued',
  processing: 'Sending',
  sent: 'Sent',
  failed: 'Could not send',
};

export const DeliveryStatus = ({
  recipientEmails,
  recipients,
  notShared,
  unavailable,
}: {
  recipientEmails: string[];
  recipients: RecipientDelivery[];
  notShared: boolean;
  unavailable: boolean;
}) => {
  const deliveryByEmail = new Map(
    recipients.map((recipient) => [recipient.recipientEmail.toLowerCase(), recipient]),
  );

  return (
    <ul className="mt-4 divide-y divide-line border-y border-line">
      {recipientEmails.map((email) => {
        const recipient = deliveryByEmail.get(email.toLowerCase());
        const label = unavailable
          ? 'Unavailable'
          : notShared
            ? 'Not sent'
            : recipient
              ? labels[recipient.status]
              : 'Status unavailable';
        const sentAt = recipient?.status === 'sent' ? recipient.sentAt : undefined;
        const detail = recipient?.status === 'processing' && recipient.nextAttemptAt
          ? 'Next attempt ' + formatDateTime(recipient.nextAttemptAt)
          : null;
        const statusClass = unavailable || notShared
          ? 'border-line bg-white text-muted'
          : recipient?.status === 'failed'
            ? 'border-berry/30 bg-berry-pale text-berry-deep'
            : recipient?.status === 'sent'
              ? 'border-relay/35 bg-relay-pale text-relay-deep'
              : 'border-line bg-white text-muted';

        return (
          <li key={email} className="flex min-w-0 flex-wrap items-center justify-between gap-x-4 gap-y-2 py-3.5">
            <span className="min-w-0 flex-1 break-all text-sm leading-6 text-ink">{email}</span>
            <span className="inline-flex shrink-0 items-center gap-2">
              <span
                className={[
                  'inline-flex min-h-8 items-center rounded-full border px-2.5 text-sm font-semibold leading-5',
                  statusClass,
                ].join(' ')}
              >
                {label}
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

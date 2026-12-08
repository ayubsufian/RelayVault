import { formatDateTime } from '../../components/handoff/HandoffList';
import type { RecipientDelivery } from '../../types';

const labels: Record<RecipientDelivery['status'], string> = {
  pending: 'Queued',
  processing: 'Sending',
  sent: 'Sent',
  failed: 'Could not send',
};

export const DeliveryStatus = ({
  recipients,
  notShared,
}: {
  recipients: RecipientDelivery[];
  notShared: boolean;
}) => {
  if (notShared) {
    return (
      <p className="border-l-2 border-line pl-4 text-sm leading-6 text-muted">
        This handoff has not been shared, so no recipient emails have been sent.
      </p>
    );
  }
  return (
    <ul className="divide-y divide-line border-y border-line">
      {recipients.map((recipient) => (
        <li key={recipient.recipientIndex + ':' + recipient.recipientEmail} className="flex flex-wrap items-start justify-between gap-2 py-3.5">
          <span className="min-w-0 break-all text-sm text-ink">{recipient.recipientEmail}</span>
          <span
            className={[
              'text-sm font-semibold',
              recipient.status === 'failed' ? 'text-berry-deep' : 'text-muted',
            ].join(' ')}
          >
            {labels[recipient.status]}
            {recipient.status === 'sent' && recipient.sentAt ? ' · ' + formatDateTime(recipient.sentAt) : ''}
            {recipient.status === 'processing' && recipient.nextAttemptAt ? ' · next attempt ' + formatDateTime(recipient.nextAttemptAt) : ''}
          </span>
        </li>
      ))}
    </ul>
  );
};

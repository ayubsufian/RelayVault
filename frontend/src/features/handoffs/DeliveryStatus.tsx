import { formatDateTime } from '../../components/handoff/HandoffList';
import type { RecipientDelivery } from '../../types';

const labels: Record<RecipientDelivery['status'], string> = {
  pending: 'Email queued',
  processing: 'Sending email',
  sent: 'Email sent',
  failed: 'Email could not be sent',
};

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
        const linkStatus = !trackingEnabled
          ? null
          : handoffViewed && !hasTrackedRecipient
            ? 'Link not tracked'
            : viewedRecipientIndex === recipientIndex
              ? 'Link opened'
              : 'Link not opened';
        const label = unavailable
          ? 'Email status unavailable'
          : notShared
            ? 'Email not sent'
            : recipient
              ? labels[recipient.status]
              : 'Email status unavailable';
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
        const linkStatusClass = linkStatus === 'Link opened'
          ? 'border-status-viewed/35 bg-status-viewed-pale text-status-viewed-deep'
          : 'border-line bg-paper text-muted';
        return (
          <li key={email} className="flex min-w-0 flex-wrap items-center justify-between gap-x-4 gap-y-2 py-3.5">
            <div className="min-w-0 flex-1">
              <span className="break-all text-sm leading-6 text-ink">{email}</span>
              {linkStatus && (
                <span className={[
                  'mt-1 inline-flex min-h-6 items-center rounded-full border px-2 text-xs font-medium leading-5',
                  linkStatusClass,
                ].join(' ')}>
                  {linkStatus}
                </span>
              )}
            </div>
            <span className="inline-flex shrink-0 flex-wrap items-center justify-end gap-2">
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

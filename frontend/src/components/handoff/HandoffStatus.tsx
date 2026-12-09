import type { HandoffStatus as HandoffState } from '../../types';

const statusDetails: Record<HandoffState, { label: string; className: string }> = {
  draft: { label: 'Draft', className: 'border-line bg-paper text-muted' },
  active: { label: 'Active', className: 'border-relay/35 bg-relay-pale text-relay-deep' },
  viewed: { label: 'Viewed', className: 'border-status-viewed/35 bg-status-viewed-pale text-status-viewed-deep' },
  expired: { label: 'Expired', className: 'border-seal/50 bg-seal-pale text-ink' },
  revoked: { label: 'Revoked', className: 'border-berry/30 bg-berry-pale text-berry-deep' },
};

export const HandoffStatus = ({ status }: { status: HandoffState }) => {
  const detail = statusDetails[status];
  return (
    <span className={'inline-flex min-h-8 items-center rounded-full border px-2.5 text-sm font-semibold leading-5 ' + detail.className}>
      {detail.label}
    </span>
  );
};

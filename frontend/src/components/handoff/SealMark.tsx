import type { HandoffStatus } from '../../types';

export const SealMark = ({ status }: { status?: HandoffStatus }) => (
  <span
    className={[
      'relative inline-grid h-10 w-10 shrink-0 place-items-center rounded-md border',
      status === 'viewed'
        ? 'border-relay bg-relay-pale'
        : status === 'revoked' || status === 'expired'
          ? 'border-line bg-paper'
          : 'border-seal/70 bg-seal-pale',
    ].join(' ')}
    aria-hidden="true"
  >
    <svg viewBox="0 0 24 24" className="h-5 w-5 text-ink" fill="none">
      <path d="M4 7.5 12 13l8-5.5M5 6h14a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1Z" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" />
      <path d="M12 4v4.2" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  </span>
);

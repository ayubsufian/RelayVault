export type StatusBadgeTone = 'info' | 'success' | 'warning' | 'error' | 'viewed';

const toneClasses: Record<StatusBadgeTone, string> = {
  info: 'border-line bg-paper text-muted',
  success: 'border-relay/35 bg-relay-pale text-relay-deep',
  warning: 'border-seal/50 bg-seal-pale text-ink',
  error: 'border-berry/30 bg-berry-pale text-berry-deep',
  viewed: 'border-status-viewed/35 bg-status-viewed-pale text-status-viewed-deep',
};

export const StatusBadge = ({ label, tone }: { label: string; tone: StatusBadgeTone }) => (
  <span className={'inline-flex min-h-8 items-center rounded-full border px-2.5 text-sm font-semibold leading-5 ' + toneClasses[tone]}>
    {label}
  </span>
);

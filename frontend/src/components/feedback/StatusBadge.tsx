export type StatusBadgeTone = 'info' | 'success' | 'warning' | 'error' | 'viewed' | 'setup' | 'pending' | 'released' | 'paused';

const blueStatusClasses = 'border-status-viewed/35 bg-status-viewed-pale text-status-viewed-deep';

const toneClasses: Record<StatusBadgeTone, string> = {
  info: 'border-line bg-paper text-muted',
  success: 'border-relay/35 bg-relay-pale text-relay-deep',
  warning: 'border-seal/50 bg-seal-pale text-ink',
  error: 'border-berry/30 bg-berry-pale text-berry-deep',
  viewed: blueStatusClasses,
  setup: 'border-orange-300 bg-orange-50 text-orange-950',
  pending: blueStatusClasses,
  released: 'border-violet-300 bg-violet-50 text-violet-950',
  paused: 'border-slate-300 bg-slate-100 text-slate-800',
};

export const StatusBadge = ({ label, tone, role }: { label: string; tone: StatusBadgeTone; role?: 'status' }) => (
  <span role={role} className={'inline-flex min-h-8 items-center rounded-full border px-2.5 text-sm font-semibold leading-5 ' + toneClasses[tone]}>
    {label}
  </span>
);

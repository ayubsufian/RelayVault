import { SealMark } from '../handoff/SealMark';

export const Brand = ({ compact = false }: { compact?: boolean }) => (
  <a href="/app" aria-label={compact ? 'RelayVault' : undefined} className="inline-flex items-center gap-2.5 rounded-control text-ink focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-relay">
    <SealMark />
    {!compact && <span className="font-display text-xl tracking-tight">RelayVault</span>}
  </a>
);

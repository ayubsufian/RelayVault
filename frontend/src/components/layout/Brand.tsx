import { SealMark } from '../handoff/SealMark';

export const Brand = ({ compact = false, href = '/app' }: { compact?: boolean; href?: string }) => (
  <a href={href} aria-label={compact ? 'RelayVault' : undefined} className="inline-flex items-center gap-2.5 rounded-control text-ink focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-relay">
    <SealMark />
    {!compact && <span className="font-display text-xl tracking-tight">RelayVault</span>}
  </a>
);

import type { HandoffStatus as HandoffState } from '../../types';
import { StatusBadge, type StatusBadgeTone } from '../feedback/StatusBadge';

const statusDetails: Record<HandoffState, { label: string; tone: StatusBadgeTone }> = {
  draft: { label: 'Draft', tone: 'info' },
  active: { label: 'Active', tone: 'success' },
  viewed: { label: 'Opened', tone: 'viewed' },
  expired: { label: 'Expired', tone: 'warning' },
  revoked: { label: 'Revoked', tone: 'error' },
};

export const HandoffStatus = ({ status, label }: { status: HandoffState; label?: string }) => (
  <StatusBadge {...statusDetails[status]} label={label ?? statusDetails[status].label} />
);

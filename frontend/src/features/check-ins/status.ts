import type { StatusBadgeTone } from '../../components/feedback/StatusBadge';
import type { SafetyCheckIn } from '../../types';

export type CheckInStatusBadgeDetails = {
  label: string;
  tone: StatusBadgeTone;
};

export const getCheckInStatusBadgeDetails = (checkIn: SafetyCheckIn | null): CheckInStatusBadgeDetails => {
  if (!checkIn) return { label: 'Not set up', tone: 'info' };

  switch (checkIn.status) {
    case 'setup':
      return checkIn.contacts.length > 0
        ? { label: 'Awaiting confirmation', tone: 'pending' }
        : { label: 'Setup needed', tone: 'setup' };
    case 'active':
      return { label: 'On schedule', tone: 'success' };
    case 'grace':
      return { label: 'Overdue', tone: 'warning' };
    case 'released':
      return { label: 'Released', tone: 'released' };
    case 'paused':
      return { label: 'Paused', tone: 'paused' };
    default: {
      const unhandledStatus: never = checkIn.status;
      return unhandledStatus;
    }
  }
};

export const unavailableCheckInStatusBadge: CheckInStatusBadgeDetails = {
  label: 'Status unavailable',
  tone: 'error',
};

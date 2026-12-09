import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { HandoffList } from './HandoffList';
import { HandoffStatus } from './HandoffStatus';
import type { Handoff, HandoffStatus as HandoffState } from '../../types';

const makeHandoff = (status: HandoffState, changes: Partial<Handoff> = {}): Handoff => ({
  id: '0123456789abcdef01234567',
  title: 'A long title for a careful handoff',
  recipientEmails: ['first@example.test', 'second@example.test'],
  expiresAt: new Date(Date.now() + 60_000).toISOString(),
  status,
  viewedAt: status === 'viewed' ? '2026-01-01T10:00:00.000Z' : null,
  viewedRecipientIndex: status === 'viewed' ? 0 : null,
  recipientTrackingEnabled: status !== 'draft',
  sharedAt: status === 'draft' ? null : '2026-01-01T09:00:00.000Z',
  revokedAt: status === 'revoked' ? '2026-01-02T09:00:00.000Z' : null,
  createdAt: '2026-01-01T08:00:00.000Z',
  updatedAt: '2026-01-01T09:00:00.000Z',
  ...changes,
});

describe('handoff display', () => {
  it.each([
    ['draft', 'Draft'],
    ['active', 'Active'],
    ['viewed', 'Opened'],
    ['expired', 'Expired'],
    ['revoked', 'Revoked'],
  ] as const)('renders the %s lifecycle state in the shared status component', (status, label) => {
    render(<HandoffStatus status={status} />);
    expect(screen.getByText(label)).toBeTruthy();
  });

  it('shows handoff states and recipient counts in the listing', () => {
    render(
      <HandoffList
        sortBy="created"
        sortOrder="descending"
        statusFilters={[]}
        onSort={() => undefined}
        onToggleStatus={() => undefined}
        onClearStatuses={() => undefined}
        handoffs={[
          makeHandoff('viewed'),
          makeHandoff('revoked', { id: '1123456789abcdef01234567', title: 'A revoked handoff' }),
          makeHandoff('active', {
            id: '2123456789abcdef01234567',
            title: 'An expired handoff',
            expiresAt: new Date(Date.now() - 60_000).toISOString(),
          }),
        ]}
      />,
    );

    expect(screen.getByRole('link', { name: /A long title for a careful handoff/ })).toBeTruthy();
    expect(screen.getByText('Opened')).toBeTruthy();
    expect(screen.getByText('Revoked')).toBeTruthy();
    expect(screen.getByText('Expired')).toBeTruthy();
    expect(screen.getByRole('columnheader', { name: 'Recipients' })).toBeTruthy();
    expect(screen.getAllByRole('cell', { name: '2' })).toHaveLength(3);
  });
});

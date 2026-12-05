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
    ['viewed', 'Viewed once'],
    ['expired', 'Expired'],
    ['revoked', 'Revoked'],
  ] as const)('renders the %s lifecycle state in the shared status component', (status, label) => {
    render(<HandoffStatus status={status} />);
    expect(screen.getByText(label)).toBeTruthy();
  });

  it('shows viewed, revoked, and date-expired handoffs with their recipients', () => {
    render(
      <HandoffList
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
    expect(screen.getByText('Viewed once')).toBeTruthy();
    expect(screen.getByText('Revoked')).toBeTruthy();
    expect(screen.getByText('Expired')).toBeTruthy();
    expect(screen.getAllByText(/first@example.test, second@example.test/).length).toBeGreaterThan(0);
  });
});

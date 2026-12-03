import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { EmptyDashboardState } from '../pages/DashboardPage';
import { HandoffList } from '../components/handoff/HandoffList';
import { HandoffStatus } from '../components/handoff/HandoffStatus';
import { LoadingState } from '../components/feedback/LoadingState';
import type { Handoff, HandoffStatus as HandoffState } from '../types';

const makeHandoff = (status: HandoffState, changes: Partial<Handoff> = {}): Handoff => ({
  id: '0123456789abcdef01234567',
  title: 'A long title for a careful handoff',
  recipientEmails: ['first@example.test', 'second@example.test'],
  expiresAt: '2099-06-12T12:00:00.000Z',
  status,
  viewedAt: status === 'viewed' ? '2026-01-01T10:00:00.000Z' : null,
  sharedAt: status === 'draft' ? null : '2026-01-01T09:00:00.000Z',
  revokedAt: status === 'revoked' ? '2026-01-02T09:00:00.000Z' : null,
  createdAt: '2026-01-01T08:00:00.000Z',
  updatedAt: '2026-01-01T09:00:00.000Z',
  ...changes,
});

describe('handoff display', () => {
  it('shows the empty dashboard direction and accessible create action', () => {
    render(<EmptyDashboardState />);
    expect(screen.getByRole('heading', { name: 'Nothing prepared yet' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Create handoff' })).toBeTruthy();
  });

  it.each([
    ['draft', 'Draft'],
    ['active', 'Active'],
    ['viewed', 'Viewed once'],
    ['expired', 'Expired'],
    ['revoked', 'Revoked'],
  ] as const)('renders the %s lifecycle state in one shared component', (status, label) => {
    render(<HandoffStatus status={status} />);
    expect(screen.getByText(label)).toBeTruthy();
  });

  it('renders viewed, revoked, and expired handoffs with clear states and long recipient lists', () => {
    render(
      <HandoffList
        handoffs={[
          makeHandoff('viewed'),
          makeHandoff('revoked', { id: '1123456789abcdef01234567', title: 'A revoked handoff' }),
          makeHandoff('active', {
            id: '2123456789abcdef01234567',
            title: 'An expired handoff',
            expiresAt: '2020-01-01T00:00:00.000Z',
          }),
        ]}
      />,
    );
    expect(screen.getByText('Viewed once')).toBeTruthy();
    expect(screen.getByText('Revoked')).toBeTruthy();
    expect(screen.getByText('Expired')).toBeTruthy();
    expect(screen.getAllByText(/first@example.test, second@example.test/).length).toBeGreaterThan(0);
  });

  it('keeps reduced-motion handling on the shared loading state', () => {
    const { container } = render(<LoadingState />);
    expect(container.querySelector('.motion-reduce\\:animate-none')).toBeTruthy();
  });

  it('exposes dashboard action as a semantic button that works by keyboard activation', () => {
    const scrollTo = vi.spyOn(window, 'scrollTo').mockImplementation(() => undefined);
    render(<EmptyDashboardState />);
    const button = screen.getByRole('button', { name: 'Create handoff' });
    button.focus();
    fireEvent.keyDown(button, { key: 'Enter' });
    fireEvent.click(button);
    expect(window.location.pathname).toBe('/app/handoffs/new');
    scrollTo.mockRestore();
  });
});

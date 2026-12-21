import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { EmptyDashboardState } from './DashboardPage';

describe('empty dashboard state', () => {
  it('explains how to prepare a first handoff and offers an accessible create action', () => {
    render(<EmptyDashboardState />);

    expect(screen.getByRole('heading', { name: 'No instructions yet' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Create instructions' })).toBeTruthy();
  });

  it('supports keyboard activation of the create action', async () => {
    const user = userEvent.setup();
    vi.spyOn(window, 'scrollTo').mockImplementation(() => undefined);
    render(<EmptyDashboardState />);
    const button = screen.getByRole('button', { name: 'Create instructions' });

    await user.tab();
    expect(document.activeElement).toBe(button);
    await user.keyboard('{Enter}');

    expect(window.location.pathname).toBe('/app/handoffs/new');
  });
});

import { describe, expect, it, vi } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { HandoffEditor } from './HandoffEditor';

vi.mock('../../app/providers/SessionProvider', () => ({
  useSession: () => ({ signOut: vi.fn() }),
}));

describe('handoff editor', () => {
  it('submits a valid draft from the keyboard and sends the documented request shape', async () => {
    const scrollTo = vi.spyOn(window, 'scrollTo').mockImplementation(() => undefined);
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(
        JSON.stringify({
          message: 'Handoff created successfully',
          handoff: {
            id: '0123456789abcdef01234567',
            title: 'Family access note',
            recipientEmails: ['lee@example.test'],
            expiresAt: '2099-01-01T00:00:00.000Z',
            status: 'draft',
            viewedAt: null,
            viewedRecipientIndex: null,
            recipientTrackingEnabled: false,
            sharedAt: null,
            revokedAt: null,
            createdAt: '2026-01-01T00:00:00.000Z',
            updatedAt: '2026-01-01T00:00:00.000Z',
          },
        }),
        { status: 201, headers: { 'content-type': 'application/json' } },
      ),
    );
    vi.stubGlobal('fetch', fetchMock);
    const user = userEvent.setup();
    render(<HandoffEditor mode="create" />);

    await user.type(screen.getByLabelText('Title'), 'Family access note');
    await user.type(screen.getByLabelText('Instructions'), 'The spare key is in the blue box.');
    await user.type(screen.getByLabelText('Recipient email addresses'), 'lee@example.test');
    const submit = screen.getByRole('button', { name: 'Save draft' });
    submit.focus();
    await user.keyboard('{Enter}');

    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(1));
    const [, request] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(request.method).toBe('POST');
    expect(JSON.parse(String(request.body))).toMatchObject({
      title: 'Family access note',
      instructions: 'The spare key is in the blue box.',
      recipientEmails: ['lee@example.test'],
    });
    expect(window.location.pathname).toBe('/app/handoffs/0123456789abcdef01234567');
    scrollTo.mockRestore();
  });
});

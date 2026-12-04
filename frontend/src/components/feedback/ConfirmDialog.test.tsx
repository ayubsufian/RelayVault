import { useState } from 'react';
import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ConfirmDialog } from './ConfirmDialog';

const DialogHarness = () => {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button onClick={() => setOpen(true)}>Open confirmation</button>
      <ConfirmDialog
        open={open}
        title="Revoke handoff?"
        confirmLabel="Revoke handoff"
        onCancel={() => setOpen(false)}
        onConfirm={() => setOpen(false)}
      >
        Recipients will no longer be able to open this handoff.
      </ConfirmDialog>
    </>
  );
};

describe('confirmation dialog', () => {
  it('traps keyboard focus, closes with Escape, and returns focus to its opener', async () => {
    const user = userEvent.setup();
    render(<DialogHarness />);
    const opener = screen.getByRole('button', { name: 'Open confirmation' });
    await user.click(opener);

    const cancel = screen.getByRole('button', { name: 'Cancel' });
    const confirm = screen.getByRole('button', { name: 'Revoke handoff' });
    expect(document.activeElement).toBe(cancel);
    expect(screen.getByRole('dialog').getAttribute('aria-describedby')).toBeTruthy();

    await user.keyboard('{Tab}');
    expect(document.activeElement).toBe(confirm);
    await user.keyboard('{Tab}');
    expect(document.activeElement).toBe(cancel);
    await user.keyboard('{Escape}');

    expect(screen.queryByRole('dialog')).toBeNull();
    expect(document.activeElement).toBe(opener);
  });
});

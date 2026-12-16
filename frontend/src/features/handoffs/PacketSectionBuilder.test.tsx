import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { PacketSectionBuilder, type PacketSectionDraft } from './PacketSectionBuilder';

describe('PacketSectionBuilder', () => {
  it('allows choosing an attachment before recipients are added', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    const section: PacketSectionDraft = {
      key: 'section-1',
      category: 'other',
      title: '',
      content: '',
      recipientEmails: [],
      files: [],
    };
    render(<PacketSectionBuilder sections={[section]} recipients={[]} onChange={onChange} />);

    const fileInput = screen.getByLabelText('Attachments') as HTMLInputElement;
    expect(fileInput.disabled).toBe(false);

    const attachment = new File(['record'], 'care-record.pdf', { type: 'application/pdf' });
    await user.upload(fileInput, attachment);

    expect(onChange).toHaveBeenCalledTimes(1);
    expect(onChange.mock.calls[0]?.[0]?.[0]?.files[0]?.file).toBe(attachment);
  });
});

import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { LoadingState } from './LoadingState';

describe('LoadingState', () => {
  it('announces loading and includes the reduced-motion override for the spinner', () => {
    render(<LoadingState label="Loading handoffs" />);

    expect(screen.getByRole('status').textContent).toContain('Loading handoffs');
    expect(document.querySelector('.motion-reduce\\:animate-none')).toBeTruthy();
  });
});

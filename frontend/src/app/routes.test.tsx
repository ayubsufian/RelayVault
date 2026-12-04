import { act, renderHook } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { useRoute } from './routes';

describe('route snapshot', () => {
  it('keeps a stable route object until the browser location changes', () => {
    const originalLocation = window.location.pathname + window.location.search;
    const { result, rerender, unmount } = renderHook(() => useRoute());
    const originalRoute = result.current;

    rerender();
    expect(result.current).toBe(originalRoute);

    act(() => {
      window.history.pushState({}, '', '/register');
      window.dispatchEvent(new PopStateEvent('popstate'));
    });
    expect(result.current).toEqual({ name: 'register' });

    const registerRoute = result.current;
    rerender();
    expect(result.current).toBe(registerRoute);

    act(() => {
      window.history.pushState({}, '', originalLocation);
      window.dispatchEvent(new PopStateEvent('popstate'));
    });
    unmount();
  });
});

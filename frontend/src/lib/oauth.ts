import { getApiBaseUrl } from './api/client';

export const launchOAuthPopup = (
  path: string,
  onClosed: () => void,
): (() => void) | null => {
  const popup = window.open(
    getApiBaseUrl() + path,
    'relayvault-google',
    'popup,width=520,height=680',
  );
  if (!popup) return null;
  const timer = window.setInterval(() => {
    if (popup.closed) {
      window.clearInterval(timer);
      onClosed();
    }
  }, 700);
  return () => window.clearInterval(timer);
};

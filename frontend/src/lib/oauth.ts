import { getApiBaseUrl } from './api/client';

export const launchOAuthPopup = (
  path: string,
): (() => void) | null => {
  const popup = window.open(
    getApiBaseUrl() + path,
    'relayvault-google',
    'popup,width=520,height=680',
  );
  if (!popup) return null;
  return () => {
    if (!popup.closed) popup.close();
  };
};

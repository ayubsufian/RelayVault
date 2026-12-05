import { getApiBaseUrl } from './api/client';

type OAuthPopup = {
  window: WindowProxy;
  close: () => void;
};

export const launchOAuthPopup = (
  path: string,
): OAuthPopup | null => {
  const popup = window.open(
    getApiBaseUrl() + path,
    'relayvault-google',
    'popup,width=520,height=680',
  );
  if (!popup) return null;
  return {
    window: popup,
    close: () => {
      if (!popup.closed) popup.close();
    },
  };
};

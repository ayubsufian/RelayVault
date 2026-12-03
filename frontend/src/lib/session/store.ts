let accessToken: string | null = null;
const listeners = new Set<() => void>();

export const getAccessToken = () => accessToken;

export const setAccessToken = (token: string | null) => {
  if (accessToken === token) return;
  accessToken = token;
  listeners.forEach((listener) => listener());
};

export const subscribeToAccessToken = (listener: () => void) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};

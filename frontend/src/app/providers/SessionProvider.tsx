import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useSyncExternalStore,
  useState,
  type ReactNode,
} from 'react';
import { apiRequest, refreshAccessToken } from '../../lib/api/client';
import { getAccessToken, setAccessToken, subscribeToAccessToken } from '../../lib/session/store';
import { ApiError } from '../../lib/errors/api-error';
import type { User } from '../../types';

type SessionStatus = 'loading' | 'anonymous' | 'authenticated';

interface SessionValue {
  status: SessionStatus;
  user: User | null;
  accessToken: string | null;
  signIn: (token: string, user: User) => void;
  updateUser: (user: User) => void;
  completeCookieSession: () => Promise<boolean>;
  signOut: () => Promise<void>;
  signOutAll: () => Promise<void>;
  pauseSessionValidation: (paused: boolean) => void;
}

const SessionContext = createContext<SessionValue | null>(null);

export const SessionProvider = ({ children }: { children: ReactNode }) => {
  const accessToken = useSyncExternalStore(subscribeToAccessToken, getAccessToken, () => null);
  const [session, setSession] = useSessionState();
  const [sessionValidationPaused, setSessionValidationPaused] = useState(false);

  useEffect(() => {
    let current = true;
    const restore = async () => {
      const token = await refreshAccessToken();
      if (!current) return;
      if (!token) {
        setSession({ status: 'anonymous', user: null });
        return;
      }
      try {
        const response = await apiRequest<{ user: User }>('/auth/me', {
          auth: true,
          refreshOnUnauthorized: false,
        });
        if (current) setSession({ status: 'authenticated', user: response.user });
      } catch {
        setAccessToken(null);
        if (current) setSession({ status: 'anonymous', user: null });
      }
    };
    void restore();
    return () => {
      current = false;
    };
  }, [setSession]);

  useEffect(() => {
    if (!accessToken && session.status === 'authenticated') {
      setSession({ status: 'anonymous', user: null });
    }
  }, [accessToken, session.status, setSession]);

  useEffect(() => {
    if (!accessToken || session.status !== 'authenticated' || sessionValidationPaused) return;

    let active = true;
    let checkInFlight = false;
    const checkSession = async () => {
      if (!active || checkInFlight || document.visibilityState === 'hidden') return;
      checkInFlight = true;
      try {
        await apiRequest('/auth/me', { auth: true });
      } catch (error) {
        if (active && error instanceof ApiError && error.status === 401) {
          setAccessToken(null);
          setSession({ status: 'anonymous', user: null });
        }
      } finally {
        checkInFlight = false;
      }
    };
    const checkWhenVisible = () => void checkSession();

    void checkSession();
    const intervalId = window.setInterval(checkSession, 15_000);
    document.addEventListener('visibilitychange', checkWhenVisible);
    window.addEventListener('focus', checkWhenVisible);

    return () => {
      active = false;
      window.clearInterval(intervalId);
      document.removeEventListener('visibilitychange', checkWhenVisible);
      window.removeEventListener('focus', checkWhenVisible);
    };
  }, [accessToken, session.status, setSession, sessionValidationPaused]);

  const value = useMemo<SessionValue>(
    () => ({
      ...session,
      accessToken,
      signIn: (token, user) => {
        setAccessToken(token);
        setSession({ status: 'authenticated', user });
      },
      updateUser: (user) => {
        setSession((current) => current.status === 'authenticated'
          ? { ...current, user }
          : current);
      },
      completeCookieSession: async () => {
        const token = await refreshAccessToken();
        if (!token) {
          setSession({ status: 'anonymous', user: null });
          return false;
        }
        try {
          const response = await apiRequest<{ user: User }>('/auth/me', {
            auth: true,
            refreshOnUnauthorized: false,
          });
          setSession({ status: 'authenticated', user: response.user });
          return true;
        } catch {
          setAccessToken(null);
          setSession({ status: 'anonymous', user: null });
          return false;
        }
      },
      signOut: async () => {
        try {
          await apiRequest('/auth/logout', { method: 'POST', auth: false });
        } catch {
          // Clear the in-memory session even when the server session is already gone.
        } finally {
          setAccessToken(null);
          setSession({ status: 'anonymous', user: null });
        }
      },
      signOutAll: async () => {
        await apiRequest('/auth/logout-all', { method: 'POST', auth: true });
        setAccessToken(null);
        setSession({ status: 'anonymous', user: null });
      },
      pauseSessionValidation: setSessionValidationPaused,
    }),
    [accessToken, session, setSession, setSessionValidationPaused],
  );

  return <SessionContext.Provider value={value}>{children}</SessionContext.Provider>;
};

function useSessionState() {
  const [session, setSession] = useState<{
    status: SessionStatus;
    user: User | null;
  }>({ status: 'loading', user: null });
  return [session, setSession] as const;
}

export const useSession = () => {
  const session = useContext(SessionContext);
  if (!session) throw new Error('useSession must be used within SessionProvider');
  return session;
};

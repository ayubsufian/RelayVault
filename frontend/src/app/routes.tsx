import { useSyncExternalStore } from 'react';
import { currentLocation, navigate } from '../lib/navigation';

export type Route =
  | { name: 'home' }
  | { name: 'privacy' }
  | { name: 'terms' }
  | { name: 'login' }
  | { name: 'register' }
  | { name: 'forgot' }
  | { name: 'reset'; token: string }
  | { name: 'verify'; token: string }
  | { name: 'confirm-email-change'; token: string }
  | { name: 'safety-confirm'; token: string }
  | { name: 'safety-release'; token: string }
  | { name: 'redeem'; token: string }
  | { name: 'dashboard' }
  | { name: 'create'; kind?: 'share' | 'check-in' }
  | { name: 'detail'; id: string }
  | { name: 'edit'; id: string }
  | { name: 'account' }
  | { name: 'google-link'; status: string }
  | { name: 'google-callback'; code: string; error: string }
  | { name: 'not-found' };

const parseRouteFromLocation = (): Route => {
  const path = window.location.pathname;
  const params = new URLSearchParams(window.location.search);
  if (path === '/') return { name: 'home' };
  if (path === '/privacy') return { name: 'privacy' };
  if (path === '/terms') return { name: 'terms' };
  if (path === '/login') return { name: 'login' };
  if (path === '/register') return { name: 'register' };
  if (path === '/forgot-password') return { name: 'forgot' };
  if (path === '/reset-password') return { name: 'reset', token: params.get('token') || '' };
  if (path === '/verify-email') return { name: 'verify', token: params.get('token') || '' };
  if (path === '/confirm-email-change') return { name: 'confirm-email-change', token: params.get('token') || '' };
  if (path === '/check-in/confirm') return { name: 'safety-confirm', token: params.get('token') || '' };
  if (path.startsWith('/check-in/redeem/')) return { name: 'safety-release', token: decodeURIComponent(path.slice('/check-in/redeem/'.length)) };
  if (path.startsWith('/redeem/')) return { name: 'redeem', token: decodeURIComponent(path.slice('/redeem/'.length)) };
  if (path === '/app' || path === '/app/') return { name: 'dashboard' };
  if (path === '/app/handoffs/new') {
    const kind = params.get('kind');
    return kind === 'share' || kind === 'check-in' ? { name: 'create', kind } : { name: 'create' };
  }
  if (path === '/app/account') return { name: 'account' };
  if (path === '/app/check-ins' || path === '/app/check-ins/') return { name: 'dashboard' };
  if (path === '/oauth/google/callback') {
    return {
      name: 'google-callback',
      code: params.get('code') || '',
      error: params.get('error') || '',
    };
  }
  if (path === '/oauth/google/link') return { name: 'google-link', status: params.get('status') || 'error' };
  const editMatch = path.match(/^\/app\/handoffs\/([^/]+)\/edit$/);
  if (editMatch) return { name: 'edit', id: editMatch[1] };
  const detailMatch = path.match(/^\/app\/handoffs\/([^/]+)$/);
  if (detailMatch) return { name: 'detail', id: detailMatch[1] };
  return { name: 'not-found' };
};

const serverRoute: Route = { name: 'login' };
let cachedLocation = '';
let cachedRoute: Route | null = null;

const routeFromLocation = (): Route => {
  const location = currentLocation();
  if (location === cachedLocation && cachedRoute) return cachedRoute;
  cachedLocation = location;
  cachedRoute = parseRouteFromLocation();
  return cachedRoute;
};

export const useRoute = () =>
  useSyncExternalStore(
    (listener) => {
      window.addEventListener('popstate', listener);
      return () => window.removeEventListener('popstate', listener);
    },
    routeFromLocation,
    () => serverRoute,
  );

export { navigate };

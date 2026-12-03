import { useEffect } from 'react';
import { ErrorBoundary } from './providers/ErrorBoundary';
import { SessionProvider, useSession } from './providers/SessionProvider';
import { useRoute, navigate } from './routes';
import { LoadingState } from '../components/feedback/LoadingState';
import { AuthPage } from '../features/auth/AuthPage';
import { AccountPage } from '../pages/AccountPage';
import { DashboardPage } from '../pages/DashboardPage';
import { HandoffDetailPage } from '../pages/HandoffDetailPage';
import { HandoffEditorPage } from '../pages/HandoffEditorPage';
import { RedemptionPage } from '../pages/RedemptionPage';

const AppContent = () => {
  const route = useRoute();
  const session = useSession();
  const isPublicFlow =
    route.name === 'login' ||
    route.name === 'register' ||
    route.name === 'forgot' ||
    route.name === 'reset' ||
    route.name === 'verify' ||
    route.name === 'redeem';
  const isAuthEntry =
    route.name === 'login' || route.name === 'register' || route.name === 'forgot';

  useEffect(() => {
    document.title = 'RelayVault';
    if (!isPublicFlow && session.status === 'anonymous') {
      navigate('/login', true);
    } else if (isAuthEntry && session.status === 'authenticated') {
      navigate('/app', true);
    }
  }, [isPublicFlow, isAuthEntry, session.status]);

  if (route.name === 'redeem') return <RedemptionPage key={route.token} token={route.token} />;
  if (!isPublicFlow && session.status === 'loading') {
    return (
      <main className="grid min-h-screen place-items-center bg-paper px-5">
        <LoadingState label="Checking your session" />
      </main>
    );
  }
  if (!isPublicFlow && session.status === 'anonymous') {
    return (
      <main className="grid min-h-screen place-items-center bg-paper px-5">
        <LoadingState label="Returning to sign-in" />
      </main>
    );
  }

  switch (route.name) {
    case 'login':
    case 'register':
    case 'forgot':
    case 'reset':
    case 'verify':
      return <AuthPage view={route.name} token={'token' in route ? route.token : ''} />;
    case 'dashboard':
      return <DashboardPage />;
    case 'create':
      return <HandoffEditorPage mode="create" />;
    case 'edit':
      return <HandoffEditorPage mode="edit" id={route.id} />;
    case 'detail':
      return <HandoffDetailPage id={route.id} />;
    case 'account':
      return <AccountPage />;
    default:
      return (
        <main className="grid min-h-screen place-items-center bg-paper px-5">
          <section className="max-w-md border border-line bg-white p-8">
            <h1 className="font-display text-3xl text-ink">We could not find that page</h1>
            <p className="mt-3 text-sm leading-6 text-muted">Return to your handoffs to continue.</p>
            <button
              type="button"
              onClick={() => navigate(session.status === 'authenticated' ? '/app' : '/login')}
              className="mt-6 min-h-11 rounded-control bg-relay px-4 py-2.5 text-sm font-semibold text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-relay"
            >
              {session.status === 'authenticated' ? 'Your handoffs' : 'Go to sign-in'}
            </button>
          </section>
        </main>
      );
  }
};

export const App = () => (
  <ErrorBoundary>
    <SessionProvider>
      <AppContent />
    </SessionProvider>
  </ErrorBoundary>
);

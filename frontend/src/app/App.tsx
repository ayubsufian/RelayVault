import { useEffect } from 'react';
import { ErrorBoundary } from './providers/ErrorBoundary';
import { SessionProvider, useSession } from './providers/SessionProvider';
import { ThemeProvider } from './providers/ThemeProvider';
import { useRoute, navigate } from './routes';
import { LoadingState } from '../components/feedback/LoadingState';
import { Button } from '../components/form/Button';
import { AuthPage } from '../features/auth/AuthPage';
import { AccountPage } from '../pages/AccountPage';
import { DashboardPage } from '../pages/DashboardPage';
import { HandoffDetailPage } from '../pages/HandoffDetailPage';
import { HandoffEditorPage } from '../pages/HandoffEditorPage';
import { RedemptionPage } from '../pages/RedemptionPage';
import { GoogleLinkResultPage } from '../pages/GoogleLinkResultPage';
import { GoogleLoginCallbackPage } from '../pages/GoogleLoginCallbackPage';
import { ConfirmEmailChangePage } from '../pages/ConfirmEmailChangePage';
import { SafetyContactConfirmationPage, SafetyReleasePage } from '../pages/SafetyInstructions';

const AppContent = () => {
  const route = useRoute();
  const session = useSession();
  const isPublicFlow =
    route.name === 'login' ||
    route.name === 'register' ||
    route.name === 'forgot' ||
    route.name === 'reset' ||
    route.name === 'verify' ||
    route.name === 'confirm-email-change' ||
    route.name === 'safety-confirm' ||
    route.name === 'safety-release' ||
    route.name === 'redeem' ||
    route.name === 'google-link' ||
    route.name === 'google-callback';
  const isAuthEntry =
    route.name === 'login' || route.name === 'register' || route.name === 'forgot';

  useEffect(() => {
    document.title = 'RelayVault';
    if (window.location.pathname === '/app/check-ins' || window.location.pathname === '/app/check-ins/') {
      navigate('/app', true);
    } else if (!isPublicFlow && session.status === 'anonymous') {
      navigate('/login', true);
    } else if (isAuthEntry && session.status === 'authenticated') {
      navigate('/app', true);
    }
  }, [isPublicFlow, isAuthEntry, session.status]);

  if (route.name === 'redeem') return <RedemptionPage key={route.token} token={route.token} />;
  if (route.name === 'google-link') return <GoogleLinkResultPage status={route.status} />;
  if (route.name === 'google-callback') {
    return <GoogleLoginCallbackPage code={route.code} error={route.error} />;
  }
  if (route.name === 'confirm-email-change') return <ConfirmEmailChangePage token={route.token} />;
  if (route.name === 'safety-confirm') return <SafetyContactConfirmationPage token={route.token} />;
  if (route.name === 'safety-release') return <SafetyReleasePage token={route.token} />;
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
      return <HandoffEditorPage mode="create" kind={route.kind} />;
    case 'edit':
      return <HandoffEditorPage mode="edit" id={route.id} />;
    case 'detail':
      return <HandoffDetailPage id={route.id} />;
    case 'account':
      return <AccountPage />;
    default:
      return (
        <main className="grid min-h-screen place-items-center bg-paper px-5">
          <section className="max-w-md border border-line bg-surface p-8">
            <h1 className="font-display text-3xl text-ink">We could not find that page</h1>
            <p className="mt-3 text-sm leading-6 text-muted">Return to your instructions to continue.</p>
            <Button
              tone="primary"
              onClick={() => navigate(session.status === 'authenticated' ? '/app' : '/login')}
              className="mt-6"
            >
              {session.status === 'authenticated' ? 'Your instructions' : 'Go to sign-in'}
            </Button>
          </section>
        </main>
      );
  }
};

export const App = () => (
  <ErrorBoundary>
    <ThemeProvider>
      <SessionProvider>
        <AppContent />
      </SessionProvider>
    </ThemeProvider>
  </ErrorBoundary>
);

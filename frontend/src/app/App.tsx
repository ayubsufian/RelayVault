import { useEffect } from 'react';
import { ErrorBoundary } from './providers/ErrorBoundary';
import { LanguageProvider, useLanguage } from './providers/LanguageProvider';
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
import { HomePage } from '../pages/HomePage';
import { PrivacyPage } from '../pages/PrivacyPage';
import { TermsPage } from '../pages/TermsPage';
import { privacyCopy } from '../lib/privacyCopy';
import { termsCopy } from '../lib/termsCopy';
import { accountCopy } from '../lib/accountCopy';
import { authCopy } from '../lib/authCopy';
import { dashboardCopy } from '../lib/dashboardCopy';

const AppContent = () => {
  const route = useRoute();
  const session = useSession();
  const { language, t } = useLanguage();
  const isPublicFlow =
    route.name === 'home' ||
    route.name === 'privacy' ||
    route.name === 'terms' ||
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
    const pageDetails: Record<string, [string, string]> = {
      home: ['RelayVault — Private instructions, shared with care', 'Prepare private instructions and choose how trusted people can receive them, including through scheduled check-ins.'],
      privacy: [privacyCopy[language].metaTitle, privacyCopy[language].metaDescription],
      terms: [termsCopy[language].metaTitle, termsCopy[language].metaDescription],
      login: [authCopy[language].metaTitle, authCopy[language].metaDescription],
      register: [authCopy[language].registerMetaTitle, authCopy[language].registerMetaDescription],
      forgot: [authCopy[language].forgotMetaTitle, authCopy[language].forgotMetaDescription],
      dashboard: [`${t('instructions')} | RelayVault`, dashboardCopy[language].description],
      account: [`${accountCopy[language].title} | RelayVault`, accountCopy[language].description],
    };
    const [title, description] = pageDetails[route.name] || ['RelayVault', 'Prepare private instructions and scheduled check-ins for people you trust.'];
    document.title = title;
    document.querySelector('meta[name="description"]')?.setAttribute('content', description);
    if (window.location.pathname === '/app/check-ins' || window.location.pathname === '/app/check-ins/') {
      navigate('/app', true);
    } else if (!isPublicFlow && session.status === 'anonymous') {
      navigate('/login', true);
    } else if (isAuthEntry && session.status === 'authenticated') {
      navigate('/app', true);
    }
  }, [route.name, isPublicFlow, isAuthEntry, session.status, language]);

  useEffect(() => {
    if (route.name !== 'home') return;
    document.title = t('homeMetaTitle');
    document.querySelector('meta[name="description"]')?.setAttribute('content', t('homeMetaDescription'));
  }, [route.name, t]);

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
    case 'home':
      return <HomePage />;
    case 'privacy':
      return <PrivacyPage />;
    case 'terms':
      return <TermsPage />;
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
    <LanguageProvider>
      <ThemeProvider>
        <SessionProvider>
          <AppContent />
        </SessionProvider>
      </ThemeProvider>
    </LanguageProvider>
  </ErrorBoundary>
);

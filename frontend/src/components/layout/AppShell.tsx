import { useEffect, useState, type ReactNode } from 'react';
import { Brand } from './Brand';
import { navigate } from '../../lib/navigation';
import { useSession } from '../../app/providers/SessionProvider';
import { Button } from '../form/Button';
import { ProfilePicture } from './ProfilePicture';
import { ThemeToggle } from './ThemeToggle';
import { LanguagePicker } from './LanguagePicker';
import { useLanguage } from '../../app/providers/LanguageProvider';

const navItem = (active: boolean, collapsed: boolean) =>
  [
    'flex min-h-11 items-center rounded-control text-sm font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-relay',
    collapsed ? 'justify-center px-0' : 'gap-3 px-3',
    active ? 'bg-relay-pale text-relay-deep' : 'text-muted hover:bg-paper hover:text-ink',
  ].join(' ');

export const AppShell = ({
  children,
  section = 'instructions',
}: {
  children: ReactNode;
  section?: 'instructions' | 'account';
}) => {
  const session = useSession();
  const { language, t } = useLanguage();
  const user = session.user;
  const [sidebarCollapsed, setSidebarCollapsed] = useState(() => {
    try {
      return window.localStorage.getItem('relayvault.sidebar.collapsed') === 'true';
    } catch {
      return false;
    }
  });

  useEffect(() => {
    try {
      window.localStorage.setItem('relayvault.sidebar.collapsed', String(sidebarCollapsed));
    } catch {
      // Keep the sidebar usable when browser storage is unavailable.
    }
  }, [sidebarCollapsed]);

  const logout = async () => {
    await session.signOut();
    navigate('/login', true);
  };
  const navigation = (collapsed = false) => (
    <>
      <a
        href="/app"
        onClick={(event) => {
          if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
          event.preventDefault();
          navigate('/app');
        }}
        className={navItem(section === 'instructions', collapsed)}
        aria-current={section === 'instructions' ? 'page' : undefined}
        title={collapsed ? t('instructions') : undefined}
      >
        <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className="h-5 w-5 shrink-0">
          <path d="M5 4.75h14a1.25 1.25 0 0 1 1.25 1.25v12A1.25 1.25 0 0 1 19 19.25H5A1.25 1.25 0 0 1 3.75 18V6A1.25 1.25 0 0 1 5 4.75Z" />
          <path d="M8 8h8M8 12h8M8 16h5" />
        </svg>
        <span className={collapsed ? 'sr-only' : undefined}>{t('instructions')}</span>
      </a>
      <a
        href="/app/account"
        onClick={(event) => {
          if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
          event.preventDefault();
          navigate('/app/account');
        }}
        className={navItem(section === 'account', collapsed)}
        aria-current={section === 'account' ? 'page' : undefined}
        title={collapsed ? t('account') : undefined}
      >
        <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className="h-5 w-5 shrink-0">
          <circle cx="12" cy="8" r="3.25" />
          <path d="M5.5 19a6.5 6.5 0 0 1 13 0" />
        </svg>
        <span className={collapsed ? 'sr-only' : undefined}>{t('account')}</span>
      </a>
    </>
  );

  return (
    <div lang={language} className="min-h-screen bg-paper text-ink">
      <header className="sticky top-0 z-20 flex min-h-16 flex-wrap items-center justify-between gap-2 border-b border-line bg-paper/95 px-4 py-2 backdrop-blur-sm md:hidden">
        <Brand />
        <div className="flex flex-wrap items-center justify-end gap-1">
          <LanguagePicker />
          <ThemeToggle />
          <Button
            tone="quiet"
            size="small"
            onClick={() => void logout()}
            className="text-muted hover:bg-surface hover:text-ink"
          >
            {t('signOut')}
          </Button>
        </div>
      </header>
      <div className="mx-auto flex min-h-screen max-w-360">
        <aside
          className={[
            'sticky top-0 hidden h-screen shrink-0 flex-col border-r border-line bg-surface py-6 transition-[width,padding] duration-200 motion-reduce:transition-none md:flex',
            sidebarCollapsed ? 'w-20 px-2' : 'w-60 px-4',
          ].join(' ')}
        >
          <div className={[
            'flex',
            sidebarCollapsed ? 'flex-col items-center gap-2' : 'items-center justify-between gap-0',
          ].join(' ')}>
            <Brand compact={sidebarCollapsed} />
            <div className={sidebarCollapsed ? 'flex flex-col items-center gap-1' : 'flex items-center'}>
              <Button
                tone="quiet"
                size="icon"
                aria-label={sidebarCollapsed ? t('expandSidebar') : t('collapseSidebar')}
                aria-expanded={!sidebarCollapsed}
                aria-controls="app-sidebar-navigation"
                title={sidebarCollapsed ? t('expandSidebar') : t('collapseSidebar')}
                onClick={() => setSidebarCollapsed((collapsed) => !collapsed)}
                className="shrink-0 text-muted hover:bg-paper hover:text-ink"
              >
                <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className="h-5 w-5">
                  {sidebarCollapsed ? <path d="m9 5 7 7-7 7" /> : <path d="m15 5-7 7 7 7" />}
                </svg>
              </Button>
            </div>
          </div>
          <div className={[
            'mt-4',
            sidebarCollapsed ? 'flex flex-col items-center gap-1' : 'flex items-center justify-between gap-2',
          ].join(' ')}>
            <LanguagePicker compact={sidebarCollapsed} />
            <ThemeToggle />
          </div>
          <nav
            id="app-sidebar-navigation"
            aria-label={t('mainNavigation')}
            className={['grid gap-1.5', sidebarCollapsed ? 'mt-8' : 'mt-12'].join(' ')}
          >
            {navigation(sidebarCollapsed)}
          </nav>
          <div className={[
            'mt-auto border-t border-line pt-5',
            sidebarCollapsed ? 'flex flex-col items-center gap-2' : '',
          ].join(' ')}>
            <div className={[
              'flex min-w-0',
              sidebarCollapsed ? 'flex-col items-center gap-2' : 'items-center gap-2',
            ].join(' ')}>
              <div className={[
                'flex min-w-0',
                sidebarCollapsed ? 'flex-col items-center' : 'flex-1 items-center gap-3',
              ].join(' ')}>
                <ProfilePicture className="h-10 w-10 shrink-0 text-sm" name={user?.name} version={user?.profilePictureVersion} />
                <div className={sidebarCollapsed ? 'sr-only' : 'min-w-0'}>
                  <p className="truncate text-sm font-semibold text-ink">{user?.name || t('yourAccount')}</p>
                  <p className="mt-1 truncate text-xs text-muted">{user?.email}</p>
                </div>
              </div>
              <Button
                tone="quiet"
                size="icon"
                aria-label={t('signOut')}
                title={t('signOut')}
                onClick={() => void logout()}
                className="shrink-0 text-muted hover:bg-paper hover:text-ink"
              >
                <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className="h-5 w-5">
                  <path d="M14 3h5a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-5" />
                  <path d="m10 17 5-5-5-5" />
                  <path d="M15 12H3" />
                </svg>
              </Button>
            </div>
          </div>
        </aside>
        <div className="flex min-w-0 flex-1 flex-col">
          <main lang={language} className="mx-auto w-full max-w-6xl flex-1 px-4 pb-28 pt-7 sm:px-7 sm:pt-10 md:px-10 md:pb-12">
            {children}
          </main>
        </div>
      </div>
      <nav
        aria-label={t('mainNavigation')}
        className="fixed inset-x-0 bottom-0 z-20 grid grid-cols-2 gap-1 border-t border-line bg-surface/95 px-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-2 backdrop-blur-sm md:hidden"
      >
        {navigation()}
      </nav>
    </div>
  );
};

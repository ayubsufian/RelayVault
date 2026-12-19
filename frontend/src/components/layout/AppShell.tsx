import type { ReactNode } from 'react';
import { Brand } from './Brand';
import { navigate } from '../../lib/navigation';
import { useSession } from '../../app/providers/SessionProvider';
import { Button } from '../form/Button';
import { ProfilePicture } from './ProfilePicture';

const navItem = (active: boolean) =>
  [
    'flex min-h-11 items-center gap-3 rounded-control px-3 text-sm font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-relay',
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
  const user = session.user;
  const logout = async () => {
    await session.signOut();
    navigate('/login', true);
  };
  const navigation = (
    <>
      <a
        href="/app"
        onClick={(event) => {
          if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
          event.preventDefault();
          navigate('/app');
        }}
        className={navItem(section === 'instructions')}
        aria-current={section === 'instructions' ? 'page' : undefined}
      >
        <span aria-hidden="true">◫</span>
        Instructions
      </a>
      <a
        href="/app/account"
        onClick={(event) => {
          if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
          event.preventDefault();
          navigate('/app/account');
        }}
        className={navItem(section === 'account')}
        aria-current={section === 'account' ? 'page' : undefined}
      >
        <span aria-hidden="true">⌂</span>
        Account
      </a>
    </>
  );

  return (
    <div className="min-h-screen bg-paper text-ink">
      <header className="sticky top-0 z-20 flex min-h-16 items-center justify-between border-b border-line bg-paper/95 px-4 backdrop-blur-sm md:hidden">
        <Brand />
        <Button
          tone="quiet"
          size="small"
          onClick={() => void logout()}
          className="text-muted hover:bg-white hover:text-ink"
        >
          Sign out
        </Button>
      </header>
      <div className="mx-auto flex min-h-screen max-w-[1440px]">
        <aside className="sticky top-0 hidden h-screen w-60 shrink-0 flex-col border-r border-line bg-white px-4 py-6 md:flex">
          <Brand />
          <nav aria-label="Main navigation" className="mt-12 grid gap-1.5">
            {navigation}
          </nav>
          <div className="mt-auto border-t border-line pt-5">
            <div className="flex min-w-0 items-center gap-2">
              <div className="flex min-w-0 flex-1 items-center gap-3">
                <ProfilePicture className="h-10 w-10 shrink-0 text-sm" name={user?.name} version={user?.profilePictureVersion} />
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-ink">{user?.name || 'Your account'}</p>
                  <p className="mt-1 truncate text-xs text-muted">{user?.email}</p>
                </div>
              </div>
              <Button
                tone="quiet"
                size="icon"
                aria-label="Sign out"
                title="Sign out"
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
          <main className="mx-auto w-full max-w-6xl flex-1 px-4 pb-28 pt-7 sm:px-7 sm:pt-10 md:px-10 md:pb-12">
            {children}
          </main>
        </div>
      </div>
      <nav
        aria-label="Main navigation"
        className="fixed inset-x-0 bottom-0 z-20 grid grid-cols-2 gap-1 border-t border-line bg-white/95 px-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-2 backdrop-blur-sm md:hidden"
      >
        {navigation}
      </nav>
    </div>
  );
};

import type { ReactNode } from 'react';
import { Brand } from './Brand';
import { LanguagePicker } from './LanguagePicker';
import { ThemeToggle } from './ThemeToggle';
import { useLanguage } from '../../app/providers/LanguageProvider';

export const AuthLayout = ({
  children,
  heading,
  introduction,
}: {
  children: ReactNode;
  heading: string;
  introduction: string;
}) => {
  const { language } = useLanguage();

  return (
  <main lang={language} className="min-h-screen bg-paper">
    <header className="flex flex-wrap items-center justify-between gap-3 px-5 py-5 sm:px-9 lg:hidden">
      <Brand />
      <div className="flex items-center gap-2">
        <LanguagePicker />
        <ThemeToggle />
      </div>
    </header>
    <div className="mx-auto grid min-h-screen max-w-360 lg:grid-cols-[minmax(300px,0.8fr)_minmax(500px,1.2fr)]">
      <aside lang="en" className="relative hidden flex-col overflow-hidden border-r border-line bg-surface px-10 py-10 lg:flex xl:px-14">
        <div className="flex items-center justify-between gap-3">
          <Brand />
          <div className="flex items-center gap-2">
            <LanguagePicker />
            <ThemeToggle />
          </div>
        </div>
        <div className="my-auto max-w-md py-16">
          <h1 className="font-display text-5xl leading-[1.1] tracking-tight text-ink xl:text-6xl">
            A note, held for the right moment.
          </h1>
          <p className="mt-6 max-w-sm text-base leading-7 text-muted">
            RelayVault sends unique opening links to people you trust. You choose how many links can reveal your instructions.
          </p>
          <div className="mt-12 border-y border-line py-5">
            <div className="flex items-center gap-3 text-sm text-ink">
              <span className="grid h-8 w-8 place-items-center rounded-md border border-seal/70 bg-seal-pale font-semibold">1</span>
              <span>Write your instructions</span>
              <span aria-hidden="true" className="ml-auto text-muted">—</span>
              <span className="grid h-8 w-8 place-items-center rounded-md border border-line bg-paper font-semibold">2</span>
              <span>Choose who receives them</span>
            </div>
          </div>
        </div>
        <p className="text-xs leading-5 text-muted">Time-limited. Opened once. Shared with care.</p>
      </aside>
      <section lang="en" className="flex min-w-0 items-center px-5 pb-12 sm:px-9 lg:px-12 xl:px-20">
        <div className="mx-auto w-full max-w-md py-8">
          <h2 className="font-display text-3xl tracking-tight text-ink sm:text-4xl">{heading}</h2>
          <p className="mt-3 mb-8 max-w-md text-sm leading-6 text-muted">{introduction}</p>
          {children}
          <footer className="mt-10 border-t border-line pt-4">
            <nav aria-label="Footer navigation" className="flex flex-wrap gap-x-5 gap-y-2 text-xs text-muted">
              <a href="/privacy" className="rounded-sm hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-relay">Privacy policy</a>
              <a href="/terms" className="rounded-sm hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-relay">Terms of service</a>
              <a href="/" className="rounded-sm hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-relay">Home</a>
            </nav>
          </footer>
        </div>
      </section>
    </div>
  </main>
  );
};

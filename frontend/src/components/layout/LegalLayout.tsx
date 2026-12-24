import type { ReactNode } from 'react';
import { Brand } from './Brand';

export type LegalPage = 'privacy' | 'terms';

export type LegalContentsItem = {
  id: string;
  label: string;
};

type LegalLayoutProps = {
  page: LegalPage;
  title: string;
  introduction: string;
  children: ReactNode;
  contents?: readonly LegalContentsItem[];
  effectiveDate?: {
    dateTime: string;
    label: string;
  };
};

export const LegalLayout = ({
  page,
  title,
  introduction,
  children,
  contents = [],
  effectiveDate = { dateTime: '2026-12-22', label: '22 December 2026' },
}: LegalLayoutProps) => {
  const hasContents = contents.length > 0;

  return (
    <div className="min-h-screen bg-paper text-ink">
      <a
        href="#main-content"
        className="sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:not-sr-only focus:rounded-control focus:bg-surface focus:px-4 focus:py-3 focus:text-ink focus:shadow-dialog"
      >
        Skip to main content
      </a>

      <header className="border-b border-line">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-x-8 gap-y-4 px-5 py-5 sm:px-8">
          <Brand href="/" />
          <nav aria-label="Main navigation" className="flex flex-wrap items-center gap-x-5 gap-y-2 text-sm">
            <a
              href="/privacy"
              aria-current={page === 'privacy' ? 'page' : undefined}
              className="rounded-sm text-muted hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-relay aria-[current=page]:font-semibold aria-[current=page]:text-ink"
            >
              Privacy
            </a>
            <a
              href="/terms"
              aria-current={page === 'terms' ? 'page' : undefined}
              className="rounded-sm text-muted hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-relay aria-[current=page]:font-semibold aria-[current=page]:text-ink"
            >
              Terms
            </a>
            <a
              href="/login"
              className="rounded-control border border-line px-3 py-2 text-ink hover:border-relay focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-relay"
            >
              Sign in
            </a>
          </nav>
        </div>
      </header>

      <main id="main-content" tabIndex={-1} className="px-5 pb-16 pt-12 focus:outline-none sm:px-8 sm:pt-16 lg:pb-24">
        <div className="mx-auto max-w-6xl">
          <header className="mx-auto max-w-[70ch]">
            <h1 className="font-display text-4xl leading-tight tracking-tight text-ink sm:text-5xl">{title}</h1>
            <p className="mt-5 border-l-2 border-seal pl-4 text-base leading-7 text-muted">{introduction}</p>
            <p className="mt-5 text-sm leading-6 text-muted">
              Effective date:{' '}
              <time dateTime={effectiveDate.dateTime}>{effectiveDate.label}</time>
            </p>
          </header>

          <div
            className={
              hasContents
                ? 'mx-auto mt-10 max-w-[70ch] lg:grid lg:max-w-6xl lg:grid-cols-[12rem_minmax(0,70ch)] lg:justify-center lg:gap-x-12'
                : 'mx-auto mt-10 max-w-[70ch]'
            }
          >
            {hasContents && (
              <>
                <details className="mb-6 border-y border-line lg:hidden">
                  <summary className="cursor-pointer py-4 text-sm font-semibold text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-relay">
                    On this page
                  </summary>
                  <nav aria-label="On this page" className="pb-4">
                    <ul className="space-y-1">
                      {contents.map(({ id, label }) => (
                        <li key={id}>
                          <a
                            href={`#${id}`}
                            className="block rounded-sm py-2 text-sm leading-5 text-muted hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-relay"
                          >
                            {label}
                          </a>
                        </li>
                      ))}
                    </ul>
                  </nav>
                </details>

                <nav aria-label="On this page" className="hidden lg:sticky lg:top-8 lg:block lg:self-start">
                  <p className="mb-3 text-sm font-semibold text-ink">On this page</p>
                  <ul className="space-y-1 border-l border-line">
                    {contents.map(({ id, label }) => (
                      <li key={id}>
                        <a
                          href={`#${id}`}
                          className="-ml-px block border-l-2 border-transparent py-1.5 pl-3 text-sm leading-5 text-muted hover:border-relay hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-relay"
                        >
                          {label}
                        </a>
                      </li>
                    ))}
                  </ul>
                </nav>
              </>
            )}

            <article className="legal-copy min-w-0 max-w-[70ch] space-y-9 border-t border-line pt-8 text-[0.98rem] leading-7 text-ink sm:pt-10">
              {children}
            </article>
          </div>
        </div>
      </main>

      <footer className="border-t border-line">
        <div className="mx-auto flex max-w-6xl flex-col gap-3 px-5 py-6 text-xs text-muted sm:flex-row sm:items-center sm:justify-between sm:px-8">
          <p>RelayVault · Instructions shared with care.</p>
          <nav aria-label="Footer navigation" className="flex flex-wrap gap-x-5 gap-y-2">
            <a href="/privacy" className="rounded-sm hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-relay">
              Privacy policy
            </a>
            <a href="/terms" className="rounded-sm hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-relay">
              Terms of service
            </a>
            <a href="/" className="rounded-sm hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-relay">
              About RelayVault
            </a>
          </nav>
        </div>
      </footer>
    </div>
  );
};

export const LegalSection = ({
  id,
  title,
  children,
}: {
  id?: string;
  title: string;
  children: ReactNode;
}) => {
  const headingId = id;

  return (
    <section
      aria-labelledby={headingId}
      className="space-y-3"
    >
      <h2
        id={headingId}
        tabIndex={id ? -1 : undefined}
        className="scroll-mt-8 rounded-sm font-display text-2xl leading-tight tracking-tight text-ink focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-relay"
      >
        {title}
      </h2>
      <div className="space-y-3 text-muted [&_a]:text-relay [&_a]:underline [&_a]:decoration-current/40 [&_a]:underline-offset-4 [&_a:hover]:decoration-current [&_li]:ml-5 [&_li]:list-disc [&_ol>li]:list-decimal [&_strong]:font-semibold [&_strong]:text-ink">
        {children}
      </div>
    </section>
  );
};

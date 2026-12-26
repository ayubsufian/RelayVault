import type { ReactNode } from 'react';
import { Brand } from './Brand';
import { LanguagePicker } from './LanguagePicker';
import { ThemeToggle } from './ThemeToggle';
import { useLanguage } from '../../app/providers/LanguageProvider';
import type { LanguageCode } from '../../lib/i18n';

export type LegalPage = 'privacy' | 'terms';

export type LegalContentsItem = {
  id: string;
  label: string;
};

export type LegalLayoutLabels = {
  effectiveDatePrefix: string;
  onThisPage: string;
  footerTagline: string;
  footerNavigation: string;
  privacyPolicy: string;
  termsOfService: string;
  home: string;
};

const defaultLabels: LegalLayoutLabels = {
  effectiveDatePrefix: 'Effective date:',
  onThisPage: 'On this page',
  footerTagline: 'RelayVault · Instructions shared with care.',
  footerNavigation: 'Footer navigation',
  privacyPolicy: 'Privacy policy',
  termsOfService: 'Terms of service',
  home: 'Home',
};

type LegalLayoutProps = {
  page: LegalPage;
  title: string;
  introduction: string;
  children: ReactNode;
  contents?: readonly LegalContentsItem[];
  pageLanguage?: LanguageCode;
  layoutLabels?: LegalLayoutLabels;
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
  pageLanguage = 'en',
  layoutLabels = defaultLabels,
  effectiveDate = { dateTime: '2026-12-22', label: '22 December 2026' },
}: LegalLayoutProps) => {
  const { language, t } = useLanguage();
  const hasContents = contents.length > 0;

  return (
    <div lang={language} className="min-h-screen bg-paper text-ink">
      <a
        href="#main-content"
        className="sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:not-sr-only focus:rounded-control focus:bg-surface focus:px-4 focus:py-3 focus:text-ink focus:shadow-dialog"
      >
        {t('skipToMain')}
      </a>

      <header className="border-b border-line">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-x-8 gap-y-4 px-5 py-5 sm:px-8">
          <Brand href="/" />
          <div className="flex items-center gap-2">
            <LanguagePicker />
            <ThemeToggle />
            <nav aria-label={t('accountNavigation')} className="flex flex-wrap items-center gap-x-5 gap-y-2 text-sm">
              <a
                href="/login"
                className="rounded-control border border-line px-3 py-2 text-ink hover:border-relay focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-relay"
              >
                {t('signIn')}
              </a>
            </nav>
          </div>
        </div>
      </header>

      <main id="main-content" lang={pageLanguage} tabIndex={-1} className="px-5 pb-12 pt-12 focus:outline-none sm:px-8 sm:pb-16 sm:pt-16">
        <div
          className={
            hasContents
              ? 'mx-auto max-w-[100ch] lg:grid lg:max-w-7xl lg:grid-cols-[max-content_minmax(0,1fr)] lg:gap-x-16 lg:px-8'
              : 'mx-auto max-w-[100ch]'
          }
        >
          <div className="min-w-0 lg:col-start-2 lg:row-start-1">
            <header className="max-w-[100ch]">
              <h1 className="font-display text-4xl leading-tight tracking-tight text-ink sm:text-5xl">{title}</h1>
              <p className="mt-4 border-l-2 border-seal pl-4 text-base leading-7 text-muted">{introduction}</p>
              <p className="mt-3 text-sm leading-6 text-muted">
                {layoutLabels.effectiveDatePrefix}{' '}
                <time dateTime={effectiveDate.dateTime}>{effectiveDate.label}</time>
              </p>
            </header>

            {hasContents && (
              <details className="mt-8 border-y border-line lg:hidden">
                <summary className="cursor-pointer py-3 text-sm font-semibold text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-relay">
                  {layoutLabels.onThisPage}
                </summary>
                <nav aria-label={layoutLabels.onThisPage} className="pb-3">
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
            )}

            <article className="legal-copy mt-6 min-w-0 max-w-[100ch] space-y-8 border-t border-line pt-6 text-[0.98rem] leading-7 text-ink lg:mt-8 lg:pt-8">
              {children}
            </article>
          </div>

          {hasContents && (
            <nav
              aria-label={layoutLabels.onThisPage}
              className="hidden lg:sticky lg:top-8 lg:col-start-1 lg:row-start-1 lg:block lg:self-start"
            >
              <p className="mb-3 text-sm font-semibold text-ink">{layoutLabels.onThisPage}</p>
              <ul className="space-y-1 border-l border-line">
                {contents.map(({ id, label }) => (
                  <li key={id}>
                    <a
                      href={`#${id}`}
                      className="-ml-px block border-l-2 border-transparent py-1 pl-3 text-sm leading-5 text-muted hover:border-relay hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-relay"
                    >
                      {label}
                    </a>
                  </li>
                ))}
              </ul>
            </nav>
          )}
        </div>
      </main>

      <footer lang={pageLanguage} className="border-t border-line">
        <div className="mx-auto flex max-w-7xl flex-col gap-3 px-5 py-5 text-xs text-muted sm:flex-row sm:items-center sm:justify-between sm:px-8">
          <p>{layoutLabels.footerTagline}</p>
          <nav aria-label={layoutLabels.footerNavigation} className="flex flex-wrap gap-x-5 gap-y-2">
            <a
              href="/privacy"
              aria-current={page === 'privacy' ? 'page' : undefined}
              className="rounded-sm hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-relay aria-[current=page]:font-semibold aria-[current=page]:text-ink"
            >
              {layoutLabels.privacyPolicy}
            </a>
            <a
              href="/terms"
              aria-current={page === 'terms' ? 'page' : undefined}
              className="rounded-sm hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-relay aria-[current=page]:font-semibold aria-[current=page]:text-ink"
            >
              {layoutLabels.termsOfService}
            </a>
            <a href="/" className="rounded-sm hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-relay">
              {layoutLabels.home}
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
    <section aria-labelledby={headingId} className="space-y-3">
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

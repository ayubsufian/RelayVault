import { Brand } from '../components/layout/Brand';
import { LanguagePicker } from '../components/layout/LanguagePicker';
import { ThemeToggle } from '../components/layout/ThemeToggle';
import { useLanguage } from '../app/providers/LanguageProvider';

export const HomePage = () => {
  const { language, t } = useLanguage();

  return <div className="min-h-screen bg-paper text-ink">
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
            <a href="/login" className="rounded-control border border-line px-3 py-2 text-ink hover:border-relay focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-relay">{t('signIn')}</a>
          </nav>
        </div>
      </div>
    </header>

    <main id="main-content" tabIndex={-1} className="focus:outline-none">
      <section
        aria-labelledby="home-heading"
        className="mx-auto grid max-w-7xl gap-12 px-5 py-14 sm:px-8 sm:py-20 lg:grid-cols-[minmax(0,1.15fr)_minmax(260px,0.85fr)] lg:items-center lg:gap-20 lg:py-28"
      >
        <div>
          <h1 id="home-heading" className="max-w-3xl font-display text-5xl leading-[1.05] tracking-tight text-ink sm:text-6xl lg:text-7xl">
            {t('homeTitle')}
          </h1>
          <p className="mt-6 max-w-2xl text-base leading-7 text-muted sm:text-lg sm:leading-8">
            {t('homeDescription')}
          </p>
          <div className="mt-8">
            <a
              href="/register"
              className="inline-flex min-h-11 items-center rounded-control bg-relay-action px-5 py-3 text-sm font-semibold text-white hover:bg-relay-hover focus-visible:outline-2 focus-visible:outline-offset-3 focus-visible:outline-relay"
            >
              {t('createAccount')}
            </a>
          </div>
        </div>

        <section aria-labelledby="how-it-works-heading" className="border-y border-line py-7 sm:py-9 lg:border-y-0 lg:border-l lg:py-3 lg:pl-9">
          <h2 id="how-it-works-heading" className="font-display text-2xl leading-tight text-ink">
            {t('howItWorks')}
          </h2>
          <ol className="mt-7 space-y-5">
            <li className="flex gap-4">
              <span aria-hidden="true" className="font-display text-lg text-seal">01</span>
              <span className="text-sm leading-6 text-muted"><strong className="font-semibold text-ink">{t('prepareInstructions')}</strong><br />{t('prepareInstructionsDetail')}</span>
            </li>
            <li className="flex gap-4">
              <span aria-hidden="true" className="font-display text-lg text-seal">02</span>
              <span className="text-sm leading-6 text-muted"><strong className="font-semibold text-ink">{t('setAccess')}</strong><br />{t('setAccessDetail')}</span>
            </li>
            <li className="flex gap-4">
              <span aria-hidden="true" className="font-display text-lg text-seal">03</span>
              <span className="text-sm leading-6 text-muted"><strong className="font-semibold text-ink">{t('shareByEmail')}</strong><br />{t('shareByEmailDetail')}</span>
            </li>
          </ol>
        </section>
      </section>

      <section aria-labelledby="scheduled-check-ins-heading" className="border-y border-line bg-surface">
        <div className="mx-auto grid max-w-7xl gap-3 px-5 py-8 sm:px-8 sm:py-10 md:grid-cols-[180px_minmax(0,1fr)] md:items-start md:gap-10">
          <h2 id="scheduled-check-ins-heading" className="font-display text-xl leading-7 text-ink">
            {t('scheduledCheckIns')}
          </h2>
          <div>
            <p className="max-w-3xl text-sm leading-7 text-muted">
              {t('scheduledCheckInsDetail')}
            </p>
            <p className="mt-3 max-w-3xl text-sm leading-6 text-muted">
              {t('missedCheckInDisclaimer')}
            </p>
          </div>
        </div>
      </section>

      <section aria-labelledby="content-protection-heading" className="mx-auto max-w-7xl px-5 py-12 sm:px-8 sm:py-16">
        <div className="max-w-3xl">
          <h2 id="content-protection-heading" className="font-display text-2xl leading-tight text-ink">
            {t('encryptionAndPrivacy')}
          </h2>
          <p className="mt-3 text-sm leading-7 text-muted">
            {t('encryptionAndPrivacyDetail')}
          </p>
          <a href="/privacy" className="mt-3 inline-block rounded-sm text-sm text-relay underline underline-offset-4 hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-relay">
            {t('privacyPolicy')}
          </a>
        </div>
      </section>
    </main>

    <footer lang="en" className="border-t border-line">
      <div className="mx-auto flex max-w-7xl flex-col gap-3 px-5 py-6 text-xs text-muted sm:flex-row sm:items-center sm:justify-between sm:px-8">
        <p lang={language}>RelayVault · {t('sharedWithCare')}</p>
        <nav lang={language} aria-label={t('footerNavigation')} className="flex flex-wrap gap-x-5 gap-y-2">
          <a href="/privacy" className="rounded-sm hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-relay">{t('privacyPolicy')}</a>
          <a href="/terms" className="rounded-sm hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-relay">{t('termsOfService')}</a>
        </nav>
      </div>
    </footer>
  </div>;
};

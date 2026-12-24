import { Brand } from '../components/layout/Brand';

export const HomePage = () => (
  <div className="min-h-screen bg-paper text-ink">
    <a
      href="#main-content"
      className="sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:not-sr-only focus:rounded-control focus:bg-surface focus:px-4 focus:py-3 focus:text-ink focus:shadow-dialog"
    >
      Skip to main content
    </a>

    <header className="border-b border-line">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-x-8 gap-y-4 px-5 py-5 sm:px-8">
        <Brand href="/" />
        <nav aria-label="Main navigation" className="flex flex-wrap items-center gap-x-5 gap-y-2 text-sm">
          <a href="/privacy" className="rounded-sm text-muted hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-relay">Privacy</a>
          <a href="/terms" className="rounded-sm text-muted hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-relay">Terms</a>
          <a href="/login" className="rounded-control border border-line px-3 py-2 text-ink hover:border-relay focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-relay">Sign in</a>
        </nav>
      </div>
    </header>

    <main id="main-content" tabIndex={-1} className="focus:outline-none">
      <section
        aria-labelledby="home-heading"
        className="mx-auto grid max-w-7xl gap-12 px-5 py-14 sm:px-8 sm:py-20 lg:grid-cols-[minmax(0,1.15fr)_minmax(260px,0.85fr)] lg:items-center lg:gap-20 lg:py-28"
      >
        <div>
          <h1 id="home-heading" className="max-w-3xl font-display text-5xl leading-[1.05] tracking-tight text-ink sm:text-6xl lg:text-7xl">
            A note, held for the right moment.
          </h1>
          <p className="mt-6 max-w-2xl text-base leading-7 text-muted sm:text-lg sm:leading-8">
            Prepare instructions for people you trust. Choose who can open them and how long each link stays available.
          </p>
          <div className="mt-8">
            <a
              href="/register"
              className="inline-flex min-h-11 items-center rounded-control bg-relay-action px-5 py-3 text-sm font-semibold text-white hover:bg-relay-hover focus-visible:outline-2 focus-visible:outline-offset-3 focus-visible:outline-relay"
            >
              Create an account
            </a>
          </div>
        </div>

        <section aria-labelledby="how-it-works-heading" className="border-y border-line py-7 sm:py-9 lg:border-y-0 lg:border-l lg:py-3 lg:pl-9">
          <h2 id="how-it-works-heading" className="font-display text-2xl leading-tight text-ink">
            How it works
          </h2>
          <ol className="mt-7 space-y-5">
            <li className="flex gap-4">
              <span aria-hidden="true" className="font-display text-lg text-seal">01</span>
              <span className="text-sm leading-6 text-muted"><strong className="font-semibold text-ink">Prepare instructions</strong><br />Write a note and add any attachments.</span>
            </li>
            <li className="flex gap-4">
              <span aria-hidden="true" className="font-display text-lg text-seal">02</span>
              <span className="text-sm leading-6 text-muted"><strong className="font-semibold text-ink">Set access</strong><br />Choose recipients, an opening limit, and an expiry.</span>
            </li>
            <li className="flex gap-4">
              <span aria-hidden="true" className="font-display text-lg text-seal">03</span>
              <span className="text-sm leading-6 text-muted"><strong className="font-semibold text-ink">Share by email</strong><br />Each recipient gets a time-limited link.</span>
            </li>
          </ol>
        </section>
      </section>

      <section aria-labelledby="scheduled-check-ins-heading" className="border-y border-line bg-surface">
        <div className="mx-auto grid max-w-7xl gap-3 px-5 py-8 sm:px-8 sm:py-10 md:grid-cols-[180px_minmax(0,1fr)] md:items-start md:gap-10">
          <h2 id="scheduled-check-ins-heading" className="font-display text-xl leading-7 text-ink">
            Scheduled check-ins
          </h2>
          <div>
            <p className="max-w-3xl text-sm leading-7 text-muted">
              A schedule becomes active after at least one trusted contact confirms their email. If you miss a check-in,
              RelayVault can send reminders during the grace period. If it ends before you check in, RelayVault can alert
              confirmed contacts with time-limited links to your instructions.
            </p>
            <p className="mt-3 max-w-3xl text-sm leading-6 text-muted">
              A missed check-in is not proof of an emergency. RelayVault is not an emergency-response service.
            </p>
          </div>
        </div>
      </section>

      <section aria-labelledby="content-protection-heading" className="mx-auto max-w-7xl px-5 py-12 sm:px-8 sm:py-16">
        <div className="max-w-3xl">
          <h2 id="content-protection-heading" className="font-display text-2xl leading-tight text-ink">
            How your instructions are protected
          </h2>
          <p className="mt-3 text-sm leading-7 text-muted">
            Instructions and attachments are encrypted before storage. RelayVault can decrypt them to provide the
            service, so this is not end-to-end encryption. Our{' '}
            <a href="/privacy" className="rounded-sm text-relay underline underline-offset-4 hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-relay">
              Privacy policy
            </a>{' '}
            explains how we handle information.
          </p>
        </div>
      </section>
    </main>

    <footer className="border-t border-line">
      <div className="mx-auto flex max-w-7xl flex-col gap-3 px-5 py-6 text-xs text-muted sm:flex-row sm:items-center sm:justify-between sm:px-8">
        <p>RelayVault · Shared with care.</p>
        <nav aria-label="Footer navigation" className="flex flex-wrap gap-x-5 gap-y-2">
          <a href="/privacy" className="rounded-sm hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-relay">Privacy policy</a>
          <a href="/terms" className="rounded-sm hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-relay">Terms of service</a>
        </nav>
      </div>
    </footer>
  </div>
);

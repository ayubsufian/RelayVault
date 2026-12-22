import { Brand } from '../components/layout/Brand';

export const HomePage = () => (
  <div className="min-h-screen bg-paper text-ink">
    <header className="border-b border-line">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-x-8 gap-y-4 px-5 py-5 sm:px-8">
        <Brand href="/" />
        <nav aria-label="Main navigation" className="flex flex-wrap items-center gap-x-5 gap-y-2 text-sm">
          <a href="/privacy" className="rounded-sm text-muted hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-relay">Privacy</a>
          <a href="/terms" className="rounded-sm text-muted hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-relay">Terms</a>
          <a href="/login" className="rounded-control border border-line px-3 py-2 text-ink hover:border-relay focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-relay">Sign in</a>
        </nav>
      </div>
    </header>

    <main id="main-content">
      <section className="mx-auto grid max-w-6xl gap-12 px-5 py-14 sm:px-8 sm:py-20 lg:grid-cols-[minmax(0,1.15fr)_minmax(260px,0.85fr)] lg:items-center lg:gap-20 lg:py-28">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.17em] text-relay">Private instructions · thoughtful timing</p>
          <h1 className="mt-5 max-w-3xl font-display text-5xl leading-[1.05] tracking-tight text-ink sm:text-6xl lg:text-7xl">A note, held for the right moment.</h1>
          <p className="mt-6 max-w-2xl text-base leading-7 text-muted sm:text-lg sm:leading-8">
            RelayVault lets you prepare instructions for people you trust, then choose who receives them and how long their private link can be opened.
          </p>
          <div className="mt-8 flex flex-wrap items-center gap-4">
            <a href="/register" className="rounded-control bg-relay-action px-5 py-3 text-sm font-semibold text-white hover:bg-relay-hover focus-visible:outline-2 focus-visible:outline-offset-3 focus-visible:outline-relay">Create an account</a>
            <a href="/login" className="rounded-sm px-2 py-3 text-sm font-semibold text-relay underline decoration-line underline-offset-4 hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-relay">Sign in</a>
          </div>
        </div>

        <aside aria-label="How RelayVault works" className="border-y border-line py-7 sm:py-9 lg:border-y-0 lg:border-l lg:py-3 lg:pl-9">
          <p className="font-display text-2xl leading-tight text-ink">Write it down. Set the boundary. Share the link.</p>
          <ol className="mt-7 space-y-5">
            <li className="flex gap-4">
              <span aria-hidden="true" className="font-display text-lg text-seal">01</span>
              <span className="text-sm leading-6 text-muted"><strong className="font-semibold text-ink">Prepare instructions</strong><br />Add a title, private content, and any attachments.</span>
            </li>
            <li className="flex gap-4">
              <span aria-hidden="true" className="font-display text-lg text-seal">02</span>
              <span className="text-sm leading-6 text-muted"><strong className="font-semibold text-ink">Choose access</strong><br />Select recipients, an opening limit, and an expiry.</span>
            </li>
            <li className="flex gap-4">
              <span aria-hidden="true" className="font-display text-lg text-seal">03</span>
              <span className="text-sm leading-6 text-muted"><strong className="font-semibold text-ink">Send with care</strong><br />RelayVault emails each recipient a time-limited link.</span>
            </li>
          </ol>
        </aside>
      </section>

      <section className="border-y border-line bg-surface">
        <div className="mx-auto grid max-w-6xl gap-4 px-5 py-8 sm:px-8 sm:py-10 md:grid-cols-[180px_1fr] md:items-start md:gap-10">
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-relay">Scheduled check-ins</p>
          <p className="max-w-3xl text-sm leading-7 text-muted">
            You can also schedule a check-in with trusted contacts. If you miss one and its grace period ends, RelayVault can send an alert and release the instructions you prepared. A missed check-in is not proof of an emergency; RelayVault is not an emergency-response service.
          </p>
        </div>
      </section>

      <section className="mx-auto flex max-w-6xl flex-col gap-4 px-5 py-12 text-sm leading-7 text-muted sm:px-8 sm:py-16 md:flex-row md:items-center md:justify-between">
        <p className="max-w-2xl">Your instructions are encrypted before they are stored, and RelayVault can decrypt them to provide the service. This is not end-to-end encryption. Read how information is handled in our <a href="/privacy" className="text-relay underline underline-offset-4 hover:text-ink">Privacy Policy</a>.</p>
        <a href="/terms" className="shrink-0 rounded-sm text-relay underline underline-offset-4 hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-relay">Read the Terms of Service</a>
      </section>
    </main>

    <footer className="border-t border-line">
      <div className="mx-auto flex max-w-6xl flex-col gap-3 px-5 py-6 text-xs text-muted sm:flex-row sm:items-center sm:justify-between sm:px-8">
        <p>RelayVault · Shared with care.</p>
        <nav aria-label="Footer navigation" className="flex flex-wrap gap-x-5 gap-y-2">
          <a href="/privacy" className="rounded-sm hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-relay">Privacy policy</a>
          <a href="/terms" className="rounded-sm hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-relay">Terms of service</a>
          <a href="/login" className="rounded-sm hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-relay">Sign in</a>
        </nav>
      </div>
    </footer>
  </div>
);

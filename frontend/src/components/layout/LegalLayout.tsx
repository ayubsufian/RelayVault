import type { ReactNode } from 'react';
import { Brand } from './Brand';

export type LegalPage = 'privacy' | 'terms';

export const LegalLayout = ({
  page,
  title,
  introduction,
  children,
}: {
  page: LegalPage;
  title: string;
  introduction: string;
  children: ReactNode;
}) => (
  <div className="min-h-screen bg-paper text-ink">
    <header className="border-b border-line">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-x-8 gap-y-4 px-5 py-5 sm:px-8">
        <Brand href="/" />
        <nav aria-label="Main navigation" className="flex flex-wrap items-center gap-x-5 gap-y-2 text-sm">
          <a href="/privacy" aria-current={page === 'privacy' ? 'page' : undefined} className="rounded-sm text-muted hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-relay aria-[current=page]:font-semibold aria-[current=page]:text-ink">Privacy</a>
          <a href="/terms" aria-current={page === 'terms' ? 'page' : undefined} className="rounded-sm text-muted hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-relay aria-[current=page]:font-semibold aria-[current=page]:text-ink">Terms</a>
          <a href="/login" className="rounded-control border border-line px-3 py-2 text-ink hover:border-relay focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-relay">Sign in</a>
        </nav>
      </div>
    </header>

    <main id="main-content" className="mx-auto max-w-6xl px-5 pb-16 pt-12 sm:px-8 sm:pt-16 lg:pb-24">
      <article className="mx-auto max-w-[70ch]">
        <p className="text-xs font-semibold uppercase tracking-[0.16em] text-relay">RelayVault · {page === 'privacy' ? 'Your information' : 'Using the service'}</p>
        <h1 className="mt-4 font-display text-4xl leading-tight tracking-tight text-ink sm:text-5xl">{title}</h1>
        <p className="mt-5 border-l-2 border-seal pl-4 text-base leading-7 text-muted">{introduction}</p>
        <p className="mt-5 text-xs text-muted">Effective date: <time dateTime="2026-12-22">22 December 2026</time></p>
        <div className="legal-copy mt-10 space-y-9 border-t border-line pt-8 text-[0.98rem] leading-7 text-ink sm:mt-12 sm:pt-10">
          {children}
        </div>
      </article>
    </main>

    <footer className="border-t border-line">
      <div className="mx-auto flex max-w-6xl flex-col gap-3 px-5 py-6 text-xs text-muted sm:flex-row sm:items-center sm:justify-between sm:px-8">
        <p>RelayVault · Instructions shared with care.</p>
        <nav aria-label="Footer navigation" className="flex flex-wrap gap-x-5 gap-y-2">
          <a href="/privacy" className="rounded-sm hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-relay">Privacy policy</a>
          <a href="/terms" className="rounded-sm hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-relay">Terms of service</a>
          <a href="/" className="rounded-sm hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-relay">About RelayVault</a>
        </nav>
      </div>
    </footer>
  </div>
);

export const LegalSection = ({ title, children }: { title: string; children: ReactNode }) => (
  <section className="space-y-3">
    <h2 className="font-display text-2xl leading-tight tracking-tight text-ink">{title}</h2>
    <div className="space-y-3 text-muted [&_a]:text-relay [&_a]:underline [&_a]:underline-offset-4 [&_li]:ml-5 [&_li]:list-disc [&_ol>li]:list-decimal [&_strong]:font-semibold [&_strong]:text-ink">
      {children}
    </div>
  </section>
);

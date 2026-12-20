import { Component, type ErrorInfo, type ReactNode } from 'react';
import { Button } from '../../components/form/Button';

export class ErrorBoundary extends Component<
  { children: ReactNode },
  { failed: boolean }
> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  componentDidCatch(_error: Error, _info: ErrorInfo) {
    // Keep sensitive form state out of console logs.
  }

  render() {
    if (this.state.failed) {
      return (
        <main className="grid min-h-screen place-items-center bg-paper px-5 py-12">
          <section className="w-full max-w-lg border border-line bg-surface p-8 sm:p-10">
            <p className="mb-3 text-sm font-semibold text-relay">RelayVault</p>
            <h1 className="font-display text-3xl text-ink">This page could not load</h1>
            <p className="mt-3 text-sm leading-6 text-muted">
              Refresh the page to continue. Your sealed instructions are not shown here.
            </p>
            <Button className="mt-7" onClick={() => window.location.reload()}>
              Refresh page
            </Button>
          </section>
        </main>
      );
    }
    return this.props.children;
  }
}

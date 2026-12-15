import { useEffect, useRef, useState } from 'react';
import { AuthLayout } from '../components/layout/AuthLayout';
import { Button } from '../components/form/Button';
import { Notice } from '../components/feedback/Notice';
import { LoadingState } from '../components/feedback/LoadingState';
import { apiRequest } from '../lib/api/client';
import { ApiError, messageForError } from '../lib/errors/api-error';
import { navigate } from '../lib/navigation';
import { packetCategories } from '../features/handoffs/PacketSectionBuilder';
import type { RedeemedHandoff } from '../types';

type RedemptionState = 'ready' | 'loading' | 'success' | 'invalid' | 'unavailable' | 'open-error' | 'network-error';

const friendlyDate = (value: string) => {
  const date = new Date(value);
  return Number.isFinite(date.getTime())
    ? new Intl.DateTimeFormat(undefined, { dateStyle: 'long', timeStyle: 'short' }).format(date)
    : 'Date unavailable';
};

const redactHandoff = (value: RedeemedHandoff) => {
  value.instructions = '';
  value.sections?.forEach((section) => {
    section.title = '';
    section.content = '';
    section.category = '';
  });
  value.attachments?.forEach((attachment) => {
    attachment.name = '';
    attachment.downloadToken = '';
  });
};

export const RedemptionPage = ({ token }: { token: string }) => {
  const [state, setState] = useState<RedemptionState>('ready');
  const [handoff, setHandoff] = useState<RedeemedHandoff | null>(null);
  const [error, setError] = useState<ApiError | null>(null);
  const [downloadErrors, setDownloadErrors] = useState<Record<string, unknown>>({});
  const [downloading, setDownloading] = useState<string[]>([]);
  const sensitiveRef = useRef<RedeemedHandoff | null>(null);
  const requestGeneration = useRef(0);

  useEffect(() => {
    requestGeneration.current += 1;
    setState('ready');
    setHandoff(null);
    setError(null);
    setDownloadErrors({});
    setDownloading([]);
    sensitiveRef.current = null;
    const redactPage = () => {
      requestGeneration.current += 1;
      if (sensitiveRef.current) redactHandoff(sensitiveRef.current);
      sensitiveRef.current = null;
      setHandoff(null);
      setState('unavailable');
    };
    window.addEventListener('pagehide', redactPage);
    return () => {
      window.removeEventListener('pagehide', redactPage);
      requestGeneration.current += 1;
      if (sensitiveRef.current) redactHandoff(sensitiveRef.current);
      sensitiveRef.current = null;
    };
  }, [token]);

  const downloadAttachment = async (attachment: NonNullable<RedeemedHandoff['attachments']>[number]) => {
    setDownloadErrors((current) => {
      const next = { ...current };
      delete next[attachment.id];
      return next;
    });
    setDownloading((current) => [...current, attachment.id]);
    try {
      const file = await apiRequest<Blob>(
        '/handoffs/attachments/' + encodeURIComponent(attachment.downloadToken),
        { method: 'GET', auth: false, noStore: true, responseType: 'blob' },
      );
      const href = URL.createObjectURL(file);
      const link = document.createElement('a');
      link.href = href;
      link.download = attachment.name;
      link.click();
      window.setTimeout(() => URL.revokeObjectURL(href), 1_000);
    } catch (requestError) {
      setDownloadErrors((current) => ({ ...current, [attachment.id]: requestError }));
    } finally {
      setDownloading((current) => current.filter((id) => id !== attachment.id));
    }
  };

  const openHandoff = async () => {
    const operation = ++requestGeneration.current;
    setState('loading');
    setError(null);
    if (token.length < 40) {
      setState('invalid');
      return;
    }
    try {
      const response = await apiRequest<{ handoff: RedeemedHandoff }>(
        '/handoffs/redeem/' + encodeURIComponent(token),
        {
          method: 'POST',
          auth: false,
          refreshOnUnauthorized: false,
          noStore: true,
        },
      );
      if (operation !== requestGeneration.current) {
        redactHandoff(response.handoff);
        return;
      }
      sensitiveRef.current = response.handoff;
      setHandoff(response.handoff);
      setState('success');
    } catch (requestError) {
      if (operation !== requestGeneration.current) return;
      const normalized = requestError instanceof ApiError ? requestError : null;
      setError(normalized);
      if (normalized?.code === 'HANDOFF_DECRYPTION_FAILED') setState('open-error');
      else if (normalized?.code === 'HANDOFF_UNAVAILABLE' || normalized?.status === 410) setState('unavailable');
      else setState('network-error');
    }
  };

  if (state === 'loading') {
    return (
      <AuthLayout heading="Opening instructions" introduction="RelayVault is checking the link and preparing the instructions.">
        <LoadingState label="Opening once" />
      </AuthLayout>
    );
  }

  if (state === 'success' && handoff) {
    return (
      <main className="min-h-screen bg-paper px-4 py-8 sm:px-8 sm:py-12">
        <article className="mx-auto max-w-3xl border border-line bg-white p-5 sm:p-9">
          <div className="flex items-center gap-3 border-b border-line pb-5">
            <p className="text-sm font-semibold text-relay">RelayVault</p>
            <span className="h-4 w-px bg-line" aria-hidden="true" />
            <p className="text-sm text-muted">Link opened</p>
          </div>
          <h1 className="mt-7 break-words font-display text-3xl leading-tight tracking-tight text-ink sm:text-4xl">{handoff.title}</h1>
          {handoff.sections?.length ? (
            <section aria-labelledby="packet-heading" className="mt-7">
              <h2 id="packet-heading" className="mb-2 font-display text-2xl text-ink">Information for you</h2>
              <div className="max-h-[64vh] overflow-auto pr-1">
                {handoff.sections.map((section, index) => {
                  const files = handoff.attachments?.filter((item) => item.sectionId === section.sectionId) || [];
                  const categoryLabel = packetCategories.find((item) => item.value === section.category)?.label || 'Information';
                  return (
                    <section key={section.title + index} aria-labelledby={'packet-section-' + index} className="border-t border-line py-5 first:border-t-0">
                      <p className="text-sm font-semibold text-relay">{categoryLabel}</p>
                      <h3 id={'packet-section-' + index} className="mt-1 font-display text-xl leading-snug text-ink">{section.title}</h3>
                      <div className="mt-3 whitespace-pre-wrap break-words text-base leading-7 text-ink">{section.content}</div>
                      {files.length > 0 && (
                        <ul className="mt-4 grid gap-2" aria-label={'Files for ' + section.title}>
                          {files.map((attachment) => (
                            <li key={attachment.id} className="flex flex-wrap items-center justify-between gap-3 border-l-2 border-seal pl-3">
                              <span className="min-w-0 break-all text-sm text-ink">
                                {attachment.name} <span className="text-muted">({(attachment.size / 1024 / 1024).toFixed(2)} MB)</span>
                              </span>
                              <Button
                                size="small"
                                tone="secondary"
                                disabled={downloading.includes(attachment.id)}
                                onClick={() => void downloadAttachment(attachment)}
                              >
                                {downloading.includes(attachment.id) ? 'Preparing file…' : 'Download'}
                              </Button>
                              {Boolean(downloadErrors[attachment.id]) && (
                                <p role="alert" className="w-full text-sm text-berry">
                                  {messageForError(downloadErrors[attachment.id], 'This file could not be downloaded. Ask the sender for a new link.')}
                                </p>
                              )}
                            </li>
                          ))}
                        </ul>
                      )}
                    </section>
                  );
                })}
              </div>
            </section>
          ) : (
            <section aria-labelledby="instructions-heading" className="mt-7 border-l-4 border-seal bg-seal-pale px-4 py-5 sm:px-6">
              <h2 id="instructions-heading" className="mb-3 text-sm font-semibold text-ink">Instructions</h2>
              <div className="max-h-[60vh] overflow-auto whitespace-pre-wrap break-words text-base leading-7 text-ink">
                {handoff.instructions}
              </div>
            </section>
          )}
          <dl className="mt-6 grid gap-2 border-t border-line pt-4 text-sm sm:grid-cols-2">
            <div>
              <dt className="text-muted">Expires</dt>
              <dd className="mt-1 text-ink">{friendlyDate(handoff.expiresAt)}</dd>
            </div>
            <div>
              <dt className="text-muted">Opened</dt>
              <dd className="mt-1 text-ink">{friendlyDate(handoff.viewedAt)}</dd>
            </div>
          </dl>
          <div className="mt-6 flex flex-wrap gap-3">
            <Button tone="secondary" onClick={() => navigate('/login')}>Go to sign-in</Button>
          </div>
        </article>
      </main>
    );
  }

  const title =
    state === 'invalid'
      ? 'This link is invalid'
      : state === 'unavailable'
        ? 'These instructions are unavailable'
        : state === 'open-error'
          ? 'The instructions could not be opened'
          : 'Open instructions';

  return (
    <AuthLayout
      heading={title}
      introduction={
        state === 'ready'
          ? 'Someone shared these instructions with you.'
          : state === 'invalid'
            ? 'Check that you have the complete opening link. Ask the sender to share a new one if this link is incomplete.'
            : state === 'unavailable'
              ? 'The link may have expired, been revoked, or already been opened. Contact the sender if you still need the instructions.'
              : state === 'open-error'
                ? 'RelayVault could not decrypt the instructions. Contact the sender for help; the link may still be available.'
                : 'If the instructions still won’t open after you try again, contact the sender.'
      }
    >
      {state === 'ready' && (
        <>
          <Notice tone="warning" title="Before you open it">
            Opening this link reveals the instructions. Each recipient link can be used once, and the sender has set a limit on how many links can be opened. This link expires at the time set by the sender.
          </Notice>
          <Button className="mt-6 w-full" onClick={() => void openHandoff()}>Open instructions</Button>
        </>
      )}
      {state !== 'ready' && (
        <>
          <Notice
            tone={state === 'open-error' || state === 'network-error' ? 'error' : 'warning'}
            requestId={error?.requestId}
          >
            {state === 'unavailable'
              ? 'This link can no longer be used.'
              : state === 'open-error'
                ? 'The instructions could not be decrypted. The opening did not complete, so the link may still be available.'
                : state === 'invalid'
                  ? 'No instructions were shown. Ask the sender to check the link.'
                  : messageForError(error, 'RelayVault could not reach the service. Check your connection and try again.')}
          </Notice>
          {state === 'network-error' && (
            <Button className="mt-5 w-full" onClick={() => void openHandoff()}>Try again</Button>
          )}
        </>
      )}
    </AuthLayout>
  );
};

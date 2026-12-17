import { useEffect, useRef, useState } from 'react';
import { AuthLayout } from '../components/layout/AuthLayout';
import { Button } from '../components/form/Button';
import { Notice } from '../components/feedback/Notice';
import { LoadingState } from '../components/feedback/LoadingState';
import { apiRequest } from '../lib/api/client';
import { ApiError, messageForError } from '../lib/errors/api-error';
import { packetCategories } from '../features/handoffs/PacketSectionBuilder';
import type { RedeemedHandoff } from '../types';

type RedemptionState = 'ready' | 'loading' | 'success' | 'invalid' | 'unavailable' | 'open-error' | 'network-error';
type RedeemedAttachment = NonNullable<RedeemedHandoff['attachments']>[number];
type AttachmentPreview = Pick<RedeemedAttachment, 'id' | 'name' | 'contentType'> & { url: string };
type AttachmentActionIconName = 'preview' | 'hide-preview' | 'download' | 'loading';

const AttachmentActionIcon = ({ name }: { name: AttachmentActionIconName }) => (
  <svg
    aria-hidden="true"
    viewBox="0 0 24 24"
    className={'h-5 w-5 ' + (name === 'loading' ? 'animate-spin motion-reduce:animate-none' : '')}
    fill="none"
    stroke="currentColor"
    strokeLinecap="round"
    strokeLinejoin="round"
    strokeWidth="1.8"
  >
    {name === 'loading' ? (
      <>
        <circle cx="12" cy="12" r="9" strokeOpacity="0.25" strokeWidth="2" />
        <path d="M21 12a9 9 0 0 0-9-9" strokeWidth="2" />
      </>
    ) : name === 'download' ? (
      <>
        <path d="M12 3v12m0 0 4-4m-4 4-4-4" />
        <path d="M5 16v4h14v-4" />
      </>
    ) : (
      <>
        <path d="M2.5 12s3.4-6.5 9.5-6.5 9.5 6.5 9.5 6.5-3.4 6.5-9.5 6.5S2.5 12 2.5 12Z" />
        <circle cx="12" cy="12" r="2.7" />
        {name === 'hide-preview' && <path d="m4 4 16 16" />}
      </>
    )}
  </svg>
);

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
  const [preview, setPreview] = useState<AttachmentPreview | null>(null);
  const [previewLoading, setPreviewLoading] = useState<string | null>(null);
  const [previewError, setPreviewError] = useState<{ attachmentId: string; error: unknown } | null>(null);
  const sensitiveRef = useRef<RedeemedHandoff | null>(null);
  const previewUrlRef = useRef<string | null>(null);
  const previewGeneration = useRef(0);
  const requestGeneration = useRef(0);

  const revokePreviewUrl = () => {
    if (previewUrlRef.current) URL.revokeObjectURL(previewUrlRef.current);
    previewUrlRef.current = null;
  };

  const clearPreview = () => {
    previewGeneration.current += 1;
    revokePreviewUrl();
    setPreview(null);
    setPreviewLoading(null);
    setPreviewError(null);
  };

  useEffect(() => {
    requestGeneration.current += 1;
    clearPreview();
    setState('ready');
    setHandoff(null);
    setError(null);
    setDownloadErrors({});
    setDownloading([]);
    sensitiveRef.current = null;
    const redactPage = () => {
      requestGeneration.current += 1;
      clearPreview();
      if (sensitiveRef.current) redactHandoff(sensitiveRef.current);
      sensitiveRef.current = null;
      setHandoff(null);
      setState('unavailable');
    };
    window.addEventListener('pagehide', redactPage);
    return () => {
      window.removeEventListener('pagehide', redactPage);
      requestGeneration.current += 1;
      previewGeneration.current += 1;
      revokePreviewUrl();
      if (sensitiveRef.current) redactHandoff(sensitiveRef.current);
      sensitiveRef.current = null;
    };
  }, [token]);

  const getAttachmentFile = (attachment: RedeemedAttachment) => apiRequest<Blob>(
    '/handoffs/attachments/' + encodeURIComponent(attachment.downloadToken),
    { method: 'GET', auth: false, noStore: true, responseType: 'blob' },
  );

  const downloadAttachment = async (attachment: RedeemedAttachment) => {
    setDownloadErrors((current) => {
      const next = { ...current };
      delete next[attachment.id];
      return next;
    });
    setDownloading((current) => [...current, attachment.id]);
    try {
      const file = await getAttachmentFile(attachment);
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

  const toggleAttachmentPreview = async (attachment: RedeemedAttachment) => {
    if (preview?.id === attachment.id) {
      clearPreview();
      return;
    }

    const operation = ++previewGeneration.current;
    revokePreviewUrl();
    setPreview(null);
    setPreviewError(null);
    setPreviewLoading(attachment.id);
    try {
      const file = await getAttachmentFile(attachment);
      if (operation !== previewGeneration.current) return;
      const url = URL.createObjectURL(file);
      previewUrlRef.current = url;
      setPreview({
        id: attachment.id,
        name: attachment.name,
        contentType: attachment.contentType,
        url,
      });
    } catch (requestError) {
      if (operation === previewGeneration.current) {
        setPreviewError({ attachmentId: attachment.id, error: requestError });
      }
    } finally {
      if (operation === previewGeneration.current) setPreviewLoading(null);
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
            <p className="text-sm text-muted">One-time link used</p>
          </div>
          <h1 className="mt-7 break-words font-display text-3xl leading-tight tracking-tight text-ink sm:text-4xl">{handoff.title}</h1>
          {handoff.sections?.length ? (
            <section aria-labelledby="packet-heading" className="mt-7">
              <div className="mb-2 flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
                <h2 id="packet-heading" className="font-display text-2xl text-ink">Information for you</h2>
                {handoff.attachments?.length ? (
                  <p className="text-sm text-muted">Attachments available until {friendlyDate(handoff.expiresAt)}</p>
                ) : null}
              </div>
              {handoff.sections.map((section, index) => {
                const files = handoff.attachments?.filter((item) => item.sectionId === section.sectionId) || [];
                const categoryLabel = packetCategories.find((item) => item.value === section.category)?.label || 'Information';
                return (
                  <section key={section.sectionId} aria-labelledby={'packet-section-' + index} className="border-t border-line py-5 first:border-t-0">
                    <p className="text-sm font-semibold text-relay">{categoryLabel}</p>
                    <h3 id={'packet-section-' + index} className="mt-1 font-display text-xl leading-snug text-ink">{section.title}</h3>
                    <div className="mt-3 whitespace-pre-wrap break-words text-base leading-7 text-ink">{section.content}</div>
                    {files.length > 0 && (
                      <ul className="mt-4 grid gap-2" aria-label={'Attachments for ' + section.title}>
                        {files.map((attachment) => (
                          <li key={attachment.id} className="flex flex-wrap items-center justify-between gap-3 border-l-2 border-seal pl-3">
                            <span className="min-w-0 break-all text-sm text-ink">
                              {attachment.name} <span className="text-muted">({(attachment.size / 1024 / 1024).toFixed(2)} MB)</span>
                            </span>
                            <div role="group" aria-label={'Actions for ' + attachment.name} className="flex shrink-0 items-center gap-2">
                              <Button
                                size="icon"
                                tone="secondary"
                                disabled={previewLoading === attachment.id}
                                aria-expanded={preview?.id === attachment.id}
                                aria-label={previewLoading === attachment.id
                                  ? 'Loading preview of ' + attachment.name
                                  : preview?.id === attachment.id
                                    ? 'Hide preview of ' + attachment.name
                                    : 'Preview ' + attachment.name}
                                title={previewLoading === attachment.id
                                  ? 'Loading preview'
                                  : preview?.id === attachment.id
                                    ? 'Hide preview'
                                    : 'Preview'}
                                onClick={() => void toggleAttachmentPreview(attachment)}
                              >
                                <AttachmentActionIcon
                                  name={previewLoading === attachment.id
                                    ? 'loading'
                                    : preview?.id === attachment.id
                                      ? 'hide-preview'
                                      : 'preview'}
                                />
                              </Button>
                              <Button
                                size="icon"
                                tone="secondary"
                                disabled={downloading.includes(attachment.id)}
                                aria-label={downloading.includes(attachment.id)
                                  ? 'Preparing download of ' + attachment.name
                                  : 'Download ' + attachment.name}
                                title={downloading.includes(attachment.id) ? 'Preparing download' : 'Download'}
                                onClick={() => void downloadAttachment(attachment)}
                              >
                                <AttachmentActionIcon name={downloading.includes(attachment.id) ? 'loading' : 'download'} />
                              </Button>
                            </div>
                            {previewError?.attachmentId === attachment.id && (
                              <p role="alert" className="w-full text-sm text-berry">
                                {messageForError(previewError.error, 'This file could not be previewed. Try downloading it instead.')}
                              </p>
                            )}
                            {Boolean(downloadErrors[attachment.id]) && (
                              <p role="alert" className="w-full text-sm text-berry">
                                {messageForError(downloadErrors[attachment.id], 'This file could not be downloaded. Ask the sender for a new link.')}
                              </p>
                            )}
                            {preview?.id === attachment.id && (
                              <div className="w-full overflow-hidden rounded-panel border border-line bg-paper p-3">
                                {preview.contentType === 'application/pdf' ? (
                                  <iframe
                                    src={preview.url + '#toolbar=0&navpanes=0'}
                                    title={'Preview of ' + preview.name}
                                    className="h-[65vh] max-h-[42rem] min-h-80 w-full bg-white"
                                  />
                                ) : (
                                  <img
                                    src={preview.url}
                                    alt={'Preview of ' + preview.name}
                                    className="mx-auto max-h-[70vh] max-w-full bg-white object-contain"
                                  />
                                )}
                              </div>
                            )}
                          </li>
                        ))}
                      </ul>
                    )}
                  </section>
                );
              })}
            </section>
          ) : (
            <section aria-labelledby="instructions-heading" className="mt-7 border-l-4 border-seal bg-seal-pale px-4 py-5 sm:px-6">
              <h2 id="instructions-heading" className="mb-3 text-sm font-semibold text-ink">Instructions</h2>
              <div className="whitespace-pre-wrap break-words text-base leading-7 text-ink">
                {handoff.instructions}
              </div>
            </section>
          )}
        </article>
      </main>
    );
  }

  const title =
    state === 'invalid'
      ? 'This link is invalid'
      : state === 'unavailable'
        ? 'This link is unavailable'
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
              ? 'It may have expired, been revoked, or already been opened.'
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
              ? 'Ask the sender to share a new link.'
              : state === 'open-error'
                ? 'The instructions could not be decrypted. The opening did not complete, so the link may still be available.'
                : state === 'invalid'
                  ? 'No instructions were shown. Ask the sender to check the link.'
                  : messageForError(error, 'RelayVault could not reach the service. Check your connection and try again.')}
          </Notice>
          {(state === 'network-error' || state === 'open-error') && (
            <Button className="mt-5 w-full" onClick={() => void openHandoff()}>Try again</Button>
          )}
        </>
      )}
    </AuthLayout>
  );
};

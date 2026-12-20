import { useCallback, useEffect, useMemo, useState } from 'react';
import { AppShell } from '../components/layout/AppShell';
import { PageHeading } from '../components/layout/PageHeading';
import { Button } from '../components/form/Button';
import { Notice } from '../components/feedback/Notice';
import { LoadingState } from '../components/feedback/LoadingState';
import { ConfirmDialog } from '../components/feedback/ConfirmDialog';
import { HandoffStatus } from '../components/handoff/HandoffStatus';
import { DeliveryStatus } from '../features/handoffs/DeliveryStatus';
import { openingPolicyDescription } from '../features/handoffs/opening-policy';
import { apiRequest } from '../lib/api/client';
import { ApiError, messageForError } from '../lib/errors/api-error';
import { navigate } from '../lib/navigation';
import { useSession } from '../app/providers/SessionProvider';
import type { Handoff, RecipientDelivery } from '../types';
import { displayStatus, formatDateTime } from '../components/handoff/HandoffList';

type Delivery = { status?: 'not-shared'; recipients?: RecipientDelivery[] };
type DialogAction = 'share' | 'resend' | 'revoke' | 'delete' | null;
const recipientCountLabel = (count: number) =>
  `${count} ${count === 1 ? 'recipient' : 'recipients'}`;
const shareSuccessMessage = (count: number) =>
  `Instructions shared. Opening links queued for ${recipientCountLabel(count)}.`;
const resendSuccessMessage = (count: number) =>
  `Instructions shared again. New links queued for ${recipientCountLabel(count)}; previous links no longer work.`;

export const HandoffDetailPage = ({ id }: { id: string }) => {
  const session = useSession();
  const [handoff, setHandoff] = useState<Handoff | null>(null);
  const [delivery, setDelivery] = useState<Delivery | null>(null);
  const [loading, setLoading] = useState(true);
  const [deliveryLoading, setDeliveryLoading] = useState(true);
  const [error, setError] = useState<unknown>(null);
  const [deliveryError, setDeliveryError] = useState<unknown>(null);
  const [actionError, setActionError] = useState<unknown>(null);
  const [failedAction, setFailedAction] = useState<DialogAction>(null);
  const [actionErrorGuidance, setActionErrorGuidance] = useState<string | null>(null);
  const [actionNotice, setActionNotice] = useState('');
  const [action, setAction] = useState<DialogAction>(null);
  const [busy, setBusy] = useState(false);
  const [reconciling, setReconciling] = useState(false);
  const [reauthBusy, setReauthBusy] = useState(false);

  const signInAgain = async () => {
    setReauthBusy(true);
    await session.signOut();
    navigate('/login', true);
  };

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await apiRequest<{ handoff: Handoff }>('/handoffs/' + id, { auth: true });
      setHandoff(response.handoff);
    } catch (requestError) {
      setError(requestError);
    } finally {
      setLoading(false);
    }
  }, [id]);

  const loadDelivery = useCallback(async () => {
    setDeliveryLoading(true);
    setDeliveryError(null);
    try {
      const response = await apiRequest<{ delivery: Delivery }>('/handoffs/' + id + '/delivery', { auth: true });
      setDelivery(response.delivery);
    } catch (requestError) {
      setDeliveryError(requestError);
    } finally {
      setDeliveryLoading(false);
    }
  }, [id]);

  const refreshAfterActionError = async () => {
    const [handoffResult, deliveryResult] = await Promise.allSettled([
      apiRequest<{ handoff: Handoff }>('/handoffs/' + id, { auth: true }),
      apiRequest<{ delivery: Delivery }>('/handoffs/' + id + '/delivery', { auth: true }),
    ]);

    const refreshedHandoff = handoffResult.status === 'fulfilled' ? handoffResult.value.handoff : null;
    const refreshedDelivery = deliveryResult.status === 'fulfilled' ? deliveryResult.value.delivery : null;

    if (refreshedHandoff) {
      setHandoff(refreshedHandoff);
      setError(null);
    }
    if (refreshedDelivery) {
      setDelivery(refreshedDelivery);
      setDeliveryError(null);
    } else if (deliveryResult.status === 'rejected') {
      setDelivery(null);
      setDeliveryError(deliveryResult.reason);
    }

    return { handoff: refreshedHandoff, delivery: refreshedDelivery };
  };

  useEffect(() => {
    void load();
    void loadDelivery();
  }, [load, loadDelivery]);

  const status = useMemo(() => (handoff ? displayStatus(handoff) : null), [handoff]);
  const openedRecipients = handoff?.openedRecipients?.length
    ? handoff.openedRecipients
    : handoff?.viewedAt
      ? [{ recipientIndex: handoff.viewedRecipientIndex, openedAt: handoff.viewedAt }]
      : [];
  const maxOpenCount = handoff?.maxOpenCount ?? 1;
  const availableToShare =
    Boolean(handoff) &&
    (status === 'draft' || status === 'active') &&
    openedRecipients.length === 0 &&
    new Date(handoff?.expiresAt || 0).getTime() > Date.now();

  const doAction = async () => {
    if (!handoff || !action) return;
    setBusy(true);
    setActionError(null);
    setFailedAction(null);
    setActionErrorGuidance(null);
    setActionNotice('');
    if (action === 'delete') {
      try {
        await apiRequest<{ deleted: boolean }>(
          '/handoffs/' + encodeURIComponent(handoff.id),
          { method: 'DELETE', auth: true },
        );
        navigate('/app');
      } catch (requestError) {
        setActionError(requestError);
        setFailedAction('delete');
        setAction(null);
      } finally {
        setBusy(false);
      }
      return;
    }
    const endpoint =
      action === 'share'
        ? '/share'
        : action === 'resend'
          ? '/resend'
          : '/revoke';
    try {
      const result = await apiRequest<{ handoff: Handoff }>(
        '/handoffs/' + handoff.id + endpoint,
        { method: 'POST', auth: true },
      );
      setHandoff(result.handoff);
      setActionNotice(
        action === 'share'
          ? shareSuccessMessage(handoff.recipientEmails.length)
          : action === 'resend'
            ? resendSuccessMessage(handoff.recipientEmails.length)
            : 'Instructions revoked. Their opening links no longer work.',
      );
      setAction(null);
      setFailedAction(null);
      await loadDelivery();
    } catch (requestError) {
      setActionError(requestError);
      setFailedAction(action);
      setAction(null);
      const canReconcile =
        !(requestError instanceof ApiError) ||
        (requestError.status !== 401 && requestError.status !== 429 && requestError.code !== 'RATE_LIMITED');
      if (canReconcile && (action === 'share' || action === 'resend' || action === 'revoke')) {
        const hasSpecificGuidance =
          requestError instanceof ApiError &&
          ['RECENT_AUTH_REQUIRED', 'HANDOFF_SHARE_CONFLICT', 'HANDOFF_SHARE_FAILED', 'HANDOFF_EXPIRED', 'RATE_LIMITED'].includes(requestError.code);
        const currentState = await refreshAfterActionError();
        if (action === 'share' && currentState.handoff?.status === 'active' && currentState.handoff.sharedAt) {
          setActionError(null);
          setFailedAction(null);
          setActionErrorGuidance(null);
          setActionNotice(shareSuccessMessage(currentState.handoff.recipientEmails.length));
        } else if (action === 'revoke' && currentState.handoff?.status === 'revoked') {
          setActionError(null);
          setFailedAction(null);
          setActionErrorGuidance(null);
          setActionNotice('Instructions revoked. Their opening links no longer work.');
        } else if (!hasSpecificGuidance &&
          action === 'share' &&
          currentState.handoff?.status === 'draft' &&
          currentState.delivery?.status === 'not-shared'
        ) {
          setActionErrorGuidance('No emails were queued. You can try sharing these instructions again.');
        } else if (!hasSpecificGuidance && action === 'revoke' && currentState.handoff) {
          setActionErrorGuidance('These instructions are still available. You can try revoking them again.');
        } else if (!hasSpecificGuidance) {
          setActionErrorGuidance(
            action === 'share'
              ? 'We could not confirm whether the instructions were shared. Refresh this page and check their status before trying again.'
              : action === 'resend'
                ? 'We could not confirm whether new links were sent. Refresh this page and check email delivery before trying again.'
                : 'We could not confirm whether the instructions were revoked. Refresh this page and check their status before trying again.',
          );
        }
      }
    } finally {
      setBusy(false);
    }
  };

  const beginAction = (nextAction: Exclude<DialogAction, null>) => {
    setActionError(null);
    setFailedAction(null);
    setActionErrorGuidance(null);
    setActionNotice('');
    setAction(nextAction);
  };

  const refreshFailedActionStatus = async () => {
    if (!failedAction) return;
    setReconciling(true);
    try {
      if (failedAction === 'delete') {
        try {
          await apiRequest<{ handoff: Handoff }>('/handoffs/' + id, { auth: true });
          setActionErrorGuidance('This instruction is still available. You can try deleting it again.');
        } catch (requestError) {
          if (requestError instanceof ApiError && requestError.status === 404) {
            navigate('/app');
            return;
          }
          setActionErrorGuidance('The current status could not be confirmed. Refresh this page to check whether the instruction is still available.');
        }
        return;
      }
      const currentState = await refreshAfterActionError();
      if (!currentState.handoff || !currentState.delivery) {
        setActionErrorGuidance('The status could not be refreshed. Try again before retrying this action.');
      } else if (failedAction === 'share' && currentState.handoff.status === 'active' && currentState.handoff.sharedAt) {
        setActionError(null);
        setFailedAction(null);
        setActionErrorGuidance(null);
        setActionNotice(shareSuccessMessage(currentState.handoff.recipientEmails.length));
      } else if (failedAction === 'share' && currentState.handoff.status === 'draft' && currentState.delivery.status === 'not-shared') {
        setActionErrorGuidance('No emails were queued. You can try sharing these instructions again.');
      } else if (failedAction === 'revoke' && currentState.handoff.status === 'revoked') {
        setActionError(null);
        setFailedAction(null);
        setActionErrorGuidance(null);
          setActionNotice('Instructions revoked. Their opening links no longer work.');
      } else if (failedAction === 'revoke') {
        setActionErrorGuidance('These instructions are still available. You can try revoking them again.');
      } else {
        setActionErrorGuidance('Status refreshed. Check the instructions and email delivery details before trying again.');
      }
    } finally {
      setReconciling(false);
    }
  };

  return (
    <AppShell>
      <div className="mb-5">
        <a
          href="/app"
          onClick={(event) => {
            if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
            event.preventDefault();
            navigate('/app');
          }}
          className="-ml-3 inline-flex min-h-11 items-center gap-2 rounded-control px-3 text-sm font-semibold text-muted transition-colors hover:bg-surface hover:text-relay-deep focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-relay motion-reduce:transition-none"
        >
          <span aria-hidden="true">←</span>
          <span>Your instructions</span>
        </a>
      </div>
      {loading && <LoadingState label="Loading instructions" />}
      {error !== null && (
        <div className="grid justify-items-start gap-4">
          <Notice tone="error" title="Instructions could not be loaded" requestId={error instanceof ApiError ? error.requestId : undefined}>
            {messageForError(error, 'Try again in a moment.')}
          </Notice>
          <Button tone="secondary" onClick={() => void load()}>Try again</Button>
        </div>
      )}
      {handoff && status && !loading && (
        <>
          <PageHeading
            title={handoff.title}
            description={handoff.recipientTrackingEnabled
              ? openingPolicyDescription(maxOpenCount, handoff.recipientEmails.length, Boolean(handoff.sectionCount))
              : status === 'draft' && !handoff.sharedAt
                ? 'Each recipient will get a unique opening link when you share these instructions.'
                : status === 'active'
                  ? 'Resend these instructions to issue new unique links and track which ones are opened.'
                  : 'Instructions are shared through one-time opening links.'}
            action={<HandoffStatus status={status} />}
          />

          {status === 'viewed' ? (
            <div className="mb-6 max-w-3xl">
              <Notice
                tone="warning"
                title={handoff.recipientTrackingEnabled ? 'Opening limit reached' : 'Instructions opened'}
              >
                {!handoff.recipientTrackingEnabled
                  ? 'The shared link was used. Because it can be forwarded, RelayVault cannot confirm who opened it.'
                  : openedRecipients.some((opened) => !Number.isInteger(opened.recipientIndex))
                    ? 'RelayVault could not identify which recipient links were used. Links can be forwarded, so link activity cannot confirm who opened them.'
                    : 'Link activity shows which recipient links were used, not who opened them. Links can be forwarded.'}
              </Notice>
            </div>
          ) : status !== 'active' && (
            <p className="mb-6 max-w-3xl text-sm leading-6 text-muted">
              {status === 'draft'
                ? 'This draft is private until you share it.'
                : status === 'expired'
                  ? 'These instructions have expired. Their opening links no longer work.'
                  : handoff.sharedAt
                    ? 'These instructions were revoked. Their opening links no longer work.'
                    : 'This draft was revoked and can no longer be shared.'}
            </p>
          )}
          {actionNotice && status !== 'revoked' && <div className="mb-6"><Notice tone="success">{actionNotice}</Notice></div>}
          {actionError && (
            <div className="mb-6">
              <Notice
                tone="error"
                title={
                  actionError instanceof ApiError && actionError.code === 'RECENT_AUTH_REQUIRED'
                    ? 'Recent sign-in required'
                    : actionError instanceof ApiError && actionError.status === 401
                      ? 'Sign-in required'
                      : actionError instanceof ApiError && actionError.status === 429
                        ? 'Please wait before trying again'
                        : failedAction === 'share'
                          ? 'Instructions could not be shared'
                          : failedAction === 'resend'
                            ? 'New opening links could not be sent'
                            : failedAction === 'revoke'
                              ? 'Instructions could not be revoked'
                              : failedAction === 'delete'
                                ? 'Instruction could not be deleted'
                                : 'The action could not be completed'
                }
                requestId={actionError instanceof ApiError ? actionError.requestId : undefined}
              >
                {actionError instanceof ApiError && actionError.status === 401 ? (
                  <>
                    <p>
                      {actionError.code === 'RECENT_AUTH_REQUIRED'
                        ? 'No changes were made. Return to these instructions after signing in to retry.'
                        : 'Your session has ended. Return to these instructions after signing in to continue.'}
                    </p>
                    <Button
                      type="button"
                      tone="secondary"
                      size="small"
                      className="mt-3"
                      disabled={reauthBusy}
                      onClick={() => void signInAgain()}
                    >
                      {reauthBusy ? 'Signing out…' : 'Sign out and sign in again'}
                    </Button>
                  </>
                ) : (
                  <>
                    <p>{actionErrorGuidance || messageForError(actionError, 'Try again shortly.')}</p>
                    {failedAction && (
                      <Button
                        type="button"
                        tone="secondary"
                        size="small"
                        className="mt-3"
                        disabled={reconciling}
                        onClick={() => void refreshFailedActionStatus()}
                      >
                        {reconciling ? 'Refreshing status…' : 'Refresh status'}
                      </Button>
                    )}
                  </>
                )}
              </Notice>
            </div>
          )}

          <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(280px,0.72fr)]">
            <section aria-labelledby="handoff-summary" className="min-w-0">
              <h2 id="handoff-summary" className="text-base font-semibold text-ink">Sharing details</h2>
              <dl className="mt-4 divide-y divide-line border-y border-line">
                <div className="grid gap-1 py-4 sm:grid-cols-[150px_minmax(0,1fr)] sm:gap-5">
                  <dt className="text-sm text-muted">Expires</dt>
                  <dd className="text-sm leading-6 text-ink">{formatDateTime(handoff.expiresAt)}</dd>
                </div>
                {Boolean(handoff.sectionCount) && (
                  <div className="grid gap-1 py-4 sm:grid-cols-[150px_minmax(0,1fr)] sm:gap-5">
                    <dt className="text-sm text-muted">Sealed packet</dt>
                    <dd className="text-sm leading-6 text-ink">
                      {handoff.sectionCount} {handoff.sectionCount === 1 ? 'section' : 'sections'} · {handoff.attachmentCount || 0} {handoff.attachmentCount === 1 ? 'file' : 'files'}
                    </dd>
                  </div>
                )}
                {handoff.sharedAt && (
                  <div className="grid gap-1 py-4 sm:grid-cols-[150px_minmax(0,1fr)] sm:gap-5">
                    <dt className="text-sm text-muted">Shared</dt>
                    <dd className="text-sm leading-6 text-ink">{formatDateTime(handoff.sharedAt)}</dd>
                  </div>
                )}
                {(!handoff.sharedAt || handoff.recipientTrackingEnabled) && (
                  <div className="grid gap-1 py-4 sm:grid-cols-[150px_minmax(0,1fr)] sm:gap-5">
                    <dt className="text-sm text-muted">Opening limit</dt>
                    <dd className="text-sm leading-6 text-ink">
                      {maxOpenCount} of {handoff.recipientEmails.length} links
                    </dd>
                  </div>
                )}
                {handoff.viewedAt && (
                  <div className="grid gap-1 py-4 sm:grid-cols-[150px_minmax(0,1fr)] sm:gap-5">
                    <dt className="text-sm text-muted">Opened</dt>
                    <dd className="text-sm leading-6 text-ink">
                      {openedRecipients.length} of {maxOpenCount} {maxOpenCount === 1 ? 'link' : 'links'}
                      {openedRecipients.some((opened) => !Number.isInteger(opened.recipientIndex)) && (
                        <span className="text-muted"> · first opened {formatDateTime(handoff.viewedAt)}</span>
                      )}
                    </dd>
                  </div>
                )}
                {handoff.revokedAt && (
                  <div className="grid gap-1 py-4 sm:grid-cols-[150px_minmax(0,1fr)] sm:gap-5">
                    <dt className="text-sm text-muted">Revoked</dt>
                    <dd className="text-sm leading-6 text-ink">{formatDateTime(handoff.revokedAt)}</dd>
                  </div>
                )}
              </dl>

              <div className="mt-7 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <div role="group" aria-label="Sharing and editing actions" className="flex flex-wrap gap-3">
                  {status !== 'revoked' && availableToShare && (status === 'draft' || status === 'active') && (
                    <Button
                      tone="primary"
                      size="icon"
                      aria-label={status === 'draft' ? 'Share instructions' : 'Resend instructions'}
                      title={status === 'draft' ? 'Share instructions' : 'Resend instructions'}
                      onClick={() => beginAction(status === 'draft' ? 'share' : 'resend')}
                    >
                      <svg aria-hidden="true" focusable="false" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className="h-5 w-5">
                        <path d="M21 3 10.5 13.5M21 3l-7 18-3.5-7.5L3 10.5 21 3Z" />
                      </svg>
                    </Button>
                  )}
                  {status === 'draft' && (
                    <Button
                      tone="secondary"
                      size="icon"
                      aria-label="Edit draft"
                      title="Edit draft"
                      onClick={() => navigate('/app/handoffs/' + id + '/edit')}
                    >
                      <svg aria-hidden="true" focusable="false" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className="h-5 w-5">
                        <path d="m14 5 5 5M4 20l4.5-1 10.9-10.9a2.1 2.1 0 0 0-3-3L5.5 16 4 20Z" />
                      </svg>
                    </Button>
                  )}
                </div>
                <div role="group" aria-label="Revoke or delete actions" className="flex flex-wrap justify-end gap-3 border-t border-line pt-3 sm:ml-auto sm:border-l sm:border-t-0 sm:pl-5 sm:pt-0">
                  {status !== 'revoked' && (
                    <Button
                      tone="quiet"
                      size="icon"
                      aria-label={status === 'draft' ? 'Revoke draft' : 'Revoke instructions'}
                      title={status === 'draft' ? 'Revoke draft' : 'Revoke instructions'}
                      className="text-berry-deep hover:bg-berry-pale"
                      onClick={() => beginAction('revoke')}
                    >
                      <svg aria-hidden="true" focusable="false" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className="h-5 w-5">
                        <path d="M10 13a5 5 0 0 0 7.1 0l1.4-1.4a5 5 0 0 0-7.1-7.1l-.8.8M14 11a5 5 0 0 0-7.1 0l-1.4 1.4a5 5 0 0 0 7.1 7.1l.8-.8M3 3l18 18" />
                      </svg>
                    </Button>
                  )}
                  <Button
                    tone="secondary"
                    size="icon"
                    aria-label="Delete instruction"
                    title="Delete instruction"
                    className="border-berry/40 text-berry-deep hover:bg-berry-pale"
                    onClick={() => beginAction('delete')}
                  >
                    <svg aria-hidden="true" focusable="false" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" className="h-5 w-5">
                      <path d="M3.5 5.5h13m-11.5 0 .7 11h9.6l.7-11M8 5.5V3.8h4v1.7m-3.5 3v5m3-5v5" />
                    </svg>
                  </Button>
                </div>
              </div>
            </section>

            <aside className="min-w-0 border-t border-line pt-6 lg:border-l lg:border-t-0 lg:pl-7 lg:pt-0">
              <h2 className="text-base font-semibold text-ink">
                {handoff.sharedAt ? 'Recipient status' : 'Recipients'}
              </h2>
              {handoff.sharedAt && handoff.recipientTrackingEnabled && status !== 'viewed' && (
                <p className="mt-2 text-sm leading-6 text-muted">
                  Status shows whether the link sent to each address was opened; a forwarded link may be opened by someone else.
                </p>
              )}
              <div className="mt-4 grid gap-4">
                {handoff.sharedAt ? (
                  <>
                    {deliveryLoading && <LoadingState label="Loading recipient status" compact />}
                    {deliveryError !== null && (
                      <Notice tone="error" title="Recipient status is unavailable" requestId={deliveryError instanceof ApiError ? deliveryError.requestId : undefined}>
                        {messageForError(deliveryError, 'Try again shortly.')}
                      </Notice>
                    )}
                    {!deliveryLoading && (
                      <DeliveryStatus
                        recipientEmails={handoff.recipientEmails}
                        recipients={delivery?.recipients || []}
                        unavailable={deliveryError !== null || delivery === null}
                        trackingEnabled={handoff.recipientTrackingEnabled}
                        openedRecipients={openedRecipients}
                      />
                    )}
                  </>
                ) : (
                  <ul className="divide-y divide-line border-y border-line">
                    {handoff.recipientEmails.map((email) => (
                      <li key={email} className="min-w-0 py-4">
                        <span className="break-all text-sm leading-6 text-ink">{email}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </aside>
          </div>
        </>
      )}
      <ConfirmDialog
        open={Boolean(action)}
        title={
          action === 'delete'
            ? 'Delete this instruction?'
            : action === 'share'
              ? 'Share these instructions?'
              : action === 'resend'
                ? 'Resend these instructions?'
                : status === 'draft'
                  ? 'Revoke this draft?'
                  : 'Revoke these instructions?'
        }
        confirmLabel={
          action === 'delete'
            ? 'Delete instruction'
            : action === 'share'
              ? 'Share instructions'
              : action === 'resend'
                ? 'Resend instructions'
                : status === 'draft'
                  ? 'Revoke draft'
                  : 'Revoke instructions'
        }
        danger={action === 'revoke' || action === 'delete'}
        busy={busy}
        onCancel={() => setAction(null)}
        onConfirm={() => void doAction()}
      >
        {action === 'delete' ? (
          <p>
            This permanently deletes <strong className="text-ink">{handoff?.title}</strong>, including its saved content and attachments. Any active links will stop working. Emails already sent or being sent can&apos;t be recalled.
          </p>
        ) : action === 'share' ? (
          <p>
            We’ll email your recipients. {handoff ? openingPolicyDescription(handoff.maxOpenCount ?? 1, handoff.recipientEmails.length, Boolean(handoff.sectionCount)) : ''} Links expire {handoff ? formatDateTime(handoff.expiresAt) : ''}.
          </p>
        ) : action === 'resend' ? (
          <p>
            RelayVault will email each recipient a new unique link. Previous links will stop working. {handoff ? openingPolicyDescription(handoff.maxOpenCount ?? 1, handoff.recipientEmails.length, Boolean(handoff.sectionCount)) : ''}
          </p>
        ) : status === 'draft' ? (
          <p>This draft will no longer be shareable. You can’t undo this.</p>
        ) : status === 'active' ? (
          <p>
            {openedRecipients.length > 0
              ? 'Unused links will stop working. Recipients who already opened a link may still have the instructions.'
              : 'All recipient links will stop working. You can’t undo this.'}
          </p>
        ) : status === 'viewed' ? (
          <p>These instructions have already been opened. Revoking them can’t undo access to the content.</p>
        ) : (
          <p>The opening links have expired. Revoking marks these instructions as revoked. You can’t undo this.</p>
        )}
      </ConfirmDialog>
    </AppShell>
  );
};

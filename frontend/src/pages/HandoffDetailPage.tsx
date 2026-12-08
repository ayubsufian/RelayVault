import { useCallback, useEffect, useMemo, useState } from 'react';
import { AppShell } from '../components/layout/AppShell';
import { PageHeading } from '../components/layout/PageHeading';
import { Button } from '../components/form/Button';
import { Notice } from '../components/feedback/Notice';
import { LoadingState } from '../components/feedback/LoadingState';
import { ConfirmDialog } from '../components/feedback/ConfirmDialog';
import { HandoffStatus } from '../components/handoff/HandoffStatus';
import { SealMark } from '../components/handoff/SealMark';
import { DeliveryStatus } from '../features/handoffs/DeliveryStatus';
import { apiRequest } from '../lib/api/client';
import { ApiError, messageForError } from '../lib/errors/api-error';
import { navigate } from '../lib/navigation';
import { useSession } from '../app/providers/SessionProvider';
import type { Handoff, RecipientDelivery } from '../types';
import { displayStatus, formatDateTime } from '../components/handoff/HandoffList';

type Delivery = { status?: 'not-shared'; recipients?: RecipientDelivery[] };
type DialogAction = 'share' | 'resend' | 'revoke' | null;

export const HandoffDetailPage = ({ id }: { id: string }) => {
  const session = useSession();
  const [handoff, setHandoff] = useState<Handoff | null>(null);
  const [delivery, setDelivery] = useState<Delivery | null>(null);
  const [loading, setLoading] = useState(true);
  const [deliveryLoading, setDeliveryLoading] = useState(true);
  const [error, setError] = useState<unknown>(null);
  const [deliveryError, setDeliveryError] = useState<unknown>(null);
  const [actionError, setActionError] = useState<unknown>(null);
  const [actionNotice, setActionNotice] = useState('');
  const [action, setAction] = useState<DialogAction>(null);
  const [busy, setBusy] = useState(false);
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

  useEffect(() => {
    void load();
    void loadDelivery();
  }, [load, loadDelivery]);

  const status = useMemo(() => (handoff ? displayStatus(handoff) : null), [handoff]);
  const availableToShare =
    Boolean(handoff) &&
    (status === 'draft' || status === 'active') &&
    new Date(handoff?.expiresAt || 0).getTime() > Date.now();

  const doAction = async () => {
    if (!handoff || !action) return;
    setBusy(true);
    setActionError(null);
    setActionNotice('');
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
          ? 'Handoff shared. RelayVault has queued one email per recipient.'
          : action === 'resend'
            ? 'A new opening link has been queued for each recipient.'
            : 'Handoff revoked. Its opening link no longer works.',
      );
      setAction(null);
      await loadDelivery();
    } catch (requestError) {
      setActionError(requestError);
      setAction(null);
      if (
        requestError instanceof ApiError &&
        (requestError.code === 'HANDOFF_SHARE_CONFLICT' ||
          requestError.code === 'HANDOFF_EXPIRED' ||
          requestError.code === 'HANDOFF_EDIT_CONFLICT')
      ) {
        await Promise.all([load(), loadDelivery()]);
      }
    } finally {
      setBusy(false);
    }
  };

  return (
    <AppShell>
      <div className="mb-5">
        <Button tone="quiet" size="small" onClick={() => navigate('/app')}>← Your handoffs</Button>
      </div>
      {loading && <LoadingState label="Loading handoff details" />}
      {error !== null && (
        <div className="grid justify-items-start gap-4">
          <Notice tone="error" title="Handoff details could not be loaded" requestId={error instanceof ApiError ? error.requestId : undefined}>
            {messageForError(error, 'Try again in a moment.')}
          </Notice>
          <Button tone="secondary" onClick={() => void load()}>Try again</Button>
        </div>
      )}
      {handoff && status && !loading && (
        <>
          <PageHeading
            title={handoff.title}
            description="Instructions are shared only through one-time opening links."
            action={
              <div className="flex flex-wrap items-center gap-3">
                <SealMark status={status} />
                <HandoffStatus status={status} />
              </div>
            }
          />

          <p className="mb-6 max-w-3xl text-sm leading-6 text-muted">
            {status === 'draft'
              ? 'This draft is private until you share it.'
              : status === 'active'
                ? 'This handoff is available to redeem until ' + formatDateTime(handoff.expiresAt) + '.'
                : status === 'viewed'
                  ? 'This handoff was opened once on ' + formatDateTime(handoff.viewedAt || handoff.updatedAt) + '. Its link cannot be used again.'
                  : status === 'expired'
                    ? 'This handoff has expired. Its opening link no longer works.'
                    : handoff.sharedAt
                      ? 'This handoff was revoked. Its opening link no longer works.'
                      : 'This draft was revoked and can no longer be shared.'}
          </p>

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
                        : 'The action could not be completed'
                }
                requestId={actionError instanceof ApiError ? actionError.requestId : undefined}
              >
                {actionError instanceof ApiError && actionError.status === 401 ? (
                  <>
                    <p>
                      {actionError.code === 'RECENT_AUTH_REQUIRED'
                        ? 'No changes were made. Return to this handoff after signing in to retry.'
                        : 'Your session has ended. Return to this handoff after signing in to continue.'}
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
                ) : messageForError(actionError, 'Try again shortly.')}
              </Notice>
            </div>
          )}

          <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(280px,0.72fr)]">
            <section aria-labelledby="handoff-summary" className="min-w-0">
              <h2 id="handoff-summary" className="text-base font-semibold text-ink">Handoff details</h2>
              <dl className="mt-4 divide-y divide-line border-y border-line">
                <div className="grid gap-1 py-4 sm:grid-cols-[150px_minmax(0,1fr)] sm:gap-5">
                  <dt className="text-sm text-muted">Recipients</dt>
                  <dd className="min-w-0">
                    <ul className="flex min-w-0 flex-wrap gap-2">
                      {handoff.recipientEmails.map((email) => (
                        <li key={email} className="max-w-full">
                          <span className="inline-flex max-w-full break-all rounded-full border border-line bg-white px-2.5 py-1 text-sm leading-5 text-ink">
                            {email}
                          </span>
                        </li>
                      ))}
                    </ul>
                  </dd>
                </div>
                <div className="grid gap-1 py-4 sm:grid-cols-[150px_minmax(0,1fr)] sm:gap-5">
                  <dt className="text-sm text-muted">Expires</dt>
                  <dd className="text-sm leading-6 text-ink">{formatDateTime(handoff.expiresAt)}</dd>
                </div>
                {handoff.sharedAt && (
                  <>
                    <div className="grid gap-1 py-4 sm:grid-cols-[150px_minmax(0,1fr)] sm:gap-5">
                      <dt className="text-sm text-muted">Shared</dt>
                      <dd className="text-sm leading-6 text-ink">{formatDateTime(handoff.sharedAt)}</dd>
                    </div>
                    <div className="grid gap-1 py-4 sm:grid-cols-[150px_minmax(0,1fr)] sm:gap-5">
                      <dt className="text-sm text-muted">Opened</dt>
                      <dd className="text-sm leading-6 text-ink">
                        {handoff.viewedAt ? 'Opened once · ' + formatDateTime(handoff.viewedAt) : 'Not opened'}
                      </dd>
                    </div>
                  </>
                )}
                {handoff.revokedAt && (
                  <div className="grid gap-1 py-4 sm:grid-cols-[150px_minmax(0,1fr)] sm:gap-5">
                    <dt className="text-sm text-muted">Revoked</dt>
                    <dd className="text-sm leading-6 text-ink">{formatDateTime(handoff.revokedAt)}</dd>
                  </div>
                )}
              </dl>

              {status !== 'revoked' && (
                <div className="mt-7 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                  <div className="flex flex-wrap gap-3">
                    {availableToShare && status === 'draft' && (
                      <Button onClick={() => setAction('share')}>Share handoff</Button>
                    )}
                    {availableToShare && status === 'active' && (
                      <Button onClick={() => setAction('resend')}>Resend handoff</Button>
                    )}
                    {status === 'draft' && (
                      <Button tone="secondary" onClick={() => navigate('/app/handoffs/' + id + '/edit')}>Edit draft</Button>
                    )}
                  </div>
                  <div className="border-t border-line pt-3 sm:ml-auto sm:border-t-0 sm:pt-0">
                    <Button
                      tone="secondary"
                      className="border-berry/35 bg-berry-pale text-berry-deep hover:border-berry/50 hover:bg-berry/15"
                      onClick={() => setAction('revoke')}
                    >
                      {status === 'draft' ? 'Revoke draft' : 'Revoke handoff'}
                    </Button>
                  </div>
                </div>
              )}
            </section>

            <aside className="min-w-0 border-t border-line pt-6 lg:border-l lg:border-t-0 lg:pl-7 lg:pt-0">
              <h2 className="text-base font-semibold text-ink">Email delivery</h2>
              {handoff.sharedAt && (
                <p className="mt-1.5 mb-4 text-sm leading-6 text-muted">
                  Each email contains an opening link, not the instructions.
                </p>
              )}
              {deliveryLoading && <LoadingState label="Loading delivery status" compact />}
              {deliveryError !== null && (
                <Notice tone="error" title="Delivery status is unavailable" requestId={deliveryError instanceof ApiError ? deliveryError.requestId : undefined}>
                  {messageForError(deliveryError, 'Try again shortly.')}
                </Notice>
              )}
              {delivery && !deliveryLoading && (
                <DeliveryStatus
                  recipients={delivery.recipients || []}
                  notShared={delivery.status === 'not-shared'}
                />
              )}
            </aside>
          </div>
        </>
      )}
      <ConfirmDialog
        open={Boolean(action)}
        title={
          action === 'share'
            ? 'Share this handoff?'
            : action === 'resend'
              ? 'Resend the handoff?'
              : status === 'draft'
                ? 'Revoke this draft?'
                : 'Revoke this handoff?'
        }
        confirmLabel={
          action === 'share'
            ? 'Share handoff'
            : action === 'resend'
              ? 'Resend handoff'
              : status === 'draft'
                ? 'Revoke draft'
                : 'Revoke handoff'
        }
        danger={action === 'revoke'}
        busy={busy}
        onCancel={() => setAction(null)}
        onConfirm={() => void doAction()}
      >
        {action === 'share' ? (
          <p>
            One email with an opening link will be queued for each of the {handoff?.recipientEmails.length || 0} recipients. The handoff expires {handoff ? formatDateTime(handoff.expiresAt) : ''} and can be opened once.
          </p>
        ) : action === 'resend' ? (
          <p>
            RelayVault will create a new opening link and email each recipient again. The previous link stops working. The instructions remain sealed until someone opens the new link.
          </p>
        ) : status === 'draft' ? (
          <p>This draft will no longer be shareable. You can’t undo this.</p>
        ) : status === 'active' ? (
          <p>Recipients will no longer be able to open the link. You can’t undo this.</p>
        ) : status === 'viewed' ? (
          <p>This handoff has already been opened. Revoking it can’t undo access to the instructions.</p>
        ) : (
          <p>The opening link has expired. Revoking marks the handoff as revoked. You can’t undo this.</p>
        )}
      </ConfirmDialog>
    </AppShell>
  );
};

import type { ReactNode } from 'react';

export const Notice = ({
  tone = 'info',
  title,
  children,
  requestId,
}: {
  tone?: 'info' | 'success' | 'warning' | 'error';
  title?: string;
  children: ReactNode;
  requestId?: string;
}) => {
  const styles = {
    info: 'border-line bg-surface text-ink',
    success: 'border-relay/35 bg-relay-pale text-ink',
    warning: 'border-seal/50 bg-seal-pale text-ink',
    error: 'border-berry/45 bg-berry-pale text-ink',
  };
  return (
    <div
      className={'rounded-panel border px-4 py-3.5 ' + styles[tone]}
      role={tone === 'error' ? 'alert' : 'status'}
    >
      {title && <p className="font-semibold">{title}</p>}
      <div className="mt-0.5 text-sm leading-6">{children}</div>
      {requestId && (
        <p className="mt-2 text-xs text-muted">
          Support reference: <span className="break-all font-mono">{requestId}</span>
        </p>
      )}
    </div>
  );
};

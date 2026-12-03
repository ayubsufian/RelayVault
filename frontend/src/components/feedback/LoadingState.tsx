export const LoadingState = ({
  label = 'Loading',
  compact = false,
}: {
  label?: string;
  compact?: boolean;
}) => (
  <div
    className={'flex items-center gap-3 text-sm text-muted ' + (compact ? 'py-2' : 'py-16')}
    role="status"
    aria-live="polite"
  >
    <span className="h-4 w-4 animate-spin rounded-full border-2 border-line border-t-relay motion-reduce:animate-none" aria-hidden="true" />
    <span>{label}</span>
  </div>
);

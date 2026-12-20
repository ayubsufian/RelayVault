import { useId } from 'react';
import { openingPolicyDescription } from './opening-policy';

export const OpeningLimitField = ({
  recipientCount,
  value,
  onChange,
  structuredPacket = false,
  disabled = false,
}: {
  recipientCount: number;
  value: number | null;
  onChange: (value: number | null) => void;
  structuredPacket?: boolean;
  disabled?: boolean;
}) => {
  const id = useId();
  if (recipientCount < 1) return null;

  const openingLimit = Math.min(value ?? recipientCount, recipientCount);
  const descriptionId = id + '-hint';
  const totalId = id + '-total';
  const description = openingPolicyDescription(openingLimit, recipientCount, structuredPacket);

  if (recipientCount === 1) {
    return (
      <p role="status" className="max-w-2xl border-l-2 border-seal pl-4 text-sm leading-6 text-muted">
        {description}
      </p>
    );
  }

  return (
    <div className="grid max-w-xl gap-1.5">
      <label htmlFor={id} className="cursor-pointer text-sm font-semibold text-ink">
        {structuredPacket
          ? 'How many recipient links can open the packet?'
          : 'How many recipient links can reveal the instructions?'}
      </label>
      <div className="flex items-center gap-3">
        <div className="relative w-24">
          <select
            id={id}
            value={openingLimit}
            disabled={disabled}
            onChange={(event) => {
              const nextLimit = Number(event.target.value);
              onChange(structuredPacket && nextLimit === recipientCount ? null : nextLimit);
            }}
            aria-describedby={descriptionId + ' ' + totalId}
            className="min-h-11 w-full appearance-none rounded-control border border-line bg-surface py-2.5 pl-3 pr-9 text-center text-base tabular-nums text-ink focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-relay"
          >
            {Array.from({ length: recipientCount }, (_, index) => index + 1).map((count) => (
              <option key={count} value={count}>{count}</option>
            ))}
          </select>
          <svg
            aria-hidden="true"
            viewBox="0 0 20 20"
            fill="none"
            className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted"
          >
            <path d="m5.5 7.5 4.5 4.5 4.5-4.5" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </div>
        <span id={totalId} className="text-sm text-muted">of {recipientCount} links</span>
      </div>
      <p id={descriptionId} className="text-sm leading-5 text-muted">
        {description}
      </p>
    </div>
  );
};

import { useId, type InputHTMLAttributes, type ReactNode, type TextareaHTMLAttributes } from 'react';

type FieldProps = InputHTMLAttributes<HTMLInputElement> & {
  label: string;
  hint?: string;
  error?: string;
  trailing?: ReactNode;
};

export const Field = ({ label, hint, error, trailing, className = '', ...props }: FieldProps) => {
  const id = useId();
  const hintId = id + '-hint';
  const errorId = id + '-error';
  return (
    <div className="grid gap-1.5">
      <label htmlFor={props.id || id} className="text-sm font-semibold text-ink">
        {label}
      </label>
      <div className="relative">
        <input
          id={props.id || id}
          aria-invalid={Boolean(error)}
          aria-describedby={[hint ? hintId : '', error ? errorId : ''].filter(Boolean).join(' ') || undefined}
          className={[
            'min-h-11 w-full rounded-control border bg-surface px-3.5 py-2.5 text-base text-ink placeholder:text-muted/75 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-relay disabled:bg-paper',
            error ? 'border-berry' : 'border-line',
            className,
          ].join(' ')}
          {...props}
        />
        {trailing}
      </div>
      {hint && <p id={hintId} className="text-sm leading-5 text-muted">{hint}</p>}
      {error && <p id={errorId} aria-live="polite" className="text-sm leading-5 text-berry">{error}</p>}
    </div>
  );
};

type TextareaFieldProps = TextareaHTMLAttributes<HTMLTextAreaElement> & {
  label: string;
  hint?: string;
  error?: string;
};

export const TextareaField = ({
  label,
  hint,
  error,
  className = '',
  ...props
}: TextareaFieldProps) => {
  const id = useId();
  const hintId = id + '-hint';
  const errorId = id + '-error';
  return (
    <div className="grid gap-1.5">
      <label htmlFor={props.id || id} className="text-sm font-semibold text-ink">
        {label}
      </label>
      <textarea
        id={props.id || id}
        aria-invalid={Boolean(error)}
        aria-describedby={[hint ? hintId : '', error ? errorId : ''].filter(Boolean).join(' ') || undefined}
        className={[
          'min-h-36 w-full resize-y rounded-control border bg-surface px-3.5 py-3 text-base leading-6 text-ink placeholder:text-muted/75 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-relay disabled:bg-paper',
          error ? 'border-berry' : 'border-line',
          className,
        ].join(' ')}
        {...props}
      />
      {hint && <p id={hintId} className="text-sm leading-5 text-muted">{hint}</p>}
      {error && <p id={errorId} aria-live="polite" className="text-sm leading-5 text-berry">{error}</p>}
    </div>
  );
};

import { useId, useRef, useState, type ClipboardEvent, type KeyboardEvent } from 'react';
import { isValidEmail } from '../../lib/validation/forms';

const DEFAULT_MAX_RECIPIENTS = 50;
const addressSeparator = /[,;\n]+/;

type RecipientEmailFieldProps = {
  emails: string[];
  inputValue: string;
  onEmailsChange: (emails: string[]) => void;
  onInputValueChange: (value: string) => void;
  error?: string;
  form?: string;
  id?: string;
  label?: string;
  hint?: string;
  maxRecipients?: number;
  itemName?: string;
};

export const RecipientEmailField = ({
  emails,
  inputValue,
  onEmailsChange,
  onInputValueChange,
  error,
  form,
  id: providedId,
  label = 'Recipient email addresses',
  hint = 'Required. Type an address and press Enter to add it. Paste a list separated by commas, semicolons, or line breaks. Duplicates count once.',
  maxRecipients = DEFAULT_MAX_RECIPIENTS,
  itemName = 'recipient',
}: RecipientEmailFieldProps) => {
  const generatedId = useId();
  const id = providedId || generatedId;
  const inputRef = useRef<HTMLInputElement>(null);
  const [entryError, setEntryError] = useState('');
  const visibleError = error || entryError;
  const recipientCount = emails.length;
  const itemNamePlural = itemName + 's';

  const addAddresses = (values: string[], pending = '') => {
    const nextEmails = [...emails];
    const invalid: string[] = [];
    const overLimit: string[] = [];

    for (const value of values) {
      const address = value.trim().toLowerCase();
      if (!address) continue;
      if (!isValidEmail(address)) {
        invalid.push(value.trim());
      } else if (nextEmails.includes(address)) {
        continue;
      } else if (nextEmails.length >= maxRecipients) {
        overLimit.push(value.trim());
      } else {
        nextEmails.push(address);
      }
    }

    const remaining = [...invalid, ...overLimit, pending.trimStart()].filter(Boolean);
    onEmailsChange(nextEmails);
    onInputValueChange(remaining.join(', '));

    if (invalid.length && overLimit.length) {
      setEntryError(`Check the email addresses and keep the list to ${maxRecipients} ${itemNamePlural} or fewer.`);
    } else if (invalid.length) {
      setEntryError(
        invalid.length === 1
          ? `Enter a valid email address: ${invalid[0]}`
          : `Check these email addresses: ${invalid.join(', ')}`,
      );
    } else if (overLimit.length) {
      setEntryError(`You can add up to ${maxRecipients} ${itemNamePlural}. Remove an address before adding another.`);
    } else {
      setEntryError('');
    }
  };

  const handleChange = (value: string) => {
    setEntryError('');
    const parts = value.split(addressSeparator);
    if (parts.length === 1) {
      onInputValueChange(value);
      return;
    }

    const endsWithSeparator = /[,;\n]\s*$/.test(value);
    const pending = endsWithSeparator ? '' : parts.pop() || '';
    addAddresses(parts, pending);
  };

  const commitInput = () => {
    const values = inputValue.split(addressSeparator);
    addAddresses(values);
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'Enter') {
      if (!inputValue.trim()) return;
      event.preventDefault();
      commitInput();
      return;
    }

    if (event.key === ',' || event.key === ';') {
      event.preventDefault();
      if (inputValue.trim()) commitInput();
      return;
    }

    if (event.key === 'Backspace' && !inputValue && emails.length > 0) {
      event.preventDefault();
      onEmailsChange(emails.slice(0, -1));
      setEntryError('');
    }
  };

  const handlePaste = (event: ClipboardEvent<HTMLInputElement>) => {
    const pasted = event.clipboardData.getData('text');
    if (!addressSeparator.test(pasted)) return;

    event.preventDefault();
    addAddresses([...inputValue.split(addressSeparator), ...pasted.split(addressSeparator)]);
  };

  const removeAddress = (address: string) => {
    onEmailsChange(emails.filter((email) => email !== address));
    setEntryError('');
    inputRef.current?.focus();
  };

  const hintId = id + '-hint';
  const countId = id + '-count';
  const errorId = id + '-error';

  return (
    <div className="grid gap-1.5">
      <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
        <label htmlFor={id} className="text-sm font-semibold text-ink">
          {label}
        </label>
        <p id={countId} className="shrink-0 text-right text-sm leading-5 text-muted">
          {recipientCount} of {maxRecipients} added
        </p>
      </div>
      <div
        className={[
          'flex min-h-12 flex-wrap items-center gap-2 rounded-control border bg-surface px-3 py-2 focus-within:outline-2 focus-within:outline-offset-1 focus-within:outline-relay',
          visibleError ? 'border-berry' : 'border-line',
        ].join(' ')}
      >
        {emails.length > 0 && (
          <ul aria-label={'Selected ' + itemNamePlural} className="flex flex-wrap items-center gap-2">
            {emails.map((email) => (
              <li key={email} className="max-w-full">
                <span className="inline-flex max-w-full items-center gap-1 rounded-full border border-line bg-paper py-1 pl-3 pr-1.5 text-sm text-ink">
                  <span className="break-all">{email}</span>
                  <button
                    type="button"
                    aria-label={`Remove ${email}`}
                    onClick={() => removeAddress(email)}
                    className="grid h-7 w-7 shrink-0 place-items-center rounded-full text-muted hover:bg-surface hover:text-ink focus-visible:outline-2 focus-visible:outline-relay"
                  >
                    <span aria-hidden="true">×</span>
                  </button>
                </span>
              </li>
            ))}
          </ul>
        )}
        <input
          ref={inputRef}
          form={form}
          id={id}
          type="text"
          inputMode="email"
          autoComplete="email"
          value={inputValue}
          onChange={(event) => handleChange(event.target.value)}
          onKeyDown={handleKeyDown}
          onPaste={handlePaste}
          placeholder="name@example.com"
          aria-required={emails.length === 0}
          aria-invalid={Boolean(visibleError)}
          aria-describedby={[hintId, countId, visibleError ? errorId : ''].filter(Boolean).join(' ')}
          className="min-h-9 min-w-48 flex-1 border-0 bg-transparent px-2 py-1.5 text-base text-ink placeholder:text-muted/75 focus:outline-none"
        />
      </div>
      <p id={hintId} className="text-sm leading-5 text-muted">
        {hint}
      </p>
      {visibleError && (
        <p id={errorId} aria-live="polite" className="text-sm leading-5 text-berry">
          {visibleError}
        </p>
      )}
    </div>
  );
};

import { navigate } from './navigation';

const CONTINUATION_KEY = 'relayvault.emailChangeReauth';
const EMAIL_DRAFT_KEY = 'relayvault.emailChangeDraft';
const CONTINUATION_TTL_MS = 15 * 60 * 1000;

type EmailChangeContinuation = {
  accountId: string;
  email: string;
  expiresAt: number;
};

const isValidContinuation = (value: unknown): value is EmailChangeContinuation => {
  if (!value || typeof value !== 'object') return false;
  const continuation = value as Partial<EmailChangeContinuation>;
  return typeof continuation.accountId === 'string'
    && typeof continuation.email === 'string'
    && continuation.email.length <= 254
    && typeof continuation.expiresAt === 'number'
    && continuation.expiresAt > Date.now();
};

export const prepareEmailChangeReauth = (accountId: string, email: string) => {
  try {
    const continuation: EmailChangeContinuation = {
      accountId,
      email: email.trim(),
      expiresAt: Date.now() + CONTINUATION_TTL_MS,
    };
    window.sessionStorage.setItem(CONTINUATION_KEY, JSON.stringify(continuation));
  } catch {
    // Reauthentication remains available if the browser blocks session storage.
  }
};

export const continueAfterSignIn = (accountId: string) => {
  let destination = '/app';

  try {
    const rawContinuation = window.sessionStorage.getItem(CONTINUATION_KEY);
    if (!rawContinuation) {
      navigate(destination, true);
      return;
    }

    const continuation: unknown = JSON.parse(rawContinuation);
    if (!isValidContinuation(continuation)) {
      window.sessionStorage.removeItem(CONTINUATION_KEY);
    } else if (continuation.accountId === accountId) {
      window.sessionStorage.setItem(EMAIL_DRAFT_KEY, continuation.email);
      window.sessionStorage.removeItem(CONTINUATION_KEY);
      destination = '/app/account';
    }
  } catch {
    try {
      window.sessionStorage.removeItem(CONTINUATION_KEY);
    } catch {
      // Continue to the default destination if storage is unavailable.
    }
  }

  navigate(destination, true);
};

export const readEmailChangeDraft = () => {
  try {
    return window.sessionStorage.getItem(EMAIL_DRAFT_KEY) || '';
  } catch {
    return '';
  }
};

export const clearEmailChangeDraft = () => {
  try {
    window.sessionStorage.removeItem(EMAIL_DRAFT_KEY);
  } catch {
    // The draft is temporary and can remain until the tab closes if storage is unavailable.
  }
};

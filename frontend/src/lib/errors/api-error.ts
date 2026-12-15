import type { ApiErrorBody } from '../../types';

const safeMessages: Record<string, string> = {
  RATE_LIMITED: 'There have been too many attempts. Wait a little, then try again.',
  PAYLOAD_TOO_LARGE: 'This request is too large. Reduce its size and try again.',
  PROFILE_PICTURE_REQUIRED: 'Choose a photo before uploading.',
  PROFILE_PICTURE_INVALID: 'We couldn’t read this image. Choose a valid JPEG, PNG, or WebP image and try again.',
  PROFILE_PICTURE_DIMENSIONS: 'This image has too many pixels to process. Choose a lower-resolution image.',
  PROFILE_PICTURE_SIZE: 'This image is still too large after compression. Choose a smaller or simpler image.',
  HANDOFF_EDIT_CONFLICT: 'This handoff changed and can no longer be edited. Reload it to see its current state.',
  HANDOFF_SHARE_CONFLICT: 'This handoff changed and can no longer be shared. Reload it to see its current state.',
  HANDOFF_EXPIRED: 'This handoff has expired.',
  HANDOFF_SHARE_FAILED: 'RelayVault could not queue the handoff emails. Check the handoff status before trying again.',
  HANDOFF_UNAVAILABLE: 'This handoff is unavailable. It may have expired, been revoked, or already opened.',
  HANDOFF_DECRYPTION_FAILED: 'The instructions could not be opened. Contact the sender for help.',
  HANDOFF_ATTACHMENT_INVALID: 'Choose a PDF, PNG, or JPEG file up to 5 MB.',
  HANDOFF_ATTACHMENT_LIMIT: 'The packet has reached its attachment limit.',
  HANDOFF_ATTACHMENT_UNAVAILABLE: 'This file link has expired or is no longer available.',
  MFA_TOO_MANY_ATTEMPTS: 'There have been too many verification attempts. Try again later.',
  MFA_EXPIRED: 'This verification has expired. Restart the current step.',
  MFA_INVALID: 'Your information could not be verified. Check it and try again.',
  RECENT_AUTH_REQUIRED: 'Sign in again to confirm your identity, then try this action again.',
  EMAIL_CHANGE_PENDING: 'Confirm or cancel the email change already in progress before starting another.',
  EMAIL_CHANGE_CONFLICT: 'That email address is already in use by another RelayVault account.',
  EMAIL_CHANGE_SAME: 'That is already your current email address.',
  EMAIL_CHANGE_INVALID: 'This email change link is invalid, expired, or already used. Request a new link from your account settings.',
  MFA_PASSWORD_REQUIRED: 'Enter your current password to continue.',
};

export class ApiError extends Error {
  readonly status: number;
  readonly code: string;
  readonly requestId?: string;

  constructor(status: number, code: string, message: string, requestId?: string) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
    this.requestId = requestId;
  }
}

export const messageForError = (
  error: unknown,
  fallback = 'RelayVault could not complete that request. Try again shortly.',
) => error instanceof Error ? error.message : fallback;

export const withSafeMessage = (error: unknown, message: string) =>
  error instanceof ApiError
    ? new ApiError(error.status, error.code, message, error.requestId)
    : new Error(message);

export const normalizeApiError = (
  status: number,
  payload: unknown,
  requestIdHeader: string | null,
) => {
  const body = payload as ApiErrorBody;
  const error = body && typeof body === 'object' ? body.error : undefined;
  const code = typeof error?.code === 'string' ? error.code : 'REQUEST_FAILED';
  const requestId =
    (typeof error?.requestId === 'string' && error.requestId) ||
    requestIdHeader ||
    undefined;
  const message =
    safeMessages[code] ??
    (status === 401
      ? 'Your session needs attention. Sign in again to continue.'
      : status === 403
        ? 'This action is not available yet. Check your email or account access.'
        : status === 404
          ? 'We could not find that item.'
          : status === 429
            ? safeMessages.RATE_LIMITED
            : status >= 500
              ? 'RelayVault could not complete that request. Try again shortly.'
              : 'Check the information and try again.');
  return new ApiError(status, code, message, requestId);
};

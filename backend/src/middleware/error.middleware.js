import crypto from 'node:crypto';
import HttpError from '../utils/http-error.js';
import { logger } from '../utils/logger.js';
import { safeRequestPath } from '../utils/safe-request-path.js';

const serviceErrorResponses = Object.freeze({
  USERNAME_GENERATION_FAILED: [
    503,
    'USERNAME_GENERATION_FAILED',
    'Unable to create the account right now',
  ],
  EMAIL_DELIVERY_FAILED: [
    503,
    'EMAIL_DELIVERY_FAILED',
    'Unable to send the email right now',
  ],
  EMAIL_CHANGE_PENDING: [409, 'EMAIL_CHANGE_PENDING', 'An email change is already pending'],
  EMAIL_CHANGE_CONFLICT: [409, 'EMAIL_CHANGE_CONFLICT', 'That email address is already in use'],
  EMAIL_CHANGE_SAME: [400, 'EMAIL_CHANGE_SAME', 'This is already your current email address'],
  EMAIL_CHANGE_ACCOUNT_NOT_FOUND: [404, 'EMAIL_CHANGE_ACCOUNT_NOT_FOUND', 'Account not found'],
  SESSION_CREATION_FAILED: [
    503,
    'SESSION_CREATION_FAILED',
    'Unable to create a session right now',
  ],
  HANDOFF_INVALID_ID: [400, 'HANDOFF_INVALID_ID', 'Invalid handoff identifier'],
  HANDOFF_VALIDATION_FAILED: [
    400,
    'HANDOFF_VALIDATION_FAILED',
    'Invalid handoff data',
  ],
  HANDOFF_NOT_FOUND: [404, 'HANDOFF_NOT_FOUND', 'Handoff not found'],
  HANDOFF_EDIT_CONFLICT: [
    409,
    'HANDOFF_EDIT_CONFLICT',
    'Handoff cannot be edited in its current state',
  ],
  HANDOFF_SHARE_CONFLICT: [
    409,
    'HANDOFF_SHARE_CONFLICT',
    'Handoff cannot be shared in its current state',
  ],
  HANDOFF_EXPIRED: [409, 'HANDOFF_EXPIRED', 'Handoff has expired'],
  HANDOFF_SHARE_FAILED: [
    409,
    'HANDOFF_SHARE_FAILED',
    'Handoff could not be shared',
  ],
  HANDOFF_UNAVAILABLE: [
    410,
    'HANDOFF_UNAVAILABLE',
    'Invalid or unavailable handoff',
  ],
  HANDOFF_DECRYPTION_FAILED: [
    500,
    'HANDOFF_DECRYPTION_FAILED',
    'Handoff could not be opened',
  ],
  HANDOFF_SECTION_RECIPIENTS_REQUIRED: [400, 'HANDOFF_SECTION_RECIPIENTS_REQUIRED', 'Replace the packet sections when changing recipients'],
  HANDOFF_ATTACHMENT_INVALID: [400, 'HANDOFF_ATTACHMENT_INVALID', 'The file could not be accepted'],
  HANDOFF_ATTACHMENT_LIMIT: [409, 'HANDOFF_ATTACHMENT_LIMIT', 'The draft attachment limit has been reached'],
  HANDOFF_ATTACHMENT_UNAVAILABLE: [410, 'HANDOFF_ATTACHMENT_UNAVAILABLE', 'This attachment link has expired or is no longer available'],
  SAFETY_CHECK_IN_INVALID: [400, 'SAFETY_CHECK_IN_INVALID', 'Invalid check-in account'],
  SAFETY_CHECK_IN_VALIDATION_FAILED: [400, 'SAFETY_CHECK_IN_VALIDATION_FAILED', 'Invalid check-in settings'],
  SAFETY_CHECK_IN_NOT_FOUND: [404, 'SAFETY_CHECK_IN_NOT_FOUND', 'Check-in schedule not found'],
  SAFETY_CHECK_IN_NOT_ACTIVE: [409, 'SAFETY_CHECK_IN_NOT_ACTIVE', 'Your check-in schedule is not active'],
  SAFETY_CHECK_IN_CONFLICT: [409, 'SAFETY_CHECK_IN_CONFLICT', 'Check-in schedule cannot be changed in its current state'],
  SAFETY_CONTACT_VALIDATION_FAILED: [400, 'SAFETY_CONTACT_VALIDATION_FAILED', 'Invalid contact'],
  SAFETY_CONTACT_EXISTS: [409, 'SAFETY_CONTACT_EXISTS', 'This contact is already on your list'],
  SAFETY_CONTACT_ALREADY_CONFIRMED: [409, 'SAFETY_CONTACT_ALREADY_CONFIRMED', 'This contact is already confirmed'],
  SAFETY_CONTACT_LIMIT: [400, 'SAFETY_CONTACT_LIMIT', 'You can add up to 10 contacts'],
  SAFETY_CONTACT_NOT_FOUND: [404, 'SAFETY_CONTACT_NOT_FOUND', 'Contact not found'],
  SAFETY_CONTACT_CONFIRMATION_UNAVAILABLE: [410, 'SAFETY_CONTACT_CONFIRMATION_UNAVAILABLE', 'This confirmation link is invalid or has expired'],
  SAFETY_RELEASE_UNAVAILABLE: [410, 'SAFETY_RELEASE_UNAVAILABLE', 'This instructions link is invalid or expired'],
  SAFETY_ATTACHMENT_INVALID: [400, 'SAFETY_ATTACHMENT_INVALID', 'The file could not be accepted'],
  SAFETY_ATTACHMENT_LIMIT: [409, 'SAFETY_ATTACHMENT_LIMIT', 'The scheduled attachment limit has been reached'],
  SAFETY_ATTACHMENT_NOT_FOUND: [404, 'SAFETY_ATTACHMENT_NOT_FOUND', 'Attachment not found'],
  SAFETY_ATTACHMENT_UNAVAILABLE: [410, 'SAFETY_ATTACHMENT_UNAVAILABLE', 'This attachment is no longer available'],
});
const requestIdPattern = /^[A-Za-z0-9._-]{1,128}$/;
const getRequestId = (req) => {
  const supplied = req.requestId || req.get('x-request-id');
  const id =
    typeof supplied === 'string' && requestIdPattern.test(supplied)
      ? supplied
      : crypto.randomUUID();
  req.requestId = id;
  return id;
};
const requestId = (req, res, next) => {
  const id = getRequestId(req);
  res.set('X-Request-Id', id);
  next();
};
const normalizeStatus = (error) => {
  const status = Number(error.statusCode ?? error.status);
  return Number.isInteger(status) && status >= 400 && status <= 599
    ? status
    : 500;
};
const getValidationDetails = (error) =>
  error?.name === 'ValidationError'
    ? Object.entries(error.errors || {}).map(([path, detail]) => ({
        path,
        rule: detail?.kind || detail?.name || 'validation',
      }))
    : null;
const normalizeError = (error) => {
  if (error?.type === 'entity.too.large' || error?.status === 413)
    return [413, 'PAYLOAD_TOO_LARGE', 'Request body is too large'];
  if (error?.type === 'entity.parse.failed')
    return [400, 'INVALID_JSON', 'Request body contains invalid JSON'];
  if (error?.name === 'ValidationError')
    return [400, 'VALIDATION_ERROR', 'Invalid data'];
  if (error?.name === 'CastError')
    return [400, 'INVALID_RESOURCE_ID', 'Invalid resource ID'];
  if (error?.code === 11000)
    return [
      409,
      'DUPLICATE_RESOURCE',
      'A record with that value already exists',
    ];
  const mapped = serviceErrorResponses[error?.code];
  if (mapped) return mapped;
  const status = normalizeStatus(error);
  const operational = error?.isOperational === true;
  return [
    status,
    operational && typeof error.code === 'string'
      ? error.code
      : operational
        ? 'REQUEST_FAILED'
        : 'INTERNAL_SERVER_ERROR',
    operational && typeof error.message === 'string'
      ? error.message
      : 'Internal server error',
  ];
};
const notFound = (req, res, next) =>
  next(new HttpError('Route not found', 404));
const errorHandler = (error, req, res, next) => {
  if (res.headersSent) return next(error);
  const requestId = getRequestId(req);
  const path = safeRequestPath(req);
  const isShareValidationFailure =
    req.method === 'POST' &&
    /\/handoffs\/[^/]+\/share$/.test(path) &&
    error?.name === 'ValidationError';
  const [statusCode, code, message] = isShareValidationFailure
    ? [500, 'INTERNAL_SERVER_ERROR', 'Internal server error']
    : normalizeError(error);
  const operational = !isShareValidationFailure && (error?.isOperational === true || statusCode < 500);
  const validationErrors = getValidationDetails(error);
  res.set('X-Request-Id', requestId);
  logger.error('HTTP request failed', {
    requestId,
    method: req.method,
    path,
    statusCode,
    code,
    operational,
    ...(validationErrors ? { validationErrors } : operational ? {} : { error }),
  });
  return res.status(statusCode).json({
    error: {
      code,
      message:
        process.env.NODE_ENV === 'production' && !operational
          ? 'Internal server error'
          : message,
      requestId,
    },
  });
};
const sendErrorResponse = (req, res, statusCode, code, message) => {
  const id = req.requestId || getRequestId(req);
  res.set('X-Request-Id', id).status(statusCode).json({ error: { code, message, requestId: id } });
};
export { requestId, notFound, errorHandler, sendErrorResponse };

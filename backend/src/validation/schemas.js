import { z } from 'zod';
import HttpError from '../utils/http-error.js';

const username = z.string().trim().min(1).max(30).transform((value) => value.toLowerCase());
const email = z.string().trim().max(254).email().transform((value) => value.toLowerCase());
// bcrypt truncates inputs after 72 bytes; reject longer UTF-8 values rather than
// silently authenticating two different passwords as the same password.
const password = z.string().min(6).refine((value) => Buffer.byteLength(value, 'utf8') <= 72, {
  message: 'Password must be at most 72 bytes',
});
const mfaCode = z.string().regex(/^\d{6}$/);
const token = z.string().min(1).max(256);
const objectOptions = { error: () => 'A JSON object body is required' };

export const schemas = {
  register: z.object({ username: username.optional(), email, password }).strict(),
  login: z.object({ email, password }).strict(),
  forgotPassword: z.object({ email }).strict(),
  resetPassword: z.object({ token, newPassword: password }).strict(),
  changePassword: z.object({ currentPassword: password, newPassword: password }).strict(),
  currentPassword: z.object({ currentPassword: password }).strict(),
  mfaCode: z.object({ code: mfaCode }).strict(),
  mfaVerify: z.object({
    challenge: z.string().min(1).max(256),
    code: mfaCode.optional(),
    recoveryCode: z.string().min(1).max(128).optional(),
  }).strict().refine((value) => Boolean(value.code) !== Boolean(value.recoveryCode), {
    message: 'Provide either code or recoveryCode',
  }),
  recoveryCode: z.object({
    code: mfaCode.optional(),
    recoveryCode: z.string().min(1).max(128).optional(),
  }).strict().refine((value) => Boolean(value.code) !== Boolean(value.recoveryCode), {
    message: 'Provide either code or recoveryCode',
  }),
  disableMfa: z.object({ currentPassword: password.optional(), code: mfaCode.optional() }).strict(),
  createHandoff: z.object({
    title: z.string().trim().min(1).max(120),
    instructions: z.string().trim().min(1).max(20_000),
    recipientEmails: z.array(email).min(1).max(50).optional(),
    recipientEmail: email.optional(),
    expiresAt: z.coerce.date(),
  }).strict().refine((value) => Boolean(value.recipientEmails || value.recipientEmail), {
    message: 'At least one recipient email is required', path: ['recipientEmails'],
  }).refine((value) => !(value.recipientEmails && value.recipientEmail), {
    message: 'Use recipientEmails instead of recipientEmail', path: ['recipientEmails'],
  }),
  updateHandoff: z.object({
    title: z.string().trim().min(1).max(120).optional(),
    instructions: z.string().trim().min(1).max(20_000).optional(),
    recipientEmails: z.array(email).min(1).max(50).optional(),
    recipientEmail: email.optional(),
    expiresAt: z.coerce.date().optional(),
  }).strict()
    .refine((value) => Object.keys(value).length > 0, { message: 'No editable fields were provided' })
    .refine((value) => !(value.recipientEmails && value.recipientEmail), {
      message: 'Use recipientEmails instead of recipientEmail', path: ['recipientEmails'],
    }),
};

export const parseBody = (req, schema) => {
  const result = schema.safeParse(req.body);
  if (result.success) return result.data;
  const issue = result.error.issues[0];
  const field = issue.path.length ? `${String(issue.path[0])} ` : '';
  throw new HttpError(`${field}${issue.message}`, 400);
};

export const parseQueryToken = (value) => {
  const result = token.safeParse(value);
  if (result.success) return result.data;
  throw new HttpError('Token has an invalid length', 400);
};

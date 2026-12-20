import { z } from 'zod';
import HttpError from '../utils/http-error.js';

const name = z.string().trim().min(1).max(80);
const email = z.string().trim().max(254).email().transform((value) => value.toLowerCase());
// bcrypt truncates inputs after 72 bytes; reject longer UTF-8 values rather than
// silently authenticating two different passwords as the same password.
const password = z.string().min(6).refine((value) => Buffer.byteLength(value, 'utf8') <= 72, {
  message: 'Password must be at most 72 bytes',
});
const mfaCode = z.string().regex(/^\d{6}$/);
const token = z.string().min(1).max(256);
const objectOptions = { error: () => 'A JSON object body is required' };
const emergencySection = z.object({
  category: z.enum(['medications', 'allergies', 'pet-care', 'home-access', 'contacts', 'care-notes', 'other']),
  title: z.string().trim().min(1).max(80),
  content: z.string().trim().min(1).max(5_000),
  recipientEmails: z.array(email).min(1).max(50),
}).strict();

export const schemas = {
  register: z.object({ name: name.optional(), email, password }).strict(),
  login: z.object({ email, password }).strict(),
  googleLoginExchange: z.object({
    code: z.string().regex(/^[A-Za-z0-9_-]{43}$/),
  }).strict(),
  verifyEmail: z.object({ token }).strict(),
  updateProfile: z.object({ name: z.string().trim().max(80) }).strict(),
  requestEmailChange: z.object({ newEmail: email }).strict(),
  confirmEmailChange: z.object({ token }).strict(),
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
  disableMfa: z.object({ currentPassword: password.optional(), code: mfaCode }).strict(),
  createHandoff: z.object({
    title: z.string().trim().min(1).max(120),
    instructions: z.string().trim().min(1).max(20_000).optional(),
    sections: z.array(emergencySection).min(1).max(12).optional(),
    recipientEmails: z.array(email).min(1).max(50).optional(),
    recipientEmail: email.optional(),
    maxOpenCount: z.number().int().min(1).max(50).optional(),
    expiresAt: z.coerce.date(),
  }).strict().refine((value) => Boolean(value.recipientEmails || value.recipientEmail), {
    message: 'At least one recipient email is required', path: ['recipientEmails'],
  }).refine((value) => !(value.recipientEmails && value.recipientEmail), {
    message: 'Use recipientEmails instead of recipientEmail', path: ['recipientEmails'],
  }).refine((value) => Boolean(value.instructions) !== Boolean(value.sections?.length), {
    message: 'Provide either shared instructions or recipient-specific sections', path: ['sections'],
  }),
  updateHandoff: z.object({
    title: z.string().trim().min(1).max(120).optional(),
    instructions: z.string().trim().min(1).max(20_000).optional(),
    sections: z.array(emergencySection).min(1).max(12).optional(),
    recipientEmails: z.array(email).min(1).max(50).optional(),
    recipientEmail: email.optional(),
    maxOpenCount: z.number().int().min(1).max(50).optional(),
    expiresAt: z.coerce.date().optional(),
  }).strict()
    .refine((value) => Object.keys(value).length > 0, { message: 'No editable fields were provided' })
    .refine((value) => !(value.recipientEmails && value.recipientEmail), {
      message: 'Use recipientEmails instead of recipientEmail', path: ['recipientEmails'],
    })
    .refine((value) => !(value.instructions && value.sections), {
      message: 'Replace either shared instructions or packet sections, not both', path: ['sections'],
    }),
  updateSafetyCheckIn: z.object({
    cadence: z.enum(['daily', 'weekly']),
    dayOfWeek: z.number().int().min(0).max(6).nullable().optional(),
    checkInTime: z.string().regex(/^(?:[01]\d|2[0-3]):[0-5]\d$/),
    timeZone: z.string().trim().min(1).max(64),
    gracePeriodHours: z.number().int().min(1).max(168),
    reminderIntervalHours: z.number().int().min(1).max(24),
    instructionsTitle: z.string().trim().min(1).max(120),
    instructions: z.string().trim().min(1).max(20_000),
  }).strict().refine((value) => value.cadence !== 'weekly' || Number.isInteger(value.dayOfWeek), {
    message: 'Choose a day of the week', path: ['dayOfWeek'],
  }),
  deleteMatchingInstructions: z.object({
    handoffIds: z.array(z.string().regex(/^[a-f0-9]{24}$/i)).transform((ids) => [...new Set(ids.map((id) => id.toLowerCase()))]),
    scheduledInstructionId: z.string().regex(/^[a-f0-9]{24}$/i).nullable(),
  }).strict().refine((value) => value.handoffIds.length > 0 || value.scheduledInstructionId !== null, {
    message: 'Select at least one matching instruction',
  }),
  addSafetyContact: z.object({ email }).strict(),
  confirmSafetyContact: z.object({ token: z.string().min(40).max(256) }).strict(),
  snoozeSafetyCheckIn: z.object({ hours: z.number().int().min(1).max(72) }).strict(),
  pauseSafetyCheckIn: z.object({ resumeAt: z.coerce.date().nullable().optional() }).strict(),
  redeemSafetyRelease: z.object({ token: z.string().min(40).max(256) }).strict(),
};

export const parseBody = (req, schema) => {
  const result = schema.safeParse(req.body);
  if (result.success) return result.data;
  const issue = result.error.issues[0];
  const field = issue.path.length ? `${String(issue.path[0])} ` : '';
  throw new HttpError(`${field}${issue.message}`, 400);
};

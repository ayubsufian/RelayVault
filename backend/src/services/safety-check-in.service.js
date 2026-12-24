import crypto from 'node:crypto';
import mongoose from 'mongoose';
import { SafetyCheckIn } from '../models/safety-check-in.model.js';
import { SafetyReleaseToken } from '../models/safety-release-token.model.js';
import { EmailOutbox } from '../models/email-outbox.model.js';
import { User } from '../models/user.model.js';
import {
  encryptHandoff,
  decryptHandoff,
  decryptScopedBytes,
  decryptScopedSecret,
  encryptScopedBytes,
  encryptScopedSecret,
  safetyAttachmentUploadFingerprint,
} from '../utils/secret-crypto.js';
import { hashToken } from '../utils/token.js';
import { env } from '../config/env.js';
import ServiceError from '../utils/service-error.js';
import { logger } from '../utils/logger.js';
import { recordAuditEvent } from './audit.service.js';
import { enqueueSafetyCheckInEmail } from './email-outbox.service.js';
import { SafetyCheckInAttachment } from '../models/safety-check-in-attachment.model.js';
import { inspectAttachment, MAX_ATTACHMENTS, MAX_TOTAL_ATTACHMENT_BYTES } from '../utils/attachment.js';

const RELEASE_LINK_LIFETIME_MS = 72 * 60 * 60 * 1000;
const CONTACT_CONFIRMATION_LIFETIME_MS = 24 * 60 * 60 * 1000;
const MAX_CONTACTS = 10;
const attachmentContext = (checkInId, attachmentId, field) =>
  'safety-check-in:' + checkInId + ':attachment:' + attachmentId + ':' + field;

const validOwner = (ownerId) => {
  if (!mongoose.isObjectIdOrHexString(ownerId)) throw new ServiceError('Invalid account', 'SAFETY_CHECK_IN_INVALID');
};

const publicCheckIn = (checkIn) => checkIn ? ({
  id: checkIn._id.toString(),
  cadence: checkIn.cadence,
  dayOfWeek: checkIn.dayOfWeek ?? null,
  checkInTime: checkIn.checkInTime,
  timeZone: checkIn.timeZone,
  gracePeriodHours: checkIn.gracePeriodHours,
  reminderIntervalHours: checkIn.reminderIntervalHours,
  instructionsTitle: checkIn.instructionsTitle,
  instructions: checkIn.instructions ?? (checkIn.instructionsEncrypted ? decryptHandoff(checkIn.instructionsEncrypted) : ''),
  attachmentCount: checkIn.attachmentCount || 0,
  attachmentBytes: checkIn.attachmentBytes || 0,
  contacts: (checkIn.contacts || []).map((contact) => ({
    id: contact._id.toString(),
    email: contact.email,
    confirmedAt: contact.confirmedAt ?? null,
    createdAt: contact.createdAt,
  })),
  status: checkIn.status,
  nextCheckInAt: checkIn.nextCheckInAt ?? null,
  graceEndsAt: checkIn.graceEndsAt ?? null,
  nextReminderAt: checkIn.nextReminderAt ?? null,
  reminderCount: checkIn.reminderCount,
  lastCheckedInAt: checkIn.lastCheckedInAt ?? null,
  pausedAt: checkIn.pausedAt ?? null,
  resumeAt: checkIn.resumeAt ?? null,
  releasedAt: checkIn.releasedAt ?? null,
  releaseLinksExpireAt: checkIn.status === 'released' && checkIn.releasedAt
    ? new Date(checkIn.releasedAt.getTime() + RELEASE_LINK_LIFETIME_MS)
    : null,
  createdAt: checkIn.createdAt,
  updatedAt: checkIn.updatedAt,
}) : null;

const getSafetyAttachmentSummaries = async (checkInId) => {
  const attachments = await SafetyCheckInAttachment.find({ checkInId }).sort({ createdAt: 1 }).lean();
  return attachments.map((attachment) => {
    const metadata = JSON.parse(decryptScopedSecret(
      attachment.metadataEncrypted,
      attachmentContext(checkInId.toString(), attachment._id.toString(), 'metadata'),
    ));
    return { id: attachment._id.toString(), name: metadata.name, contentType: metadata.contentType, size: attachment.size };
  });
};

const publicCheckInWithAttachments = async (checkIn) => checkIn
  ? { ...publicCheckIn(checkIn), attachments: await getSafetyAttachmentSummaries(checkIn._id) }
  : null;

const getLocalParts = (date, timeZone) => {
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone,
    year: 'numeric', month: '2-digit', day: '2-digit',
    hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23',
  }).formatToParts(date);
  return Object.fromEntries(parts.filter(({ type }) => type !== 'literal').map(({ type, value }) => [type, Number(value)]));
};

const localDateTimeToUtc = (year, month, day, hour, minute, timeZone) => {
  const target = Date.UTC(year, month - 1, day, hour, minute, 0);
  let candidate = target;
  for (let attempt = 0; attempt < 4; attempt += 1) {
    const local = getLocalParts(new Date(candidate), timeZone);
    const observed = Date.UTC(local.year, local.month - 1, local.day, local.hour, local.minute, local.second);
    const correction = target - observed;
    if (correction === 0) break;
    candidate += correction;
  }
  return new Date(candidate);
};

const nextScheduledAt = (now, { cadence, dayOfWeek, checkInTime, timeZone }) => {
  const [hour, minute] = checkInTime.split(':').map(Number);
  const local = getLocalParts(now, timeZone);
  const localDate = new Date(Date.UTC(local.year, local.month - 1, local.day));
  const targetDay = cadence === 'weekly'
    ? (Number(dayOfWeek) + 7 - localDate.getUTCDay()) % 7
    : 0;
  let candidateDate = new Date(localDate.getTime() + targetDay * 24 * 60 * 60 * 1000);
  let candidate = localDateTimeToUtc(
    candidateDate.getUTCFullYear(), candidateDate.getUTCMonth() + 1, candidateDate.getUTCDate(), hour, minute, timeZone,
  );
  if (candidate <= now) {
    const addDays = cadence === 'weekly' ? 7 : 1;
    candidateDate = new Date(candidateDate.getTime() + addDays * 24 * 60 * 60 * 1000);
    candidate = localDateTimeToUtc(
      candidateDate.getUTCFullYear(), candidateDate.getUTCMonth() + 1, candidateDate.getUTCDate(), hour, minute, timeZone,
    );
  }
  return candidate;
};

const nextAfterCheckIn = (now, schedule) => {
  const next = nextScheduledAt(now, schedule);
  const today = getLocalParts(now, schedule.timeZone);
  const nextLocal = getLocalParts(next, schedule.timeZone);
  const sameLocalDay = today.year === nextLocal.year && today.month === nextLocal.month && today.day === nextLocal.day;
  return sameLocalDay ? nextScheduledAt(next, schedule) : next;
};

const assertTimeZone = (timeZone) => {
  try { new Intl.DateTimeFormat('en-US', { timeZone }).format(); }
  catch { throw new ServiceError('Choose a valid time zone', 'SAFETY_CHECK_IN_VALIDATION_FAILED'); }
};

const createSession = () => mongoose.startSession();
const auditSafety = (action, actorId = null, dbSession = null) => recordAuditEvent({
  actorId,
  action,
  requestId: `safety-${crypto.randomUUID()}`,
  metadata: { method: 'SYSTEM', path: 'safety-check-ins' },
  dbSession,
});

const cancelPendingContactEmails = async (checkInId, dbSession, { email, types }) => {
  const filter = {
    aggregateType: 'safety-check-in',
    aggregateId: checkInId,
    type: { $in: types },
    status: 'pending',
  };
  if (email) filter.recipientEmail = email;
  await EmailOutbox.updateMany(filter, {
    $set: { status: 'cancelled', completedAt: new Date(), lockedAt: null },
  }, { session: dbSession });
};

const listSafetyCheckInService = async (ownerId) => {
  validOwner(ownerId);
  const checkIn = await SafetyCheckIn.findOne({ ownerId }).select('+instructionsEncrypted').lean();
  return publicCheckInWithAttachments(checkIn);
};

const updateSafetyCheckInService = async (ownerId, config) => {
  validOwner(ownerId);
  assertTimeZone(config.timeZone);
  const now = new Date();
  const session = await createSession();
  let updated;
  try {
    await session.withTransaction(async () => {
      const checkIn = await SafetyCheckIn.findOne({ ownerId }).select('+instructionsEncrypted').session(session);
      const priorStatus = checkIn?.status;
      const priorCycleId = checkIn?.releaseCycleId || 'current';
      const confirmedContacts = checkIn?.contacts.filter((contact) => contact.confirmedAt).length || 0;
      const wasPaused = priorStatus === 'paused';
      if (checkIn) {
        checkIn.cadence = config.cadence;
        checkIn.dayOfWeek = config.cadence === 'weekly' ? config.dayOfWeek : null;
        checkIn.checkInTime = config.checkInTime;
        checkIn.timeZone = config.timeZone;
        checkIn.gracePeriodHours = config.gracePeriodHours;
        checkIn.reminderIntervalHours = config.reminderIntervalHours;
        checkIn.instructionsTitle = config.instructionsTitle;
        checkIn.instructionsEncrypted = encryptHandoff(config.instructions);
        checkIn.graceEndsAt = null;
        checkIn.nextReminderAt = null;
        checkIn.reminderCount = 0;
        checkIn.releasedAt = null;
        checkIn.releaseCycleId = null;
        if (wasPaused) {
          checkIn.status = 'paused';
          checkIn.nextCheckInAt = null;
        } else if (confirmedContacts > 0) {
          checkIn.status = 'active';
          checkIn.nextCheckInAt = nextScheduledAt(now, config);
        } else {
          checkIn.status = 'setup';
          checkIn.nextCheckInAt = null;
        }
        await checkIn.save({ session });
        await auditSafety('safety-check-in.updated', ownerId, session);
        if (priorStatus === 'released') {
          await SafetyReleaseToken.updateMany({ checkInId: checkIn._id, revokedAt: null }, { $set: { revokedAt: now } }, { session });
          await cancelPendingContactEmails(checkIn._id, session, { types: ['safety-contact-alert'] });
          await enqueueResolvedEmails(checkIn, session, 'config-updated', priorCycleId);
        }
        updated = checkIn;
      } else {
        [updated] = await SafetyCheckIn.create([{
          ownerId,
          cadence: config.cadence,
          dayOfWeek: config.cadence === 'weekly' ? config.dayOfWeek : null,
          checkInTime: config.checkInTime,
          timeZone: config.timeZone,
          gracePeriodHours: config.gracePeriodHours,
          reminderIntervalHours: config.reminderIntervalHours,
          instructionsTitle: config.instructionsTitle,
          instructionsEncrypted: encryptHandoff(config.instructions),
          status: 'setup',
        }], { session });
        await auditSafety('safety-check-in.created', ownerId, session);
      }
    });
  } finally { await session.endSession(); }
  return publicCheckInWithAttachments(updated);
};

const addSafetyContactService = async (ownerId, email) => {
  validOwner(ownerId);
  const normalizedEmail = email.trim().toLowerCase();
  const owner = await User.findById(ownerId).select('email').lean();
  if (owner?.email?.toLowerCase() === normalizedEmail) {
    throw new ServiceError('Use a different email address from your account', 'SAFETY_CONTACT_VALIDATION_FAILED');
  }
  const rawToken = crypto.randomBytes(32).toString('base64url');
  const tokenHash = hashToken(rawToken);
  const session = await createSession();
  let result;
  try {
    await session.withTransaction(async () => {
      const checkIn = await SafetyCheckIn.findOne({ ownerId }).select('+instructionsEncrypted').session(session);
      if (!checkIn) throw new ServiceError('Save your check-in schedule first', 'SAFETY_CHECK_IN_NOT_FOUND');
      if (checkIn.contacts.some((contact) => contact.email.toLowerCase() === normalizedEmail)) {
        throw new ServiceError('This contact is already on your list', 'SAFETY_CONTACT_EXISTS');
      }
      if (checkIn.contacts.length >= MAX_CONTACTS) throw new ServiceError('You can add up to 10 contacts', 'SAFETY_CONTACT_LIMIT');
      checkIn.contacts.push({
        email: normalizedEmail,
        confirmationTokenHash: tokenHash,
        confirmationExpiresAt: new Date(Date.now() + CONTACT_CONFIRMATION_LIFETIME_MS),
      });
      const contact = checkIn.contacts[checkIn.contacts.length - 1];
      await checkIn.save({ session });
      await enqueueSafetyCheckInEmail({
        checkInId: checkIn._id,
        recipientEmail: normalizedEmail,
        type: 'safety-contact-confirmation',
        payload: { confirmationUrl: `${env.clientUrl}/check-in/confirm?token=${encodeURIComponent(rawToken)}` },
        idempotencyKey: `safety-contact-confirm:${checkIn._id}:${contact._id}:${tokenHash}`,
        dbSession: session,
      });
      await auditSafety('safety-contact.added', ownerId, session);
      result = { checkIn, contact };
    });
  } finally { await session.endSession(); }
  return publicCheckInWithAttachments(result.checkIn);
};

const confirmSafetyContactService = async (rawToken) => {
  const now = new Date();
  const tokenHash = hashToken(rawToken);
  const session = await createSession();
  try {
    await session.withTransaction(async () => {
      const checkIn = await SafetyCheckIn.findOne({
        contacts: { $elemMatch: { confirmationTokenHash: tokenHash, confirmationExpiresAt: { $gt: now }, confirmedAt: null } },
      }).select('+contacts.confirmationTokenHash +contacts.confirmationExpiresAt').session(session);
      if (!checkIn) throw new ServiceError('This confirmation link is invalid or has expired', 'SAFETY_CONTACT_CONFIRMATION_UNAVAILABLE');
      const contact = checkIn.contacts.find((item) => item.confirmationTokenHash === tokenHash);
      if (!contact) throw new ServiceError('This confirmation link is invalid or has expired', 'SAFETY_CONTACT_CONFIRMATION_UNAVAILABLE');
      await cancelPendingContactEmails(checkIn._id, session, { email: contact.email, types: ['safety-contact-confirmation'] });
      contact.confirmedAt = now;
      contact.confirmationTokenHash = null;
      contact.confirmationExpiresAt = null;
      if (checkIn.status === 'setup') {
        checkIn.status = 'active';
        checkIn.nextCheckInAt = nextScheduledAt(now, checkIn);
      }
      await checkIn.save({ session });
      await auditSafety('safety-contact.confirmed', null, session);
    });
  } finally { await session.endSession(); }
  return { confirmed: true };
};

const resendSafetyContactConfirmationService = async (ownerId, contactId) => {
  validOwner(ownerId);
  if (!mongoose.isObjectIdOrHexString(contactId)) throw new ServiceError('Contact not found', 'SAFETY_CONTACT_NOT_FOUND');
  const rawToken = crypto.randomBytes(32).toString('base64url');
  const tokenHash = hashToken(rawToken);
  const session = await createSession();
  let checkIn;
  try {
    await session.withTransaction(async () => {
      checkIn = await SafetyCheckIn.findOne({ ownerId }).select('+instructionsEncrypted').session(session);
      if (!checkIn) throw new ServiceError('Check-in not found', 'SAFETY_CHECK_IN_NOT_FOUND');
      const contact = checkIn.contacts.id(contactId);
      if (!contact) throw new ServiceError('Contact not found', 'SAFETY_CONTACT_NOT_FOUND');
      if (contact.confirmedAt) throw new ServiceError('This contact is already confirmed', 'SAFETY_CONTACT_ALREADY_CONFIRMED');
      await cancelPendingContactEmails(checkIn._id, session, { email: contact.email, types: ['safety-contact-confirmation'] });
      contact.confirmationTokenHash = tokenHash;
      contact.confirmationExpiresAt = new Date(Date.now() + CONTACT_CONFIRMATION_LIFETIME_MS);
      await checkIn.save({ session });
      await enqueueSafetyCheckInEmail({
        checkInId: checkIn._id,
        recipientEmail: contact.email,
        type: 'safety-contact-confirmation',
        payload: { confirmationUrl: `${env.clientUrl}/check-in/confirm?token=${encodeURIComponent(rawToken)}` },
        idempotencyKey: `safety-contact-confirm:${checkIn._id}:${contact._id}:${tokenHash}`,
        dbSession: session,
      });
      await auditSafety('safety-contact.confirmation-resent', ownerId, session);
    });
  } finally { await session.endSession(); }
  return publicCheckInWithAttachments(checkIn);
};

const removeSafetyContactService = async (ownerId, contactId) => {
  validOwner(ownerId);
  if (!mongoose.isObjectIdOrHexString(contactId)) throw new ServiceError('Contact not found', 'SAFETY_CONTACT_NOT_FOUND');
  const session = await createSession();
  let updated;
  try {
    await session.withTransaction(async () => {
      const checkIn = await SafetyCheckIn.findOne({ ownerId }).select('+instructionsEncrypted').session(session);
      if (!checkIn) throw new ServiceError('Check-in not found', 'SAFETY_CHECK_IN_NOT_FOUND');
      const contact = checkIn.contacts.id(contactId);
      if (!contact) throw new ServiceError('Contact not found', 'SAFETY_CONTACT_NOT_FOUND');
      const wasConfirmed = Boolean(contact.confirmedAt);
      await cancelPendingContactEmails(checkIn._id, session, {
        email: contact.email,
        types: ['safety-contact-confirmation', 'safety-contact-alert'],
      });
      checkIn.contacts.pull(contactId);
      if (wasConfirmed) await SafetyReleaseToken.updateMany({ checkInId: checkIn._id, contactId, revokedAt: null }, { $set: { revokedAt: new Date() } }, { session });
      if (wasConfirmed && !checkIn.contacts.some((item) => item.confirmedAt) && checkIn.status !== 'paused') {
        checkIn.status = 'setup';
        checkIn.nextCheckInAt = null;
        checkIn.graceEndsAt = null;
        checkIn.nextReminderAt = null;
        checkIn.reminderCount = 0;
        checkIn.releasedAt = null;
        checkIn.releaseCycleId = null;
      }
      await checkIn.save({ session });
      await auditSafety('safety-contact.removed', ownerId, session);
      updated = checkIn;
    });
  } finally { await session.endSession(); }
  return publicCheckInWithAttachments(updated);
};

const enqueueResolvedEmails = async (checkIn, session, reason, cycleId = 'current') => {
  const owner = await User.findById(checkIn.ownerId).select('name').session(session).lean();
  for (const [index, contact] of checkIn.contacts.entries()) {
    if (!contact.confirmedAt) continue;
    await enqueueSafetyCheckInEmail({
      checkInId: checkIn._id,
      recipientEmail: contact.email,
      type: 'safety-contact-resolved',
      payload: { ownerName: owner?.name || null },
      idempotencyKey: `safety-resolved:${checkIn._id}:${cycleId}:${reason}:${index}`,
      dbSession: session,
    });
  }
};

const revokeReleaseAfterContentChange = async (checkIn, session, now, reason) => {
  if (checkIn.status !== 'released') return false;
  const priorCycleId = checkIn.releaseCycleId || 'current';
  await SafetyReleaseToken.updateMany({ checkInId: checkIn._id, revokedAt: null }, { $set: { revokedAt: now } }, { session });
  await cancelPendingContactEmails(checkIn._id, session, { types: ['safety-contact-alert'] });
  checkIn.status = 'active';
  checkIn.nextCheckInAt = nextScheduledAt(now, checkIn);
  checkIn.graceEndsAt = null;
  checkIn.nextReminderAt = null;
  checkIn.reminderCount = 0;
  checkIn.releasedAt = null;
  checkIn.releaseCycleId = null;
  await checkIn.save({ session });
  await enqueueResolvedEmails(checkIn, session, reason, priorCycleId);
  return true;
};

const transitionToNextCheckIn = async (checkIn, session, now, { checkedIn, snoozeHours } = {}) => {
  const wasReleased = checkIn.status === 'released';
  const priorCycleId = checkIn.releaseCycleId || 'current';
  if (wasReleased) await cancelPendingContactEmails(checkIn._id, session, { types: ['safety-contact-alert'] });
  await SafetyReleaseToken.updateMany({ checkInId: checkIn._id, revokedAt: null }, { $set: { revokedAt: now } }, { session });
  checkIn.status = 'active';
  checkIn.nextCheckInAt = snoozeHours
    ? new Date(now.getTime() + snoozeHours * 60 * 60 * 1000)
    : nextAfterCheckIn(now, checkIn);
  checkIn.graceEndsAt = null;
  checkIn.nextReminderAt = null;
  checkIn.reminderCount = 0;
  checkIn.releasedAt = null;
  checkIn.releaseCycleId = null;
  if (checkedIn) checkIn.lastCheckedInAt = now;
  await checkIn.save({ session });
  await auditSafety(checkedIn ? 'safety-check-in.confirmed' : 'safety-check-in.snoozed', checkIn.ownerId, session);
  if (wasReleased) await enqueueResolvedEmails(checkIn, session, checkedIn ? 'checked-in' : 'schedule-paused', priorCycleId);
  return checkIn;
};

const markSafetyCheckInOkService = async (ownerId) => {
  validOwner(ownerId);
  const session = await createSession();
  let updated;
  const now = new Date();
  try {
    await session.withTransaction(async () => {
      const checkIn = await SafetyCheckIn.findOne({ ownerId }).select('+instructionsEncrypted').session(session);
      if (!checkIn || ['setup', 'paused'].includes(checkIn.status)) throw new ServiceError('Your check-in schedule is not active', 'SAFETY_CHECK_IN_NOT_ACTIVE');
      updated = await transitionToNextCheckIn(checkIn, session, now, { checkedIn: true });
    });
  } finally { await session.endSession(); }
  return publicCheckInWithAttachments(updated);
};

const snoozeSafetyCheckInService = async (ownerId, hours) => {
  validOwner(ownerId);
  const session = await createSession();
  let updated;
  const now = new Date();
  try {
    await session.withTransaction(async () => {
      const checkIn = await SafetyCheckIn.findOne({ ownerId }).select('+instructionsEncrypted').session(session);
      if (!checkIn || ['setup', 'paused'].includes(checkIn.status)) throw new ServiceError('Your check-in schedule is not active', 'SAFETY_CHECK_IN_NOT_ACTIVE');
      updated = await transitionToNextCheckIn(checkIn, session, now, { snoozeHours: hours });
    });
  } finally { await session.endSession(); }
  return publicCheckInWithAttachments(updated);
};

const pauseSafetyCheckInService = async (ownerId, resumeAt = null) => {
  validOwner(ownerId);
  const now = new Date();
  if (resumeAt && (resumeAt <= now || resumeAt.getTime() > now.getTime() + 365 * 24 * 60 * 60 * 1000)) {
    throw new ServiceError('Choose a return date within the next year', 'SAFETY_CHECK_IN_VALIDATION_FAILED');
  }
  const session = await createSession();
  let updated;
  try {
    await session.withTransaction(async () => {
      const checkIn = await SafetyCheckIn.findOne({ ownerId }).select('+instructionsEncrypted').session(session);
      if (!checkIn) throw new ServiceError('Check-in not found', 'SAFETY_CHECK_IN_NOT_FOUND');
      if (checkIn.status === 'paused') throw new ServiceError('Your check-ins are already paused', 'SAFETY_CHECK_IN_CONFLICT');
      const wasReleased = checkIn.status === 'released';
      const priorCycleId = checkIn.releaseCycleId || 'current';
      if (wasReleased) await cancelPendingContactEmails(checkIn._id, session, { types: ['safety-contact-alert'] });
      await SafetyReleaseToken.updateMany({ checkInId: checkIn._id, revokedAt: null }, { $set: { revokedAt: now } }, { session });
      checkIn.status = 'paused';
      checkIn.pausedAt = now;
      checkIn.resumeAt = resumeAt;
      checkIn.nextCheckInAt = null;
      checkIn.graceEndsAt = null;
      checkIn.nextReminderAt = null;
      checkIn.reminderCount = 0;
      checkIn.releasedAt = null;
      checkIn.releaseCycleId = null;
      await checkIn.save({ session });
      await auditSafety('safety-check-in.paused', ownerId, session);
      if (wasReleased) await enqueueResolvedEmails(checkIn, session, 'schedule-paused', priorCycleId);
      updated = checkIn;
    });
  } finally { await session.endSession(); }
  return publicCheckInWithAttachments(updated);
};

const resumeSafetyCheckInService = async (ownerId) => {
  validOwner(ownerId);
  const now = new Date();
  const session = await createSession();
  let updated;
  try {
    await session.withTransaction(async () => {
      const checkIn = await SafetyCheckIn.findOne({ ownerId }).select('+instructionsEncrypted').session(session);
      if (!checkIn || checkIn.status !== 'paused') throw new ServiceError('Your check-ins are not paused', 'SAFETY_CHECK_IN_CONFLICT');
      if (!checkIn.contacts.some((contact) => contact.confirmedAt)) {
        checkIn.status = 'setup';
        checkIn.nextCheckInAt = null;
      } else {
        checkIn.status = 'active';
        checkIn.nextCheckInAt = nextScheduledAt(now, checkIn);
      }
      checkIn.pausedAt = null;
      checkIn.resumeAt = null;
      await checkIn.save({ session });
      await auditSafety('safety-check-in.resumed', ownerId, session);
      updated = checkIn;
    });
  } finally { await session.endSession(); }
  return publicCheckInWithAttachments(updated);
};

const enterGracePeriod = async (id, now) => {
  const session = await createSession();
  try {
    await session.withTransaction(async () => {
      const checkIn = await SafetyCheckIn.findOne({ _id: id, status: 'active', nextCheckInAt: { $lte: now } }).session(session);
      if (!checkIn) return;
      const dueAt = checkIn.nextCheckInAt;
      const graceEndsAt = new Date(dueAt.getTime() + checkIn.gracePeriodHours * 60 * 60 * 1000);
      checkIn.status = 'grace';
      checkIn.graceEndsAt = graceEndsAt;
      checkIn.nextReminderAt = new Date(now.getTime() + checkIn.reminderIntervalHours * 60 * 60 * 1000);
      checkIn.reminderCount = 1;
      await checkIn.save({ session });
      const owner = await User.findById(checkIn.ownerId).select('email').session(session).lean();
      if (owner?.email) await enqueueSafetyCheckInEmail({
        checkInId: checkIn._id,
        recipientEmail: owner.email,
        type: 'safety-check-in-reminder',
        payload: { checkInUrl: `${env.clientUrl}/app/check-ins`, graceEndsAt, timeZone: checkIn.timeZone, reminderNumber: 1 },
        idempotencyKey: `safety-reminder:${checkIn._id}:${dueAt.toISOString()}:1`,
        dbSession: session,
      });
      await auditSafety('safety-check-in.grace-started', checkIn.ownerId, session);
    });
  } finally { await session.endSession(); }
};

const sendRepeatReminder = async (id, now) => {
  const session = await createSession();
  try {
    await session.withTransaction(async () => {
      const checkIn = await SafetyCheckIn.findOne({ _id: id, status: 'grace', nextReminderAt: { $lte: now }, graceEndsAt: { $gt: now } }).session(session);
      if (!checkIn) return;
      checkIn.reminderCount += 1;
      const reminderNumber = checkIn.reminderCount;
      const graceEndsAt = checkIn.graceEndsAt;
      const dueAt = checkIn.nextCheckInAt;
      checkIn.nextReminderAt = new Date(now.getTime() + checkIn.reminderIntervalHours * 60 * 60 * 1000);
      await checkIn.save({ session });
      const owner = await User.findById(checkIn.ownerId).select('email').session(session).lean();
      if (owner?.email) await enqueueSafetyCheckInEmail({
        checkInId: checkIn._id,
        recipientEmail: owner.email,
        type: 'safety-check-in-reminder',
        payload: { checkInUrl: `${env.clientUrl}/app/check-ins`, graceEndsAt, timeZone: checkIn.timeZone, reminderNumber },
        idempotencyKey: `safety-reminder:${checkIn._id}:${dueAt.toISOString()}:${reminderNumber}`,
        dbSession: session,
      });
      await auditSafety('safety-check-in.reminder-queued', checkIn.ownerId, session);
    });
  } finally { await session.endSession(); }
};

const releaseToContacts = async (id, now) => {
  const session = await createSession();
  try {
    await session.withTransaction(async () => {
      const checkIn = await SafetyCheckIn.findOne({ _id: id, status: 'grace', graceEndsAt: { $lte: now } }).session(session);
      if (!checkIn) return;
      const contacts = checkIn.contacts.filter((contact) => contact.confirmedAt);
      if (!contacts.length) {
        checkIn.status = 'setup';
        checkIn.nextCheckInAt = null;
        checkIn.graceEndsAt = null;
        checkIn.nextReminderAt = null;
        await checkIn.save({ session });
        return;
      }
      const owner = await User.findById(checkIn.ownerId).select('name').session(session).lean();
      const cycleId = crypto.randomUUID();
      const expiresAt = new Date(now.getTime() + RELEASE_LINK_LIFETIME_MS);
      const tokenBatch = contacts.map((contact) => ({
        contact,
        rawToken: crypto.randomBytes(32).toString('base64url'),
      }));
      await SafetyReleaseToken.create(tokenBatch.map(({ contact, rawToken }) => ({
        checkInId: checkIn._id,
        contactId: contact._id,
        tokenHash: hashToken(rawToken),
        cycleId,
        expiresAt,
      })), { session, ordered: true });
      for (const { contact, rawToken } of tokenBatch) {
        await enqueueSafetyCheckInEmail({
          checkInId: checkIn._id,
          recipientEmail: contact.email,
          type: 'safety-contact-alert',
          payload: {
            ownerName: owner?.name || null,
            releaseUrl: `${env.clientUrl}/check-in/redeem/${encodeURIComponent(rawToken)}`,
            expiresAt,
          },
          idempotencyKey: `safety-alert:${checkIn._id}:${cycleId}:${contact._id}`,
          dbSession: session,
        });
      }
      checkIn.status = 'released';
      checkIn.releasedAt = now;
      checkIn.releaseCycleId = cycleId;
      checkIn.graceEndsAt = null;
      checkIn.nextReminderAt = null;
      await checkIn.save({ session });
      await auditSafety('safety-check-in.contacts-alerted', checkIn.ownerId, session);
    });
  } finally { await session.endSession(); }
};

const resumeScheduledPauses = async (now) => {
  const due = await SafetyCheckIn.find({ status: 'paused', resumeAt: { $lte: now } }).select('_id').limit(100).lean();
  for (const { _id } of due) {
    const session = await createSession();
    try {
      await session.withTransaction(async () => {
        const checkIn = await SafetyCheckIn.findOne({ _id, status: 'paused', resumeAt: { $lte: now } }).session(session);
        if (!checkIn) return;
        if (checkIn.contacts.some((contact) => contact.confirmedAt)) {
          checkIn.status = 'active';
          checkIn.nextCheckInAt = nextScheduledAt(now, checkIn);
        } else {
          checkIn.status = 'setup';
          checkIn.nextCheckInAt = null;
        }
        checkIn.pausedAt = null;
        checkIn.resumeAt = null;
        await checkIn.save({ session });
        await auditSafety('safety-check-in.auto-resumed', checkIn.ownerId, session);
      });
    } finally { await session.endSession(); }
  }
};

const processDueSafetyCheckIns = async () => {
  const now = new Date();
  await resumeScheduledPauses(now);
  const dueActive = await SafetyCheckIn.find({ status: 'active', nextCheckInAt: { $lte: now } }).select('_id').limit(100).lean();
  for (const { _id } of dueActive) await enterGracePeriod(_id, now);
  const dueReminders = await SafetyCheckIn.find({ status: 'grace', nextReminderAt: { $lte: now }, graceEndsAt: { $gt: now } }).select('_id').limit(100).lean();
  for (const { _id } of dueReminders) await sendRepeatReminder(_id, now);
  const dueReleases = await SafetyCheckIn.find({ status: 'grace', graceEndsAt: { $lte: now } }).select('_id').limit(100).lean();
  for (const { _id } of dueReleases) await releaseToContacts(_id, now);
};

const startSafetyCheckInWorker = ({ intervalMs = 30_000 } = {}) => {
  let running = false;
  let stopping = false;
  let currentRun = Promise.resolve();
  const tick = () => {
    if (running || stopping) return;
    running = true;
    currentRun = processDueSafetyCheckIns().catch((error) => {
      logger.error('Safety check-in worker failed', { error });
    }).finally(() => { running = false; });
  };
  tick();
  const timer = setInterval(tick, intervalMs);
  timer.unref?.();
  return {
    timer,
    stop: async () => { stopping = true; clearInterval(timer); await currentRun; },
    isStopping: () => stopping,
  };
};

const stopSafetyCheckInWorker = async (worker) => { if (worker) await worker.stop(); };

const uploadSafetyCheckInAttachmentService = async ({ ownerId, name, uploadId, bytes }) => {
  validOwner(ownerId);
  const { name: safeName, contentType } = inspectAttachment(bytes, name, 'SAFETY_ATTACHMENT_INVALID');
  if (typeof uploadId !== 'string' || !/^[a-f0-9-]{36}$/i.test(uploadId)) {
    throw new ServiceError('The upload could not be identified', 'SAFETY_ATTACHMENT_INVALID');
  }
  const current = await SafetyCheckIn.findOne({ ownerId }).select('_id').lean();
  if (!current) throw new ServiceError('Save your check-in schedule first', 'SAFETY_CHECK_IN_NOT_FOUND');
  const checkInId = current._id.toString();
  const uploadFingerprint = safetyAttachmentUploadFingerprint(checkInId, uploadId, safeName, contentType, bytes);
  const previous = await SafetyCheckInAttachment.findOne({ checkInId, uploadId }).lean();
  if (previous) {
    if (previous.uploadFingerprint !== uploadFingerprint) {
      throw new ServiceError('A different file already uses this upload identifier', 'SAFETY_ATTACHMENT_INVALID');
    }
    return { id: previous._id.toString(), size: previous.size };
  }

  const session = await createSession();
  const attachmentId = new mongoose.Types.ObjectId();
  try {
    await session.withTransaction(async () => {
      const updated = await SafetyCheckIn.findOneAndUpdate(
        {
          _id: checkInId,
          ownerId,
          $expr: {
            $and: [
              { $lt: [{ $ifNull: ['$attachmentCount', 0] }, MAX_ATTACHMENTS] },
              { $lte: [{ $add: [{ $ifNull: ['$attachmentBytes', 0] }, bytes.length] }, MAX_TOTAL_ATTACHMENT_BYTES] },
            ],
          },
        },
        { $inc: { attachmentCount: 1, attachmentBytes: bytes.length } },
        { returnDocument: 'after', session },
      );
      if (!updated) throw new ServiceError('The attachment limit has been reached', 'SAFETY_ATTACHMENT_LIMIT');
      await revokeReleaseAfterContentChange(updated, session, new Date(), 'attachment-added');
      const context = (field) => attachmentContext(checkInId, attachmentId.toString(), field);
      await SafetyCheckInAttachment.create([{
        _id: attachmentId,
        checkInId,
        uploadId,
        uploadFingerprint,
        metadataEncrypted: encryptScopedSecret(JSON.stringify({ name: safeName, contentType }), context('metadata')),
        payloadEncrypted: encryptScopedBytes(bytes, context('content')),
        size: bytes.length,
      }], { session });
      await auditSafety('safety-check-in.attachment-added', ownerId, session);
    });
  } finally { await session.endSession(); }
  return { id: attachmentId.toString(), size: bytes.length };
};

const removeSafetyCheckInAttachmentService = async (ownerId, attachmentId) => {
  validOwner(ownerId);
  if (!mongoose.isObjectIdOrHexString(attachmentId)) throw new ServiceError('Attachment not found', 'SAFETY_ATTACHMENT_NOT_FOUND');
  const session = await createSession();
  try {
    await session.withTransaction(async () => {
      const checkIn = await SafetyCheckIn.findOne({ ownerId }).session(session);
      if (!checkIn) throw new ServiceError('Check-in not found', 'SAFETY_CHECK_IN_NOT_FOUND');
      const attachment = await SafetyCheckInAttachment.findOne({ _id: attachmentId, checkInId: checkIn._id }).session(session);
      if (!attachment) throw new ServiceError('Attachment not found', 'SAFETY_ATTACHMENT_NOT_FOUND');
      checkIn.attachmentCount = Math.max(0, (checkIn.attachmentCount || 0) - 1);
      checkIn.attachmentBytes = Math.max(0, (checkIn.attachmentBytes || 0) - attachment.size);
      const released = await revokeReleaseAfterContentChange(checkIn, session, new Date(), 'attachment-removed');
      if (!released) await checkIn.save({ session });
      await attachment.deleteOne({ session });
      await auditSafety('safety-check-in.attachment-removed', ownerId, session);
    });
  } finally { await session.endSession(); }
};

const getSafetyReleaseContext = async (rawToken) => {
  const now = new Date();
  if (typeof rawToken !== 'string' || rawToken.length < 40) {
    throw new ServiceError('This instructions link is invalid or expired', 'SAFETY_RELEASE_UNAVAILABLE');
  }
  const token = await SafetyReleaseToken.findOne({
    tokenHash: hashToken(rawToken),
    expiresAt: { $gt: now },
    revokedAt: null,
  }).lean();
  if (!token) throw new ServiceError('This instructions link is invalid or expired', 'SAFETY_RELEASE_UNAVAILABLE');
  const checkIn = await SafetyCheckIn.findOne({ _id: token.checkInId, status: 'released', releaseCycleId: token.cycleId })
    .select('+instructionsEncrypted').lean();
  if (!checkIn || !checkIn.contacts.some((contact) => contact._id.toString() === token.contactId.toString() && contact.confirmedAt)) {
    throw new ServiceError('This instructions link is invalid or expired', 'SAFETY_RELEASE_UNAVAILABLE');
  }
  return { token, checkIn };
};

const downloadSafetyCheckInAttachmentService = async (rawToken, attachmentId) => {
  if (!mongoose.isObjectIdOrHexString(attachmentId)) {
    throw new ServiceError('This attachment is no longer available', 'SAFETY_ATTACHMENT_UNAVAILABLE');
  }
  const { token } = await getSafetyReleaseContext(rawToken);
  const attachment = await SafetyCheckInAttachment.findOne({ _id: attachmentId, checkInId: token.checkInId }).lean();
  if (!attachment) throw new ServiceError('This attachment is no longer available', 'SAFETY_ATTACHMENT_UNAVAILABLE');
  try {
    const context = (field) => attachmentContext(token.checkInId.toString(), attachment._id.toString(), field);
    const metadata = JSON.parse(decryptScopedSecret(attachment.metadataEncrypted, context('metadata')));
    if (!['application/pdf', 'image/png', 'image/jpeg'].includes(metadata.contentType)) throw new Error('Unsupported file type');
    return { name: metadata.name, contentType: metadata.contentType, bytes: decryptScopedBytes(attachment.payloadEncrypted, context('content')) };
  } catch {
    throw new ServiceError('This attachment could not be opened', 'SAFETY_ATTACHMENT_UNAVAILABLE');
  }
};

const redeemSafetyReleaseService = async (rawToken) => {
  const { token, checkIn } = await getSafetyReleaseContext(rawToken);
  const owner = await User.findById(checkIn.ownerId).select('name').lean();
  let instructions;
  try { instructions = decryptHandoff(checkIn.instructionsEncrypted); }
  catch { throw new ServiceError('The instructions could not be opened', 'SAFETY_RELEASE_UNAVAILABLE'); }
  const attachments = await getSafetyAttachmentSummaries(checkIn._id);
  await auditSafety('safety-check-in.instructions-opened');
  return {
    ownerName: owner?.name || null,
    title: checkIn.instructionsTitle,
    instructions,
    attachments,
    expiresAt: token.expiresAt,
  };
};

export {
  listSafetyCheckInService,
  updateSafetyCheckInService,
  addSafetyContactService,
  resendSafetyContactConfirmationService,
  confirmSafetyContactService,
  removeSafetyContactService,
  markSafetyCheckInOkService,
  snoozeSafetyCheckInService,
  pauseSafetyCheckInService,
  resumeSafetyCheckInService,
  redeemSafetyReleaseService,
  uploadSafetyCheckInAttachmentService,
  removeSafetyCheckInAttachmentService,
  downloadSafetyCheckInAttachmentService,
  processDueSafetyCheckIns,
  startSafetyCheckInWorker,
  stopSafetyCheckInWorker,
};

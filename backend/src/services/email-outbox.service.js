import { EmailOutbox } from '../models/email-outbox.model.js';
import {
  sendHandoffEmail,
  sendPasswordResetEmail,
  sendVerificationEmail,
  sendEmailChangeVerificationEmail,
  sendEmailChangeNoticeEmail,
  sendMfaChangedEmail,
  sendSafetyContactConfirmationEmail,
  sendSafetyCheckInReminderEmail,
  sendSafetyContactAlertEmail,
  sendSafetyContactResolvedEmail,
} from './email.service.js';
import { decryptHandoff, encryptHandoff } from '../utils/secret-crypto.js';
import crypto from 'crypto';
import { logger } from '../utils/logger.js';
import { setOutboxHealth } from '../utils/metrics.js';

const MAX_ATTEMPTS = 4;
const LOCK_TIMEOUT_MS = 5 * 60 * 1000;

const enqueueEmail = async ({
  type,
  aggregateType,
  aggregateId,
  recipientEmail,
  recipientIndex = 0,
  payload,
  idempotencyKey,
  dbSession,
}) => {
  const job = {
    type,
    aggregateType,
    aggregateId,
    recipientIndex,
    idempotencyKey,
    providerIdempotencyKey: crypto.randomUUID(),
    recipientEmail,
    payloadEncrypted: encryptHandoff(JSON.stringify(payload)),
    status: 'pending',
    attempts: 0,
    nextAttemptAt: new Date(),
  };

  const [created] = dbSession
    ? await EmailOutbox.create([job], { session: dbSession })
    : await EmailOutbox.create([job]);

  return created;
};

const enqueueHandoffEmail = ({ handoffId, ...options }) =>
  enqueueEmail({
    ...options,
    aggregateId: handoffId,
    type: 'handoff-shared',
    aggregateType: 'handoff',
    payload: {
      title: options.title,
      redemptionUrl: options.redemptionUrl,
      expiresAt: options.expiresAt,
      maxOpenCount: options.maxOpenCount,
      recipientCount: options.recipientCount,
      hasSections: options.hasSections === true,
    },
  });

const enqueueHandoffEmails = async ({ recipientEmails, redemptionUrls, ...options }) => {
  if (!Array.isArray(redemptionUrls) || redemptionUrls.length !== recipientEmails.length) {
    throw new TypeError('A unique redemption URL is required for every handoff recipient');
  }

  const jobs = [];
  for (const [recipientIndex, recipientEmail] of recipientEmails.entries()) {
    jobs.push(await enqueueHandoffEmail({
      ...options,
      recipientEmail,
      recipientIndex,
      redemptionUrl: redemptionUrls[recipientIndex],
      maxOpenCount: options.maxOpenCount,
      recipientCount: recipientEmails.length,
      idempotencyKey: `${options.idempotencyKey}:${recipientIndex}`,
    }));
  }

  return jobs;
};

const enqueuePasswordResetEmail = (options) =>
  enqueueEmail({
    ...options,
    type: 'password-reset',
    aggregateType: 'user',
    payload: { rawToken: options.rawToken },
  });

const enqueueVerificationEmail = (options) =>
  enqueueEmail({
    ...options,
    type: 'email-verification',
    aggregateType: 'user',
    payload: { rawToken: options.rawToken },
  });

const enqueueEmailChangeVerificationEmail = (options) =>
  enqueueEmail({
    ...options,
    type: 'email-change-verification',
    aggregateType: 'user',
    payload: { rawToken: options.rawToken },
  });

const enqueueEmailChangeNoticeEmail = (options) =>
  enqueueEmail({
    ...options,
    type: 'email-change-notice',
    aggregateType: 'user',
    payload: { newEmail: options.newEmail },
  });

const enqueueMfaChangedEmail = (options) =>
  enqueueEmail({
    ...options,
    type: 'mfa-changed',
    aggregateType: 'user',
    payload: { action: options.action },
  });

const enqueueSafetyCheckInEmail = ({ checkInId, recipientEmail, type, payload, idempotencyKey, dbSession }) => {
  if (!['safety-contact-confirmation', 'safety-check-in-reminder', 'safety-contact-alert', 'safety-contact-resolved'].includes(type)) {
    throw new TypeError(`Unsupported safety check-in email type: ${type}`);
  }
  return enqueueEmail({
    type,
    aggregateType: 'safety-check-in',
    aggregateId: checkInId,
    recipientEmail,
    payload,
    idempotencyKey,
    dbSession,
  });
};

const calculateNextAttempt = (attempts) => {
  const delayMs = Math.min(60 * 60 * 1000, 2 ** attempts * 60 * 1000);
  return new Date(Date.now() + delayMs);
};

const claimNextEmailJob = async () => {
  const now = new Date();
  const staleLock = new Date(Date.now() - LOCK_TIMEOUT_MS);

  return EmailOutbox.findOneAndUpdate(
    {
      $or: [
        { status: 'pending', nextAttemptAt: { $lte: now } },
        { status: 'processing', lockedAt: { $lte: staleLock } },
      ],
      attempts: { $lt: MAX_ATTEMPTS },
    },
    {
      $set: { status: 'processing', lockedAt: now },
      $inc: { attempts: 1 },
    },
    { returnDocument: 'after', sort: { nextAttemptAt: 1 } },
  );
};

const processNextEmailJob = async () => {
  const [pending, failed, oldest] = await Promise.all([
    EmailOutbox.countDocuments({ status: 'pending' }),
    EmailOutbox.countDocuments({ status: 'failed' }),
    EmailOutbox.findOne({ status: 'pending' }).sort({ createdAt: 1 }).select('createdAt').lean(),
  ]);
  setOutboxHealth({ pending, failed, oldestPendingMs: oldest ? Date.now() - oldest.createdAt.getTime() : 0 });
  const job = await claimNextEmailJob();

  if (!job) return false;

  try {
    const payload = JSON.parse(decryptHandoff(job.payloadEncrypted));

    const emailPayload = {
      ...payload,
      idempotencyKey: job.providerIdempotencyKey,
    };

    let providerMessageId;

    switch (job.type) {
      case 'handoff-shared':
        providerMessageId = await sendHandoffEmail(job.recipientEmail, emailPayload);
        break;
      case 'password-reset':
        providerMessageId = await sendPasswordResetEmail(
          job.recipientEmail,
          payload.rawToken,
          emailPayload,
        );
        break;
      case 'email-verification':
        providerMessageId = await sendVerificationEmail(
          job.recipientEmail,
          payload.rawToken,
          emailPayload,
        );
        break;
      case 'email-change-verification':
        providerMessageId = await sendEmailChangeVerificationEmail(
          job.recipientEmail,
          payload.rawToken,
          emailPayload,
        );
        break;
      case 'email-change-notice':
        providerMessageId = await sendEmailChangeNoticeEmail(
          job.recipientEmail,
          payload.newEmail,
          emailPayload,
        );
        break;
      case 'mfa-changed':
        providerMessageId = await sendMfaChangedEmail(
          job.recipientEmail,
          payload.action,
          emailPayload,
        );
        break;
      case 'safety-contact-confirmation':
        providerMessageId = await sendSafetyContactConfirmationEmail(job.recipientEmail, payload, emailPayload);
        break;
      case 'safety-check-in-reminder':
        providerMessageId = await sendSafetyCheckInReminderEmail(job.recipientEmail, payload, emailPayload);
        break;
      case 'safety-contact-alert':
        providerMessageId = await sendSafetyContactAlertEmail(job.recipientEmail, payload, emailPayload);
        break;
      case 'safety-contact-resolved':
        providerMessageId = await sendSafetyContactResolvedEmail(job.recipientEmail, payload, emailPayload);
        break;
      default:
        throw new TypeError(`Unsupported email outbox type: ${job.type}`);
    }

    await EmailOutbox.updateOne(
      { _id: job._id, status: 'processing' },
      {
        $set: {
          status: 'sent',
          sentAt: new Date(),
          completedAt: new Date(),
          lockedAt: null,
          lastError: null,
          providerMessageId,
        },
      },
    );
  } catch (error) {
    const exhausted = job.attempts >= MAX_ATTEMPTS;

    logger.error('Email outbox job failed', {
      jobId: job._id.toString(),
      aggregateId: job.aggregateId?.toString(),
      type: job.type,
      recipientIndex: job.recipientIndex,
      attempt: job.attempts,
      exhausted,
      error: {
        name: error.name,
        message: error.message,
        ...(process.env.NODE_ENV === 'production' ? {} : { stack: error.stack }),
      },
    });

    await EmailOutbox.updateOne(
      { _id: job._id, status: 'processing' },
      {
        $set: {
          status: exhausted ? 'failed' : 'pending',
          nextAttemptAt: exhausted ? job.nextAttemptAt : calculateNextAttempt(job.attempts),
          lockedAt: null,
          lastError: error.message.slice(0, 2_000),
          ...(exhausted ? { completedAt: new Date() } : {}),
        },
      },
    );
  }

  return true;
};

const startEmailOutboxWorker = ({ intervalMs = 5_000 } = {}) => {
  let running = false;
  let stopping = false;
  let currentJob = Promise.resolve();
  const tick = () => {
    if (running || stopping) return;
    running = true;
    currentJob = processNextEmailJob().catch((error) => {
      logger.error('Email outbox worker failed', { error });
    }).finally(() => { running = false; });
  };
  const timer = setInterval(tick, intervalMs);
  timer.unref?.();
  return {
    timer,
    stop: async () => { stopping = true; clearInterval(timer); await currentJob; },
    isRunning: () => running,
    isStopping: () => stopping,
  };
};

const stopEmailOutboxWorker = async (worker) => {
  if (worker) await worker.stop();
};

export {
  enqueueHandoffEmail,
  enqueueHandoffEmails,
  enqueuePasswordResetEmail,
  enqueueVerificationEmail,
  enqueueEmailChangeVerificationEmail,
  enqueueEmailChangeNoticeEmail,
  enqueueMfaChangedEmail,
  enqueueSafetyCheckInEmail,
  processNextEmailJob,
  startEmailOutboxWorker,
  stopEmailOutboxWorker,
};

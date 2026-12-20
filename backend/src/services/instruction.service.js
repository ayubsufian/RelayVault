import mongoose from 'mongoose';
import { EmailOutbox } from '../models/email-outbox.model.js';
import { Handoff } from '../models/handoff.model.js';
import { HandoffAttachment } from '../models/handoff-attachment.model.js';
import { HandoffAttachmentToken } from '../models/handoff-attachment-token.model.js';
import { HandoffEvent } from '../models/handoff-event.model.js';
import { HandoffToken } from '../models/handoff-token.model.js';
import { SafetyCheckIn } from '../models/safety-check-in.model.js';
import { SafetyCheckInAttachment } from '../models/safety-check-in-attachment.model.js';
import { SafetyReleaseToken } from '../models/safety-release-token.model.js';
import { recordAuditEvent } from './audit.service.js';
import ServiceError from '../utils/service-error.js';

const assertOwnerId = (ownerId) => {
  if (!mongoose.isObjectIdOrHexString(ownerId)) {
    throw new ServiceError('Invalid owner ID', 'HANDOFF_INVALID_ID');
  }
};

const assertHandoffId = (handoffId) => {
  if (!mongoose.isObjectIdOrHexString(handoffId)) {
    throw new ServiceError('Invalid handoff ID', 'HANDOFF_INVALID_ID');
  }
};

const deleteHandoffRecords = async (handoffId, dbSession) => {
  const options = { session: dbSession };
  await EmailOutbox.deleteMany({ aggregateType: 'handoff', aggregateId: handoffId }, options);
  await HandoffAttachmentToken.deleteMany({ handoffId }, options);
  await HandoffToken.deleteMany({ handoffId }, options);
  await HandoffAttachment.deleteMany({ handoffId }, options);
  await HandoffEvent.deleteMany({ handoffId }, options);
  await Handoff.deleteOne({ _id: handoffId }, options);
};

const deleteHandoffRecordsMany = async (handoffIds, dbSession) => {
  if (!handoffIds.length) return;
  const options = { session: dbSession };
  const ids = { $in: handoffIds };
  await EmailOutbox.deleteMany({ aggregateType: 'handoff', aggregateId: ids }, options);
  await HandoffAttachmentToken.deleteMany({ handoffId: ids }, options);
  await HandoffToken.deleteMany({ handoffId: ids }, options);
  await HandoffAttachment.deleteMany({ handoffId: ids }, options);
  await HandoffEvent.deleteMany({ handoffId: ids }, options);
  await Handoff.deleteMany({ _id: ids }, options);
};

const deleteCheckInRecords = async (checkInId, dbSession) => {
  const options = { session: dbSession };
  await EmailOutbox.deleteMany({ aggregateType: 'safety-check-in', aggregateId: checkInId }, options);
  await SafetyReleaseToken.deleteMany({ checkInId }, options);
  await SafetyCheckInAttachment.deleteMany({ checkInId }, options);
  await SafetyCheckIn.deleteOne({ _id: checkInId }, options);
};

const inTransaction = async (work) => {
  const dbSession = await mongoose.startSession();
  try {
    return await dbSession.withTransaction(() => work(dbSession));
  } finally {
    await dbSession.endSession();
  }
};

const deleteHandoffService = async (ownerId, handoffId, requestId) => {
  assertOwnerId(ownerId);
  assertHandoffId(handoffId);
  const canonicalHandoffId = new mongoose.Types.ObjectId(handoffId);

  return inTransaction(async (dbSession) => {
    const handoff = await Handoff.findOne({ _id: canonicalHandoffId, ownerId }).select('_id').session(dbSession).lean();
    if (!handoff) return { deleted: false };

    await deleteHandoffRecords(canonicalHandoffId, dbSession);
    await recordAuditEvent({
      actorId: ownerId,
      action: 'instruction.handoff.deleted',
      requestId,
      metadata: { method: 'DELETE', path: '/handoffs/' + canonicalHandoffId },
      dbSession,
    });
    return { deleted: true };
  });
};

const deleteScheduledInstructionsService = async (ownerId, requestId) => {
  assertOwnerId(ownerId);

  return inTransaction(async (dbSession) => {
    const checkIn = await SafetyCheckIn.findOne({ ownerId }).select('_id').session(dbSession).lean();
    if (!checkIn) return { deleted: false };

    await deleteCheckInRecords(checkIn._id, dbSession);
    await recordAuditEvent({
      actorId: ownerId,
      action: 'instruction.scheduled.deleted',
      requestId,
      metadata: { method: 'DELETE', path: '/safety-check-ins' },
      dbSession,
    });
    return { deleted: true };
  });
};

const deleteAllInstructionsService = async (ownerId, requestId) => {
  assertOwnerId(ownerId);

  return inTransaction(async (dbSession) => {
    const handoffs = await Handoff.find({ ownerId }).select('_id').session(dbSession).lean();
    const handoffIds = handoffs.map(({ _id }) => _id);
    await deleteHandoffRecordsMany(handoffIds, dbSession);

    const checkIn = await SafetyCheckIn.findOne({ ownerId }).select('_id').session(dbSession).lean();
    if (checkIn) await deleteCheckInRecords(checkIn._id, dbSession);

    if (handoffIds.length || checkIn) {
      await recordAuditEvent({
        actorId: ownerId,
        action: 'instruction.all.deleted',
        requestId,
        metadata: { method: 'DELETE', path: '/instructions' },
        dbSession,
      });
    }
    return { deletedHandoffs: handoffIds.length, deletedScheduledInstructions: Boolean(checkIn) };
  });
};

const deleteMatchingInstructionsService = async (ownerId, handoffIds, scheduledInstructionId, requestId) => {
  assertOwnerId(ownerId);
  handoffIds.forEach(assertHandoffId);
  if (scheduledInstructionId !== null && !mongoose.isObjectIdOrHexString(scheduledInstructionId)) {
    throw new ServiceError('Invalid scheduled instruction ID', 'HANDOFF_INVALID_ID');
  }
  const requestedHandoffIds = handoffIds.map((handoffId) => new mongoose.Types.ObjectId(handoffId));

  return inTransaction(async (dbSession) => {
    const handoffs = requestedHandoffIds.length
      ? await Handoff.find({ _id: { $in: requestedHandoffIds }, ownerId }).select('_id').session(dbSession).lean()
      : [];
    const ownedHandoffIds = handoffs.map(({ _id }) => _id);
    await deleteHandoffRecordsMany(ownedHandoffIds, dbSession);

    const checkIn = scheduledInstructionId
      ? await SafetyCheckIn.findOne({ _id: scheduledInstructionId, ownerId }).select('_id').session(dbSession).lean()
      : null;
    if (checkIn) await deleteCheckInRecords(checkIn._id, dbSession);

    if (ownedHandoffIds.length || checkIn) {
      await recordAuditEvent({
        actorId: ownerId,
        action: 'instruction.matching.deleted',
        requestId,
        metadata: { method: 'POST', path: '/instructions/bulk-delete' },
        dbSession,
      });
    }
    return { deletedHandoffs: ownedHandoffIds.length, deletedScheduledInstructions: Boolean(checkIn) };
  });
};

export {
  deleteAllInstructionsService,
  deleteHandoffService,
  deleteMatchingInstructionsService,
  deleteScheduledInstructionsService,
};

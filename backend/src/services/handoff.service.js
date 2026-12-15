import crypto from 'crypto';
import mongoose from 'mongoose';
import { Handoff } from '../models/handoff.model.js';
import { HandoffToken } from '../models/handoff-token.model.js';
import { HandoffEvent } from '../models/handoff-event.model.js';
import { enqueueHandoffEmails } from './email-outbox.service.js';
import { EmailOutbox } from '../models/email-outbox.model.js';
import {
  decryptHandoff,
  decryptScopedBytes,
  decryptScopedSecret,
  attachmentUploadFingerprint,
  encryptHandoff,
  encryptScopedBytes,
  encryptScopedSecret,
  recipientAudienceHash,
} from '../utils/secret-crypto.js';
import { hashToken } from '../utils/token.js';
import { env } from '../config/env.js';
import ServiceError from '../utils/service-error.js';
import { recordAuditEvent } from './audit.service.js';
import { HandoffAttachment } from '../models/handoff-attachment.model.js';
import { HandoffAttachmentToken } from '../models/handoff-attachment-token.model.js';

const MAX_TITLE_LENGTH = 120;
const MAX_INSTRUCTIONS_LENGTH = 20_000;
const MAX_HANDOFF_LIFETIME_MS = 30 * 24 * 60 * 60 * 1000;
const MAX_RECIPIENTS = 50;
const MAX_SECTIONS = 12;
const MAX_SECTION_TEXT_LENGTH = 5_000;
const MAX_PACKET_TEXT_LENGTH = 20_000;
const MAX_ATTACHMENTS = 5;
const MAX_ATTACHMENT_BYTES = 5 * 1024 * 1024;
const MAX_TOTAL_ATTACHMENT_BYTES = 20 * 1024 * 1024;
const SECTION_CATEGORIES = new Set([
  'medications',
  'allergies',
  'pet-care',
  'home-access',
  'contacts',
  'care-notes',
  'other',
]);

const isValidId = (value) => mongoose.isObjectIdOrHexString(value);
const normalizeText = (value) =>
  typeof value === 'string' ? value.trim() : '';
const normalizeEmail = (value) => normalizeText(value).toLowerCase();
const isValidEmail = (value) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
const normalizeEmails = (value) => [...new Set((Array.isArray(value) ? value : [value]).map(normalizeEmail))];
const sectionContext = (handoffId, sectionId) =>
  'handoff:' + handoffId + ':section:' + sectionId;
const attachmentContext = (handoffId, sectionId, attachmentId, field) =>
  'handoff:' + handoffId + ':section:' + sectionId + ':attachment:' + attachmentId + ':' + field;
const validateEmails = (emails) => {
  if (emails.length < 1 || emails.length > MAX_RECIPIENTS || emails.some((email) => !isValidEmail(email))) {
    throw new ServiceError('Provide between 1 and 50 valid recipient emails', 'HANDOFF_VALIDATION_FAILED');
  }
};
const getRecipientEmails = (handoff) => handoff.recipientEmails?.length ? handoff.recipientEmails : [handoff.recipientEmail];
const getOpeningLimit = (handoff) => Number.isInteger(handoff.maxOpenCount) ? handoff.maxOpenCount : 1;
const getOpenedRecipients = (handoff) => {
  if (Array.isArray(handoff.openedRecipients) && handoff.openedRecipients.length) {
    return handoff.openedRecipients;
  }
  if (handoff.viewedAt) {
    return [{
      recipientIndex: Number.isInteger(handoff.viewedRecipientIndex)
        ? handoff.viewedRecipientIndex
        : null,
      openedAt: handoff.viewedAt,
    }];
  }
  return [];
};
const validateOpeningLimit = (maxOpenCount, recipientCount) => {
  if (!Number.isInteger(maxOpenCount) || maxOpenCount < 1 || maxOpenCount > recipientCount) {
    throw new ServiceError(
      'The opening limit must be between 1 and the number of recipients',
      'HANDOFF_VALIDATION_FAILED',
    );
  }
};

const prepareSections = (input, recipientEmails, handoffId) => {
  if (!Array.isArray(input) || input.length < 1 || input.length > MAX_SECTIONS) {
    throw new ServiceError('Add between 1 and 12 information sections', 'HANDOFF_VALIDATION_FAILED');
  }
  const recipientSet = new Set(recipientEmails);
  const coveredRecipients = new Set();
  let totalTextLength = 0;
  const encryptedSections = input.map((section) => {
    const category = typeof section?.category === 'string' ? section.category : '';
    const title = normalizeText(section?.title);
    const content = normalizeText(section?.content);
    const audience = normalizeEmails(section?.recipientEmails);
    totalTextLength += title.length + content.length;
    if (!SECTION_CATEGORIES.has(category) || !title || title.length > 80 ||
      !content || content.length > MAX_SECTION_TEXT_LENGTH ||
      audience.length < 1 || audience.some((email) => !recipientSet.has(email))) {
      throw new ServiceError('Check each section and choose one or more listed recipients', 'HANDOFF_VALIDATION_FAILED');
    }
    for (const email of audience) coveredRecipients.add(email);
    const sectionId = crypto.randomUUID();
    return {
      sectionId,
      recipientHashes: audience.map(recipientAudienceHash),
      contentEncrypted: encryptScopedSecret(
        JSON.stringify({ category, title, content }),
        sectionContext(handoffId, sectionId),
      ),
    };
  });
  if (totalTextLength > MAX_PACKET_TEXT_LENGTH || coveredRecipients.size !== recipientSet.size) {
    throw new ServiceError(
      totalTextLength > MAX_PACKET_TEXT_LENGTH
        ? 'Information sections must total 20,000 characters or fewer'
        : 'Give every recipient access to at least one section',
      'HANDOFF_VALIDATION_FAILED',
    );
  }
  return encryptedSections;
};

const assertPacketOpeningPolicy = (sections, maxOpenCount, recipientCount) => {
  if (sections?.length && maxOpenCount !== recipientCount) {
    throw new ServiceError(
      'Every recipient must be allowed to open their assigned packet once',
      'HANDOFF_VALIDATION_FAILED',
    );
  }
};

const inspectAttachment = (bytes, name) => {
  if (!Buffer.isBuffer(bytes) || bytes.length < 1 || bytes.length > MAX_ATTACHMENT_BYTES) {
    throw new ServiceError('Choose a file up to 5 MB', 'HANDOFF_ATTACHMENT_INVALID');
  }
  const safeName = String(name || '').split(/[\\/]/).pop().replace(/[\u0000-\u001f\u007f]/g, '').trim();
  if (!safeName || Buffer.byteLength(safeName, 'utf8') > 255) {
    throw new ServiceError('File names must be 1 to 255 bytes', 'HANDOFF_ATTACHMENT_INVALID');
  }
  const extension = safeName.toLowerCase().split('.').pop();
  let contentType;
  let allowedExtensions;
  if (bytes.length >= 5 && bytes.subarray(0, 5).toString('ascii') === '%PDF-') {
    contentType = 'application/pdf';
    allowedExtensions = ['pdf'];
  } else if (bytes.length >= 8 && bytes.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]))) {
    contentType = 'image/png';
    allowedExtensions = ['png'];
  } else if (bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) {
    contentType = 'image/jpeg';
    allowedExtensions = ['jpg', 'jpeg'];
  } else {
    throw new ServiceError('Use a PDF, PNG, or JPEG file', 'HANDOFF_ATTACHMENT_INVALID');
  }
  if (!allowedExtensions.includes(extension)) {
    throw new ServiceError('The file extension does not match its contents', 'HANDOFF_ATTACHMENT_INVALID');
  }
  return { name: safeName, contentType };
};

const assertOwnerId = (ownerId) => {
  if (!isValidId(ownerId))
    throw new ServiceError('Invalid owner ID', 'HANDOFF_INVALID_ID');
};

const assertHandoffId = (handoffId) => {
  if (!isValidId(handoffId))
    throw new ServiceError('Invalid handoff ID', 'HANDOFF_INVALID_ID');
};

const parseFutureExpiry = (value) => {
  const expiresAt = new Date(value);
  const now = Date.now();

  if (
    Number.isNaN(expiresAt.getTime()) ||
    expiresAt.getTime() <= now ||
    expiresAt.getTime() > now + MAX_HANDOFF_LIFETIME_MS
  ) {
    throw new ServiceError(
      'Expiration must be a future date within 30 days',
      'HANDOFF_VALIDATION_FAILED',
    );
  }

  return expiresAt;
};

const getEffectiveStatus = (handoff) => {
  if (handoff.status === 'revoked') return 'revoked';
  if (handoff.status === 'viewed' || getOpenedRecipients(handoff).length >= getOpeningLimit(handoff)) return 'viewed';
  if (handoff.expiresAt <= new Date()) return 'expired';
  return handoff.status;
};

const toOwnerResponse = (handoff) => ({
  id: handoff._id,
  title: handoff.title,
  sectionIds: (handoff.sections || []).map(({ sectionId }) => sectionId),
  sectionCount: (handoff.sections || []).length,
  attachmentCount: handoff.attachmentCount || 0,
  recipientEmails: getRecipientEmails(handoff),
  maxOpenCount: getOpeningLimit(handoff),
  openedRecipients: getOpenedRecipients(handoff).map(({ recipientIndex, openedAt }) => ({
    recipientIndex: Number.isInteger(recipientIndex) ? recipientIndex : null,
    openedAt,
  })),
  expiresAt: handoff.expiresAt,
  status: getEffectiveStatus(handoff),
  viewedAt: handoff.viewedAt,
  viewedRecipientIndex: Number.isInteger(handoff.viewedRecipientIndex)
    ? handoff.viewedRecipientIndex
    : null,
  recipientTrackingEnabled: handoff.recipientTrackingEnabled === true,
  sharedAt: handoff.sharedAt,
  revokedAt: handoff.revokedAt,
  createdAt: handoff.createdAt,
  updatedAt: handoff.updatedAt,
});

const addEvent = async (handoffId, type, metadata = {}, dbSession = null) => {
  const event = {
    handoffId,
    type,
    ipHash: metadata.ipHash || null,
    userAgent: metadata.userAgent || null,
  };

  if (dbSession) {
    const [createdEvent] = await HandoffEvent.create([event], {
      session: dbSession,
    });
    return createdEvent;
  } else {
    return HandoffEvent.create(event);
  }
};

const createRawHandoffToken = () =>
  crypto.randomBytes(32).toString('base64url');

const createHandoffService = async ({
  ownerId,
  title,
  instructions,
  sections,
  recipientEmails,
  maxOpenCount,
  expiresAt,
}) => {
  assertOwnerId(ownerId);
  const normalizedTitle = normalizeText(title);
  const normalizedInstructions = normalizeText(instructions);
  const normalizedEmails = normalizeEmails(recipientEmails);

  if (!normalizedTitle || normalizedTitle.length > MAX_TITLE_LENGTH) {
    throw new ServiceError(
      'Title must be between 1 and 120 characters',
      'HANDOFF_VALIDATION_FAILED',
    );
  }
  if (!sections?.length && (!normalizedInstructions || normalizedInstructions.length > MAX_INSTRUCTIONS_LENGTH)) {
    throw new ServiceError(
      'Instructions must be between 1 and 20,000 characters',
      'HANDOFF_VALIDATION_FAILED',
    );
  }
  validateEmails(normalizedEmails);
  const selectedOpeningLimit = maxOpenCount ?? (sections?.length ? normalizedEmails.length : 1);
  validateOpeningLimit(selectedOpeningLimit, normalizedEmails.length);
  const handoffId = new mongoose.Types.ObjectId();
  const encryptedSections = sections?.length
    ? prepareSections(sections, normalizedEmails, handoffId.toString())
    : [];
  assertPacketOpeningPolicy(encryptedSections, selectedOpeningLimit, normalizedEmails.length);

  const dbSession = await mongoose.startSession();
  let handoff;

  try {
    await dbSession.withTransaction(async () => {
      [handoff] = await Handoff.create(
        [{
          _id: handoffId,
          ownerId,
          title: normalizedTitle,
          instructionsEncrypted: encryptedSections.length ? null : encryptHandoff(normalizedInstructions),
          sections: encryptedSections,
          recipientEmails: normalizedEmails,
          maxOpenCount: selectedOpeningLimit,
          expiresAt: parseFutureExpiry(expiresAt),
          status: 'draft',
        }],
        { session: dbSession },
      );

      await addEvent(handoff._id, 'created', {}, dbSession);
      await recordAuditEvent({ actorId: ownerId, action: 'handoff.created', dbSession });
    });
  } finally {
    await dbSession.endSession();
  }

  return toOwnerResponse(handoff);
};

const getHandoffsService = async (ownerId) => {
  assertOwnerId(ownerId);
  const handoffs = await Handoff.find({ ownerId })
    .sort({ createdAt: -1 })
    .lean();
  return handoffs.map(toOwnerResponse);
};

const getHandoffService = async (ownerId, handoffId) => {
  assertOwnerId(ownerId);
  assertHandoffId(handoffId);
  const handoff = await Handoff.findOne({ _id: handoffId, ownerId }).lean();
  if (!handoff)
    throw new ServiceError('Handoff not found', 'HANDOFF_NOT_FOUND');
  return toOwnerResponse(handoff);
};

const uploadHandoffAttachmentService = async ({ ownerId, handoffId, sectionId, uploadId, name, bytes }) => {
  assertOwnerId(ownerId);
  assertHandoffId(handoffId);
  const canonicalHandoffId = new mongoose.Types.ObjectId(handoffId).toString();
  const { name: safeName, contentType } = inspectAttachment(bytes, name);
  if (typeof sectionId !== 'string' || sectionId.length > 64) {
    throw new ServiceError('Choose a section for this file', 'HANDOFF_ATTACHMENT_INVALID');
  }
  if (typeof uploadId !== 'string' || !/^[a-f0-9-]{36}$/i.test(uploadId)) {
    throw new ServiceError('The upload could not be identified', 'HANDOFF_ATTACHMENT_INVALID');
  }
  const canUpload = await Handoff.exists({
    _id: canonicalHandoffId,
    ownerId,
    status: 'draft',
    expiresAt: { $gt: new Date() },
    'sections.sectionId': sectionId,
  });
  if (!canUpload) {
    throw new ServiceError('The draft is unavailable', 'HANDOFF_ATTACHMENT_LIMIT');
  }
  const uploadFingerprint = attachmentUploadFingerprint(
    canonicalHandoffId,
    uploadId,
    sectionId,
    safeName,
    contentType,
    bytes,
  );
  const previousUpload = await HandoffAttachment.findOne({ handoffId, uploadId }).lean();
  if (previousUpload) {
    if (previousUpload.uploadFingerprint !== uploadFingerprint) {
      throw new ServiceError('A different file already uses this upload identifier', 'HANDOFF_ATTACHMENT_INVALID');
    }
    return { id: previousUpload._id.toString(), sectionId: previousUpload.sectionId, size: previousUpload.size };
  }

  const dbSession = await mongoose.startSession();
  const attachmentId = new mongoose.Types.ObjectId();
  try {
    await dbSession.withTransaction(async () => {
      const updated = await Handoff.findOneAndUpdate(
        {
          _id: handoffId,
          ownerId,
          status: 'draft',
          expiresAt: { $gt: new Date() },
          'sections.sectionId': sectionId,
          $expr: {
            $and: [
              { $lt: [{ $ifNull: ['$attachmentCount', 0] }, MAX_ATTACHMENTS] },
              {
                $lte: [
                  { $add: [{ $ifNull: ['$attachmentBytes', 0] }, bytes.length] },
                  MAX_TOTAL_ATTACHMENT_BYTES,
                ],
              },
            ],
          },
        },
        { $inc: { attachmentCount: 1, attachmentBytes: bytes.length } },
        { returnDocument: 'after', session: dbSession },
      );
      if (!updated) {
        throw new ServiceError(
          'The draft is unavailable or its attachment limit has been reached',
          'HANDOFF_ATTACHMENT_LIMIT',
        );
      }
      const context = (field) =>
        attachmentContext(canonicalHandoffId, sectionId, attachmentId.toString(), field);
      await HandoffAttachment.create([{
        _id: attachmentId,
        handoffId,
        sectionId,
        metadataEncrypted: encryptScopedSecret(
          JSON.stringify({ name: safeName, contentType }),
          context('metadata'),
        ),
        payloadEncrypted: encryptScopedBytes(bytes, context('content')),
        uploadId,
        uploadFingerprint,
        size: bytes.length,
        expiresAt: updated.expiresAt,
      }], { session: dbSession });
    });
  } finally {
    await dbSession.endSession();
  }
  return { id: attachmentId.toString(), sectionId, size: bytes.length };
};

const downloadHandoffAttachmentService = async (rawToken) => {
  if (typeof rawToken !== 'string' || rawToken.length < 40) {
    throw new ServiceError('This attachment link has expired or is no longer available', 'HANDOFF_ATTACHMENT_UNAVAILABLE');
  }
  const now = new Date();
  const token = await HandoffAttachmentToken.findOne({
    tokenHash: hashToken(rawToken),
    expiresAt: { $gt: now },
  }).lean();
  if (!token) {
    throw new ServiceError('This attachment link has expired or is no longer available', 'HANDOFF_ATTACHMENT_UNAVAILABLE');
  }
  const handoff = await Handoff.findOne({
    _id: token.handoffId,
    status: { $in: ['active', 'viewed'] },
    expiresAt: { $gt: now },
    'openedRecipients.recipientIndex': token.recipientIndex,
  }).lean();
  if (!handoff) {
    throw new ServiceError('This attachment link has expired or is no longer available', 'HANDOFF_ATTACHMENT_UNAVAILABLE');
  }
  const recipientEmail = getRecipientEmails(handoff)[token.recipientIndex];
  const audienceHash = recipientEmail ? recipientAudienceHash(recipientEmail) : null;
  const attachment = await HandoffAttachment.findOne({
    _id: token.attachmentId,
    handoffId: token.handoffId,
  }).lean();
  if (!attachment || !audienceHash ||
    !(handoff.sections || []).some((section) =>
      section.sectionId === attachment.sectionId && section.recipientHashes.includes(audienceHash))) {
    throw new ServiceError('This attachment link has expired or is no longer available', 'HANDOFF_ATTACHMENT_UNAVAILABLE');
  }
  try {
    const context = (field) =>
      attachmentContext(handoff._id.toString(), attachment.sectionId, attachment._id.toString(), field);
    const metadata = JSON.parse(decryptScopedSecret(attachment.metadataEncrypted, context('metadata')));
    const bytes = decryptScopedBytes(attachment.payloadEncrypted, context('content'));
    if (!['application/pdf', 'image/png', 'image/jpeg'].includes(metadata.contentType)) {
      throw new Error('Unsupported stored attachment type');
    }
    return { name: metadata.name, contentType: metadata.contentType, bytes };
  } catch {
    throw new ServiceError('This attachment could not be opened', 'HANDOFF_DECRYPTION_FAILED');
  }
};

const getHandoffDeliveryStatusService = async (ownerId, handoffId) => {
  assertOwnerId(ownerId);
  assertHandoffId(handoffId);

  const handoff = await Handoff.exists({ _id: handoffId, ownerId });
  if (!handoff) {
    throw new ServiceError('Handoff not found', 'HANDOFF_NOT_FOUND');
  }

  const jobs = await EmailOutbox.find({ aggregateId: handoffId, type: 'handoff-shared' })
    .sort({ recipientIndex: 1, createdAt: -1, _id: -1 })
    .select('recipientEmail recipientIndex status attempts nextAttemptAt sentAt completedAt lastError providerMessageId')
    .lean();

  const latestJobsByRecipient = new Map();
  for (const job of jobs) {
    if (!latestJobsByRecipient.has(job.recipientIndex)) {
      latestJobsByRecipient.set(job.recipientIndex, job);
    }
  }
  const recipients = [...latestJobsByRecipient.values()];

  return recipients.length ? { recipients } : { status: 'not-shared' };
};

const updateHandoffService = async (ownerId, handoffId, updates) => {
  assertOwnerId(ownerId);
  assertHandoffId(handoffId);
  const canonicalHandoffId = new mongoose.Types.ObjectId(handoffId).toString();
  const handoff = await Handoff.findOne({ _id: handoffId, ownerId });

  if (!handoff)
    throw new ServiceError('Handoff not found', 'HANDOFF_NOT_FOUND');
  if (handoff.status !== 'draft' || handoff.viewedAt) {
    throw new ServiceError(
      'Only draft handoffs can be edited',
      'HANDOFF_EDIT_CONFLICT',
    );
  }

  const updateData = {};
  const currentSections = handoff.sections || [];
  const currentEmails = getRecipientEmails(handoff);
  const nextEmails = updates.recipientEmails === undefined
    ? currentEmails
    : normalizeEmails(updates.recipientEmails);
  if (updates.recipientEmails !== undefined) {
    validateEmails(nextEmails);
    updateData.recipientEmails = nextEmails;
  }
  if (updates.title !== undefined) {
    const title = normalizeText(updates.title);
    if (!title || title.length > MAX_TITLE_LENGTH) {
      throw new ServiceError('Title must be between 1 and 120 characters', 'HANDOFF_VALIDATION_FAILED');
    }
    updateData.title = title;
  }
  if (updates.expiresAt !== undefined) updateData.expiresAt = parseFutureExpiry(updates.expiresAt);

  if (updates.recipientEmails !== undefined && currentSections.length && updates.sections === undefined) {
    throw new ServiceError(
      'Replace the packet sections when changing its recipients',
      'HANDOFF_SECTION_RECIPIENTS_REQUIRED',
    );
  }
  if (updates.instructions !== undefined) {
    const instructions = normalizeText(updates.instructions);
    if (!instructions || instructions.length > MAX_INSTRUCTIONS_LENGTH) {
      throw new ServiceError('Instructions must be between 1 and 20,000 characters', 'HANDOFF_VALIDATION_FAILED');
    }
    updateData.instructionsEncrypted = encryptHandoff(instructions);
    updateData.sections = [];
  }
  if (updates.sections !== undefined) {
    updateData.instructionsEncrypted = null;
    updateData.sections = prepareSections(updates.sections, nextEmails, canonicalHandoffId);
  }

  const nextSections = updates.sections !== undefined
    ? updateData.sections
    : updates.instructions !== undefined
      ? []
      : currentSections;
  const nextRecipientCount = nextEmails.length;
  const nextOpeningLimit = updates.maxOpenCount === undefined
    ? nextSections.length
      ? nextRecipientCount
      : getOpeningLimit(handoff)
    : updates.maxOpenCount;
  validateOpeningLimit(nextOpeningLimit, nextRecipientCount);
  assertPacketOpeningPolicy(nextSections, nextOpeningLimit, nextRecipientCount);
  if (updates.maxOpenCount !== undefined || (nextSections.length && updates.sections !== undefined)) {
    updateData.maxOpenCount = nextOpeningLimit;
  }
  const replacingSections = updates.sections !== undefined ||
    (updates.instructions !== undefined && currentSections.length > 0);
  if (replacingSections) {
    updateData.attachmentCount = 0;
    updateData.attachmentBytes = 0;
  }
  if (Object.keys(updateData).length === 0) {
    throw new ServiceError(
      'No editable fields were provided',
      'HANDOFF_VALIDATION_FAILED',
    );
  }

  const dbSession = await mongoose.startSession();
  let updated;
  try {
    await dbSession.withTransaction(async () => {
      updated = await Handoff.findOneAndUpdate(
        {
          _id: handoffId,
          ownerId,
          updatedAt: handoff.updatedAt,
          viewedAt: null,
          status: 'draft',
        },
        { $set: updateData },
        { returnDocument: 'after', runValidators: true, session: dbSession },
      );
      if (!updated) {
        throw new ServiceError('Handoff can no longer be edited', 'HANDOFF_EDIT_CONFLICT');
      }
      if (replacingSections) {
        await HandoffAttachment.deleteMany({ handoffId }, { session: dbSession });
      }
    });
  } finally {
    await dbSession.endSession();
  }
  return toOwnerResponse(updated);
};

const shareHandoffService = async (ownerId, handoffId, metadata = {}) => {
  assertOwnerId(ownerId);
  assertHandoffId(handoffId);
  const handoff = await Handoff.findOne({ _id: handoffId, ownerId });

  if (!handoff)
    throw new ServiceError('Handoff not found', 'HANDOFF_NOT_FOUND');
  if (!['draft', 'active'].includes(handoff.status) || handoff.viewedAt || getOpenedRecipients(handoff).length >= getOpeningLimit(handoff)) {
    throw new ServiceError(
      'This handoff cannot be shared',
      'HANDOFF_SHARE_CONFLICT',
    );
  }
  if (handoff.expiresAt <= new Date()) {
    await Handoff.updateOne(
      { _id: handoff._id },
      { $set: { status: 'expired' } },
    );
    throw new ServiceError('This handoff has expired', 'HANDOFF_EXPIRED');
  }

  const recipientEmails = getRecipientEmails(handoff);
  const maxOpenCount = getOpeningLimit(handoff);
  const recipientTokens = recipientEmails.map((_, recipientIndex) => {
    const rawToken = createRawHandoffToken();
    return { recipientIndex, rawToken, tokenHash: hashToken(rawToken) };
  });
  const tokenBatchKey = hashToken(recipientTokens.map(({ tokenHash }) => tokenHash).join(':'));

  const dbSession = await mongoose.startSession();
  let sharedHandoff;

  try {
    await dbSession.withTransaction(async () => {
      await HandoffToken.deleteMany({ handoffId: handoff._id }, { session: dbSession });
      await HandoffAttachmentToken.deleteMany({ handoffId: handoff._id }, { session: dbSession });
      await HandoffToken.create(
        recipientTokens.map(({ recipientIndex, tokenHash }) => ({
          handoffId: handoff._id,
          recipientIndex,
          tokenHash,
          expiresAt: handoff.expiresAt,
        })),
        { session: dbSession, ordered: true },
      );

      await enqueueHandoffEmails({
        handoffId: handoff._id,
        recipientEmails,
        title: handoff.title,
        redemptionUrls: recipientTokens.map(({ rawToken }) =>
          `${env.clientUrl}/redeem/${encodeURIComponent(rawToken)}`,
        ),
        expiresAt: handoff.expiresAt,
        maxOpenCount,
        idempotencyKey: `${handoff._id}:${tokenBatchKey}`,
        dbSession,
      });

      sharedHandoff = await Handoff.findOneAndUpdate(
        {
          _id: handoff._id,
          ownerId,
          updatedAt: handoff.updatedAt,
          viewedAt: null,
          status: { $in: ['draft', 'active'] },
          expiresAt: { $gt: new Date() },
          $expr: {
            $lt: [
              { $size: { $ifNull: ['$openedRecipients', []] } },
              { $ifNull: ['$maxOpenCount', 1] },
            ],
          },
        },
        {
          $set: {
            status: 'active',
            sharedAt: new Date(),
            recipientTrackingEnabled: true,
          },
        },
        { returnDocument: 'after', session: dbSession },
      );

      if (!sharedHandoff) {
        throw new ServiceError('Handoff could not be shared', 'HANDOFF_SHARE_FAILED');
      }

      await addEvent(
        handoff._id,
        'shared',
        metadata,
        dbSession,
      );
      await recordAuditEvent({ actorId: ownerId, action: 'handoff.shared', dbSession });
    });
  } finally {
    await dbSession.endSession();
  }

  return toOwnerResponse(sharedHandoff);
};

const revokeHandoffService = async (ownerId, handoffId, metadata = {}) => {
  assertOwnerId(ownerId);
  assertHandoffId(handoffId);
  const dbSession = await mongoose.startSession();
  let updated;

  try {
    await dbSession.withTransaction(async () => {
      updated = await Handoff.findOneAndUpdate(
        { _id: handoffId, ownerId, status: { $ne: 'revoked' } },
        { $set: { status: 'revoked', revokedAt: new Date() } },
        { returnDocument: 'after', session: dbSession },
      );

      if (!updated) {
        throw new ServiceError(
          'Handoff not found or already revoked',
          'HANDOFF_NOT_FOUND',
        );
      }

      await HandoffToken.updateMany(
        { handoffId, usedAt: null, revokedAt: null },
        { $set: { revokedAt: new Date() } },
        { session: dbSession },
      );
      await HandoffAttachmentToken.deleteMany({ handoffId }, { session: dbSession });
      await HandoffAttachment.deleteMany({ handoffId }, { session: dbSession });
      await Handoff.updateOne(
        { _id: handoffId },
        { $set: { attachmentCount: 0, attachmentBytes: 0 } },
        { session: dbSession },
      );
      await addEvent(handoffId, 'revoked', metadata, dbSession);
      await recordAuditEvent({ actorId: ownerId, action: 'handoff.revoked', dbSession });
    });
  } finally {
    await dbSession.endSession();
  }

  return toOwnerResponse(updated);
};

const redeemHandoffService = async (rawToken, metadata = {}) => {
  if (typeof rawToken !== 'string' || rawToken.length < 40) {
    throw new ServiceError(
      'Invalid or unavailable handoff',
      'HANDOFF_UNAVAILABLE',
    );
  }

  const dbSession = await mongoose.startSession();
  let handoff;
  let instructions;
  let sections = [];
  let attachments = [];
  let redeemedAt;

  try {
    await dbSession.withTransaction(async () => {
      const token = await HandoffToken.findOneAndUpdate(
        {
          tokenHash: hashToken(rawToken),
          usedAt: null,
          revokedAt: null,
          expiresAt: { $gt: new Date() },
        },
        { $set: { usedAt: new Date() } },
        { returnDocument: 'after', session: dbSession },
      );

      if (!token) {
        throw new ServiceError('Invalid or unavailable handoff', 'HANDOFF_UNAVAILABLE');
      }

      const openedAt = new Date();
      redeemedAt = openedAt;
      const openCount = { $size: { $ifNull: ['$openedRecipients', []] } };
      const openingLimit = { $ifNull: ['$maxOpenCount', 1] };
      const handoffFilter = {
        _id: token.handoffId,
        status: { $in: ['draft', 'active'] },
        expiresAt: { $gt: openedAt },
        $expr: { $lt: [openCount, openingLimit] },
      };
      if (Number.isInteger(token.recipientIndex)) {
        handoffFilter['openedRecipients.recipientIndex'] = { $ne: token.recipientIndex };
      }
      handoff = await Handoff.findOneAndUpdate(
        handoffFilter,
        [{
          $set: {
            openedRecipients: {
              $concatArrays: [
                { $ifNull: ['$openedRecipients', []] },
                [{
                  recipientIndex: Number.isInteger(token.recipientIndex) ? token.recipientIndex : null,
                  openedAt,
                }],
              ],
            },
            viewedAt: { $ifNull: ['$viewedAt', openedAt] },
            viewedRecipientIndex: {
              $ifNull: [
                '$viewedRecipientIndex',
                Number.isInteger(token.recipientIndex) ? token.recipientIndex : null,
              ],
            },
            status: {
              $cond: [
                { $gte: [{ $add: [openCount, 1] }, openingLimit] },
                'viewed',
                'active',
              ],
            },
            updatedAt: openedAt,
          },
        }],
        { returnDocument: 'after', session: dbSession, timestamps: false, updatePipeline: true },
      );

      if (!handoff) {
        throw new ServiceError('Invalid or unavailable handoff', 'HANDOFF_UNAVAILABLE');
      }

      try {
        if (handoff.sections?.length) {
          const recipientEmail = getRecipientEmails(handoff)[token.recipientIndex];
          if (!recipientEmail) throw new Error('Recipient is unavailable');
          const audienceHash = recipientAudienceHash(recipientEmail);
          const allowedSections = handoff.sections.filter((section) =>
            section.recipientHashes.includes(audienceHash));
          sections = allowedSections.map((section) => ({
            ...JSON.parse(decryptScopedSecret(
              section.contentEncrypted,
              sectionContext(handoff._id.toString(), section.sectionId),
            )),
            sectionId: section.sectionId,
          }));
          if (!sections.length) throw new Error('No sections are assigned to this recipient');

          const allowedSectionIds = allowedSections.map(({ sectionId }) => sectionId);
          const files = await HandoffAttachment.find({
            handoffId: handoff._id,
            sectionId: { $in: allowedSectionIds },
          }).session(dbSession).lean();
          const grants = files.map((file) => {
            const rawAttachmentToken = createRawHandoffToken();
            const grantContext = (field) =>
              attachmentContext(handoff._id.toString(), file.sectionId, file._id.toString(), field);
            const fileMetadata = JSON.parse(decryptScopedSecret(file.metadataEncrypted, grantContext('metadata')));
            return {
              file,
              rawToken: rawAttachmentToken,
              output: {
                id: file._id.toString(),
                name: fileMetadata.name,
                contentType: fileMetadata.contentType,
                size: file.size,
                downloadToken: rawAttachmentToken,
                sectionId: file.sectionId,
              },
            };
          });
          if (grants.length) {
            await HandoffAttachmentToken.create(grants.map(({ file, rawToken }) => ({
              handoffId: handoff._id,
              attachmentId: file._id,
              recipientIndex: token.recipientIndex,
              tokenHash: hashToken(rawToken),
              expiresAt: handoff.expiresAt,
            })), { session: dbSession, ordered: true });
          }
          attachments = grants.map(({ output }) => output);
          instructions = '';
        } else {
          instructions = decryptHandoff(handoff.instructionsEncrypted);
        }
      } catch {
        throw new ServiceError(
          'Handoff could not be opened',
          'HANDOFF_DECRYPTION_FAILED',
        );
      }

      await addEvent(handoff._id, 'viewed', metadata, dbSession);
      await recordAuditEvent({ action: 'handoff.redeemed', dbSession });
    });
  } finally {
    await dbSession.endSession();
  }

  return {
    title: handoff.title,
    instructions,
    sections,
    attachments,
    expiresAt: handoff.expiresAt,
    viewedAt: redeemedAt,
  };
};

export {
  createHandoffService,
  getHandoffsService,
  getHandoffService,
  getHandoffDeliveryStatusService,
  updateHandoffService,
  shareHandoffService,
  revokeHandoffService,
  redeemHandoffService,
  uploadHandoffAttachmentService,
  downloadHandoffAttachmentService,
};

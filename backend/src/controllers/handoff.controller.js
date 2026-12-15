import {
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
} from '../services/handoff.service.js';
import getRequestMetadata from '../utils/request-metadata.js';
import { schemas, parseBody } from '../validation/schemas.js';

const createHandoff = async (req, res) => {
  const body = parseBody(req, schemas.createHandoff);

  const handoff = await createHandoffService({
    ownerId: req.userId,
    title: body.title,
    instructions: body.instructions,
    sections: body.sections,
    recipientEmails: body.recipientEmails ?? body.recipientEmail,
    maxOpenCount: body.maxOpenCount,
    expiresAt: body.expiresAt,
  });

  return res.status(201).json({
    message: 'Handoff created successfully',
    handoff,
  });
};

const getHandoffs = async (req, res) => {
  const handoffs = await getHandoffsService(req.userId);
  return res.status(200).json({ handoffs });
};

const getHandoff = async (req, res) => {
  const handoff = await getHandoffService(req.userId, req.params.id);
  return res.status(200).json({ handoff });
};

const getHandoffDeliveryStatus = async (req, res) => {
  const delivery = await getHandoffDeliveryStatusService(
    req.userId,
    req.params.id,
  );

  return res.status(200).json({ delivery });
};

const updateHandoff = async (req, res) => {
  const body = parseBody(req, schemas.updateHandoff);
  const updates = { ...body };
  if (updates.recipientEmail !== undefined) {
    updates.recipientEmails = updates.recipientEmail;
    delete updates.recipientEmail;
  }

  const handoff = await updateHandoffService(
    req.userId,
    req.params.id,
    updates,
  );

  return res.status(200).json({
    message: 'Handoff updated successfully',
    handoff,
  });
};

const shareHandoff = async (req, res) => {
  const handoff = await shareHandoffService(
    req.userId,
    req.params.id,
    getRequestMetadata(req),
  );

  return res.status(200).json({
    message: 'Handoff shared successfully',
    handoff,
  });
};

const revokeHandoff = async (req, res) => {
  const handoff = await revokeHandoffService(
    req.userId,
    req.params.id,
    getRequestMetadata(req),
  );

  return res.status(200).json({
    message: 'Handoff revoked successfully',
    handoff,
  });
};

const redeemHandoff = async (req, res) => {
  const handoff = await redeemHandoffService(
    req.params.token,
    getRequestMetadata(req),
  );

  return res.status(200).set('Cache-Control', 'no-store').json({
    message: 'Handoff redeemed successfully',
    handoff,
  });
};

const uploadHandoffAttachment = async (req, res) => {
  const encodedName = req.get('X-Attachment-Name') || '';
  let name;
  try { name = decodeURIComponent(encodedName); }
  catch { name = ''; }
  const attachment = await uploadHandoffAttachmentService({
    ownerId: req.userId,
    handoffId: req.params.id,
    sectionId: req.params.sectionId,
    uploadId: req.get('X-Upload-Id'),
    name,
    bytes: req.body,
  });
  return res.status(201).json({ message: 'Attachment encrypted and saved', attachment });
};

const downloadHandoffAttachment = async (req, res) => {
  const attachment = await downloadHandoffAttachmentService(req.params.token);
  const encodedName = encodeURIComponent(attachment.name).replace(/[!'()*]/g, (character) =>
    '%' + character.charCodeAt(0).toString(16).toUpperCase());
  return res
    .status(200)
    .set({
      'Cache-Control': 'no-store',
      'X-Content-Type-Options': 'nosniff',
      'Content-Security-Policy': "default-src 'none'; sandbox",
      'Content-Disposition': 'attachment; filename*=UTF-8' + String.fromCharCode(39, 39) + encodedName,
    })
    .type(attachment.contentType)
    .send(attachment.bytes);
};

export {
  createHandoff,
  getHandoffs,
  getHandoff,
  getHandoffDeliveryStatus,
  updateHandoff,
  shareHandoff,
  revokeHandoff,
  redeemHandoff,
  uploadHandoffAttachment,
  downloadHandoffAttachment,
};

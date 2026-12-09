import {
  createHandoffService,
  getHandoffsService,
  getHandoffService,
  getHandoffDeliveryStatusService,
  updateHandoffService,
  shareHandoffService,
  revokeHandoffService,
  redeemHandoffService,
} from '../services/handoff.service.js';
import getRequestMetadata from '../utils/request-metadata.js';
import { schemas, parseBody } from '../validation/schemas.js';

const createHandoff = async (req, res) => {
  const body = parseBody(req, schemas.createHandoff);

  const handoff = await createHandoffService({
    ownerId: req.userId,
    title: body.title,
    instructions: body.instructions,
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

export {
  createHandoff,
  getHandoffs,
  getHandoff,
  getHandoffDeliveryStatus,
  updateHandoff,
  shareHandoff,
  revokeHandoff,
  redeemHandoff,
};

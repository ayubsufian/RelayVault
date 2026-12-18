import {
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
} from '../services/safety-check-in.service.js';
import { schemas, parseBody } from '../validation/schemas.js';

const getSafetyCheckIn = async (req, res) => {
  const checkIn = await listSafetyCheckInService(req.userId);
  return res.status(200).set('Cache-Control', 'no-store').json({ checkIn });
};

const updateSafetyCheckIn = async (req, res) => {
  const body = parseBody(req, schemas.updateSafetyCheckIn);
  const checkIn = await updateSafetyCheckInService(req.userId, body);
  return res.status(200).set('Cache-Control', 'no-store').json({ checkIn });
};

const addSafetyContact = async (req, res) => {
  const body = parseBody(req, schemas.addSafetyContact);
  const checkIn = await addSafetyContactService(req.userId, body.email);
  return res.status(201).set('Cache-Control', 'no-store').json({ checkIn, message: 'Confirmation email queued' });
};

const confirmSafetyContact = async (req, res) => {
  const body = parseBody(req, schemas.confirmSafetyContact);
  const result = await confirmSafetyContactService(body.token);
  return res.status(200).set('Cache-Control', 'no-store').json(result);
};

const resendSafetyContactConfirmation = async (req, res) => {
  const checkIn = await resendSafetyContactConfirmationService(req.userId, req.params.contactId);
  return res.status(200).set('Cache-Control', 'no-store').json({ checkIn, message: 'Confirmation email queued' });
};

const removeSafetyContact = async (req, res) => {
  const checkIn = await removeSafetyContactService(req.userId, req.params.contactId);
  return res.status(200).set('Cache-Control', 'no-store').json({ checkIn });
};

const markSafetyCheckInOk = async (req, res) => {
  const checkIn = await markSafetyCheckInOkService(req.userId);
  return res.status(200).set('Cache-Control', 'no-store').json({ checkIn });
};

const snoozeSafetyCheckIn = async (req, res) => {
  const body = parseBody(req, schemas.snoozeSafetyCheckIn);
  const checkIn = await snoozeSafetyCheckInService(req.userId, body.hours);
  return res.status(200).set('Cache-Control', 'no-store').json({ checkIn });
};

const pauseSafetyCheckIn = async (req, res) => {
  const body = parseBody(req, schemas.pauseSafetyCheckIn);
  const checkIn = await pauseSafetyCheckInService(req.userId, body.resumeAt ?? null);
  return res.status(200).set('Cache-Control', 'no-store').json({ checkIn });
};

const resumeSafetyCheckIn = async (req, res) => {
  const checkIn = await resumeSafetyCheckInService(req.userId);
  return res.status(200).set('Cache-Control', 'no-store').json({ checkIn });
};

const redeemSafetyRelease = async (req, res) => {
  const handoff = await redeemSafetyReleaseService(req.params.token);
  return res.status(200).set('Cache-Control', 'no-store').json({ handoff });
};

const uploadSafetyCheckInAttachment = async (req, res) => {
  const encodedName = req.get('X-Attachment-Name') || '';
  let name;
  try { name = decodeURIComponent(encodedName); }
  catch { name = ''; }
  const attachment = await uploadSafetyCheckInAttachmentService({
    ownerId: req.userId,
    name,
    uploadId: req.get('X-Upload-Id'),
    bytes: req.body,
  });
  return res.status(201).set('Cache-Control', 'no-store').json({ attachment });
};

const removeSafetyCheckInAttachment = async (req, res) => {
  await removeSafetyCheckInAttachmentService(req.userId, req.params.attachmentId);
  return res.status(200).set('Cache-Control', 'no-store').json({ removed: true });
};

const downloadSafetyCheckInAttachment = async (req, res) => {
  const attachment = await downloadSafetyCheckInAttachmentService(req.params.token, req.params.attachmentId);
  const encodedName = encodeURIComponent(attachment.name).replace(/[!'()*]/g, (character) =>
    '%' + character.charCodeAt(0).toString(16).toUpperCase());
  return res.status(200).set({
    'Cache-Control': 'no-store',
    'X-Content-Type-Options': 'nosniff',
    'Content-Security-Policy': "default-src 'none'; sandbox",
    'Content-Disposition': 'attachment; filename*=UTF-8' + String.fromCharCode(39, 39) + encodedName,
  }).type(attachment.contentType).send(attachment.bytes);
};

export {
  getSafetyCheckIn,
  updateSafetyCheckIn,
  addSafetyContact,
  confirmSafetyContact,
  resendSafetyContactConfirmation,
  removeSafetyContact,
  markSafetyCheckInOk,
  snoozeSafetyCheckIn,
  pauseSafetyCheckIn,
  resumeSafetyCheckIn,
  redeemSafetyRelease,
  uploadSafetyCheckInAttachment,
  removeSafetyCheckInAttachment,
  downloadSafetyCheckInAttachment,
};

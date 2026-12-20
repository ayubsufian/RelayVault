import express, { Router } from 'express';
import {
  createHandoff,
  getHandoffs,
  getHandoff,
  getHandoffDeliveryStatus,
  updateHandoff,
  revokeHandoff,
  shareHandoff,
  redeemHandoff,
  uploadHandoffAttachment,
  downloadHandoffAttachment,
} from '../controllers/handoff.controller.js';
import { deleteHandoff } from '../controllers/instruction.controller.js';
import requireAuth from '../middleware/auth.middleware.js';
import requireRecentAuth from '../middleware/recent-auth.middleware.js';
import { handoffLimiter } from '../middleware/rate-limit.middleware.js';

const router = Router();

router.post('/', requireAuth, createHandoff);
router.get('/', requireAuth, getHandoffs);
router.get('/attachments/:token', handoffLimiter, downloadHandoffAttachment);
router.post('/redeem/:token', handoffLimiter, redeemHandoff);
router.post('/:id/sections/:sectionId/attachments', requireAuth, handoffLimiter, express.raw({ type: 'application/octet-stream', limit: '5mb' }), uploadHandoffAttachment);
router.get('/:id/delivery', requireAuth, getHandoffDeliveryStatus);
router.get('/:id', requireAuth, getHandoff);
router.patch('/:id', requireAuth, requireRecentAuth, updateHandoff);
router.post('/:id/share', requireAuth, requireRecentAuth, handoffLimiter, shareHandoff);
router.post('/:id/resend', requireAuth, requireRecentAuth, handoffLimiter, shareHandoff);
router.post('/:id/revoke', requireAuth, requireRecentAuth, revokeHandoff);
router.delete('/:id', requireAuth, requireRecentAuth, deleteHandoff);

export default router;

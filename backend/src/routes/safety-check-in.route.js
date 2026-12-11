import { Router } from 'express';
import {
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
} from '../controllers/safety-check-in.controller.js';
import requireAuth from '../middleware/auth.middleware.js';
import requireRecentAuth from '../middleware/recent-auth.middleware.js';
import { recoveryLimiter } from '../middleware/rate-limit.middleware.js';
import { SafetyCheckIn } from '../models/safety-check-in.model.js';

const router = Router();

// A first save creates an inactive setup draft. Once it exists, keep step-up
// authentication on every schedule change because the instructions are sensitive.
const requireRecentAuthForExistingSchedule = async (req, res, next) => {
  const existingSchedule = await SafetyCheckIn.exists({ ownerId: req.userId });
  if (existingSchedule) return requireRecentAuth(req, res, next);
  return next();
};

router.post('/contacts/confirm', recoveryLimiter, confirmSafetyContact);
router.post('/redeem/:token', recoveryLimiter, redeemSafetyRelease);
router.get('/', requireAuth, getSafetyCheckIn);
router.put('/', requireAuth, requireRecentAuthForExistingSchedule, updateSafetyCheckIn);
router.post('/contacts', requireAuth, requireRecentAuth, recoveryLimiter, addSafetyContact);
router.post('/contacts/:contactId/resend', requireAuth, requireRecentAuth, recoveryLimiter, resendSafetyContactConfirmation);
router.delete('/contacts/:contactId', requireAuth, requireRecentAuth, removeSafetyContact);
router.post('/check-in', requireAuth, markSafetyCheckInOk);
router.post('/snooze', requireAuth, snoozeSafetyCheckIn);
router.post('/pause', requireAuth, pauseSafetyCheckIn);
router.post('/resume', requireAuth, resumeSafetyCheckIn);

export default router;

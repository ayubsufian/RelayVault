import express, { Router } from 'express';
import {
  loginUser,
  registerUser,
  logoutUser,
  refreshAccessToken,
  logoutAllSessions,
  getCurrentUser,
  updateProfile,
  uploadProfilePicture,
  getProfilePicture,
  removeProfilePicture,
  getPendingEmailChange,
  requestEmailChange,
  cancelEmailChange,
  confirmEmailChange,
  forgotPassword,
  resetPassword,
  changePassword,
  verifyEmail,
  resendVerificationEmail,
  googleLogin,
  googleCallback,
  exchangeGoogleLogin,
  googleLinkStart,
  googleLinkCallback,
  startMfaSetupWithGoogle,
  startMfaSetupWithPassword,
  confirmMfaSetup,
  regenerateRecoveryCodes,
  verifyMfa,
  startMfaReplacement,
  confirmMfaReplacement,
  disableMfa,
  startGoogleMfaReauth,
  completeGoogleMfaReauth,
} from '../controllers/auth.controller.js';
import requireAuth from '../middleware/auth.middleware.js';
import requireRecentAuth from '../middleware/recent-auth.middleware.js';
import requireMfaReauth from '../middleware/mfa-reauth.middleware.js';
import {
  authLimiter,
  profilePictureLimiter,
  mfaLimiter,
  recoveryLimiter,
} from '../middleware/rate-limit.middleware.js';

const router = Router();

// Account registration and login
router.post('/register', authLimiter, registerUser);
router.post('/login', authLimiter, loginUser);

// Session lifecycle
router.post('/refresh', authLimiter, refreshAccessToken);
router.post('/logout', logoutUser);
router.post('/logout-all', requireAuth, logoutAllSessions);
router.get('/me', requireAuth, getCurrentUser);
router.patch('/profile', requireAuth, authLimiter, updateProfile);
router.post(
  '/profile-picture',
  requireAuth,
  profilePictureLimiter,
  express.raw({ type: ['image/jpeg', 'image/png', 'image/webp'], limit: '5mb' }),
  uploadProfilePicture,
);
router.get('/profile-picture', requireAuth, getProfilePicture);
router.delete('/profile-picture', requireAuth, profilePictureLimiter, removeProfilePicture);
router.get('/email-change', requireAuth, getPendingEmailChange);
router.post('/email-change', requireAuth, requireRecentAuth, authLimiter, requestEmailChange);
router.delete('/email-change', requireAuth, cancelEmailChange);
router.post('/email-change/confirm', recoveryLimiter, confirmEmailChange);

// Password and email verification
router.post('/forgot-password', recoveryLimiter, forgotPassword);
router.post('/reset-password', recoveryLimiter, resetPassword);
router.patch('/change-password', requireAuth, changePassword);
router.post('/verify-email', recoveryLimiter, verifyEmail);
router.post('/resend-verification', recoveryLimiter, resendVerificationEmail);

// Google OAuth
router.get('/google', googleLogin);
router.get('/google/callback', googleCallback);
router.post('/google/exchange', authLimiter, exchangeGoogleLogin);
router.post('/google/link', requireAuth, googleLinkStart);
router.get('/google/link/callback', googleLinkCallback);

// MFA setup and lifecycle
router.post(
  '/mfa/setup/password',
  requireAuth,
  requireRecentAuth,
  startMfaSetupWithPassword,
);
router.post(
  '/mfa/setup/google',
  requireAuth,
  requireRecentAuth,
  requireMfaReauth,
  startMfaSetupWithGoogle,
);
router.post('/mfa/confirm', requireAuth, requireRecentAuth, confirmMfaSetup);
router.post('/mfa/verify', mfaLimiter, verifyMfa);
router.post(
  '/mfa/replace/start',
  requireAuth,
  requireRecentAuth,
  startMfaReplacement,
);
router.post(
  '/mfa/replace/confirm',
  requireAuth,
  requireRecentAuth,
  confirmMfaReplacement,
);
router.post('/mfa/disable', requireAuth, requireRecentAuth, disableMfa);
router.post(
  '/mfa/recovery-codes/regenerate',
  requireAuth,
  requireRecentAuth,
  mfaLimiter,
  regenerateRecoveryCodes,
);

// Google MFA reauthentication
router.post('/google/mfa-reauth', authLimiter, requireAuth, requireRecentAuth, startGoogleMfaReauth);
router.get('/google/mfa-reauth/callback', authLimiter, completeGoogleMfaReauth);

export default router;

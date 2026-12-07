import { User } from '../models/user.model.js';
import { Session } from '../models/session.model.js';
import { PasswordReset } from '../models/password-reset.model.js';
import { EmailVerification } from '../models/email-verification.model.js';
import { EmailChange } from '../models/email-change.model.js';
import { EmailOutbox } from '../models/email-outbox.model.js';
import { OAuthLink } from '../models/oauth-link.model.js';
import { MfaFactor } from '../models/mfa-factor.model.js';
import { MfaChallenge } from '../models/mfa-challenge.model.js';
import { MfaReauthGrant } from '../models/mfa-reauth-grant.model.js';
import { MfaRecoveryCode } from '../models/mfa-recovery-code.model.js';
import { GoogleLoginGrant } from '../models/google-login-grant.model.js';
import {
  enqueuePasswordResetEmail,
  enqueueVerificationEmail,
  enqueueEmailChangeVerificationEmail,
  enqueueEmailChangeNoticeEmail,
  enqueueMfaChangedEmail,
} from './email-outbox.service.js';
import { env } from '../config/env.js';
import jwt from 'jsonwebtoken';
import crypto from 'crypto';
import { OAuth2Client } from 'google-auth-library';
import ServiceError from '../utils/service-error.js';
import { authenticator } from '../utils/totp.js';
import QRCode from 'qrcode';
import { encryptSecret, decryptSecret } from '../utils/mfa-crypto.js';
import { hashToken } from '../utils/token.js';
import { MFA_ERROR } from '../utils/mfa-errors.js';
import mongoose from 'mongoose';
import { recordAuditEvent } from './audit.service.js';

const sessionDurationMs = (days) => days * 24 * 60 * 60 * 1000;
const SESSION_ABSOLUTE_MS = sessionDurationMs(env.sessionAbsoluteDays);
const SESSION_IDLE_MS = sessionDurationMs(env.sessionIdleDays);
const GOOGLE_LOGIN_GRANT_TTL_MS = 2 * 60 * 1000;
const MFA_CHALLENGE_TTL_MS = 5 * 60 * 1000;
const getAbsoluteExpiry = (session, now) =>
  session.absoluteExpiresAt || new Date(session.createdAt.getTime() + SESSION_ABSOLUTE_MS);
const getIdleExpiry = (session, now) =>
  session.idleExpiresAt || session.expiresAt;
const getEffectiveExpiry = (idleExpiresAt, absoluteExpiresAt) =>
  idleExpiresAt <= absoluteExpiresAt ? idleExpiresAt : absoluteExpiresAt;

const createMfaChallenge = async (userId, authMethods) => {
  const challenge = crypto.randomBytes(32).toString('hex');
  await MfaChallenge.create({
    userId,
    challengeHash: hashToken(challenge),
    authMethods,
    expiresAt: new Date(Date.now() + MFA_CHALLENGE_TTL_MS),
  });
  return challenge;
};

const completeLoginForUser = async (user, authMethods) => {
  const enabledFactor = await MfaFactor.exists({
    userId: user._id,
    enabledAt: { $ne: null },
  });

  if (enabledFactor) {
    return {
      mfaRequired: true,
      mfaChallenge: await createMfaChallenge(user._id, authMethods),
    };
  }

  return createApplicationTokens(user, authMethods);
};

const registerUserService = async (name, email, password) => {
  const exists = await findUserByEmailService(email);

  if (exists) {
    return null;
  }

  let user;

  try {
    const userData = { email, password };
    if (name !== undefined) userData.name = name;
    user = await User.create(userData);
  } catch (error) {
    if (error.code === 11000) return null;
    throw error;
  }

  await sendVerificationEmailService(user);

  return user;
};

const loginUserService = async (email, password) => {
  const user = await findUserByEmailService(email);

  if (!user) {
    return null;
  }

  const passwordMatches = await user.comparePassword(password);

  if (!passwordMatches) {
    return null;
  }

  if (!user.isEmailVerified) {
    return {
      unverified: true,
    };
  }

  return completeLoginForUser(user, ['pwd']);
};

const findUserByEmailService = (email) => {
  return User.findOne({ email: email.toLowerCase() });
};

const refreshAccessTokenService = async (refreshToken) => {
  let payload;

  try {
    payload = jwt.verify(refreshToken, env.refreshTokenSecret);
  } catch {
    return null;
  }

  if (
    typeof payload.auth_time !== 'number' ||
    !Number.isFinite(payload.auth_time) ||
    !Array.isArray(payload.amr) ||
    payload.amr.length === 0 ||
    (payload.sessionVersion !== undefined &&
      (!Number.isSafeInteger(payload.sessionVersion) || payload.sessionVersion < 0))
  ) {
    return null;
  }

  const tokenHash = hashToken(refreshToken);

  const session = await Session.findOne({ tokenHash, userId: payload.sub });

  if (!session) {
    return null;
  }

  if (session.revokedAt) {
    await Session.updateMany(
      { userId: session.userId, revokedAt: null },
      { revokedAt: new Date() },
    );

    return null;
  }

  const now = new Date();
  const absoluteExpiresAt = getAbsoluteExpiry(session, now);
  const idleExpiresAt = getIdleExpiry(session, now);

  if (session.expiresAt <= now || idleExpiresAt <= now || absoluteExpiresAt <= now) {
    return null;
  }

  const user = await User.findById(session.userId);

  const sessionVersion = user?.sessionVersion ?? 0;
  if (!user || sessionVersion !== (payload.sessionVersion ?? 0)) {
    return null;
  }

  const authTime = payload.auth_time;
  const authMethods = payload.amr;

  if (!Number.isFinite(authTime) || authTime > Math.floor(Date.now() / 1000)) {
    return null;
  }

  const accessToken = jwt.sign(
    {
      sub: user._id.toString(),
      auth_time: authTime,
      amr: authMethods,
      sessionVersion,
    },
    env.accessTokenSecret,
    { expiresIn: '15m' },
  );

  const newRefreshToken = createRefreshToken(user._id, authTime, authMethods, sessionVersion);
  const newTokenHash = hashToken(newRefreshToken);

  const dbSession = await mongoose.startSession();

  try {
    let rotated = false;

    await dbSession.withTransaction(async () => {
      const claimedSession = await Session.findOneAndUpdate(
        {
          _id: session._id,
          tokenHash,
          revokedAt: null,
          expiresAt: { $gt: new Date() },
        },
        {
          $set: {
            revokedAt: new Date(),
            replacedByTokenHash: newTokenHash,
          },
        },
        { returnDocument: 'after', session: dbSession },
      );

      if (!claimedSession) {
        await Session.updateMany(
          { userId: session.userId, revokedAt: null },
          { $set: { revokedAt: new Date() } },
          { session: dbSession },
        );
        return;
      }

      await Session.create(
        [
          {
            userId: user._id,
            tokenHash: newTokenHash,
            absoluteExpiresAt,
            idleExpiresAt: getEffectiveExpiry(new Date(now.getTime() + SESSION_IDLE_MS), absoluteExpiresAt),
            expiresAt: getEffectiveExpiry(new Date(now.getTime() + SESSION_IDLE_MS), absoluteExpiresAt),
            lastUsedAt: now,
          },
        ],
        { session: dbSession },
      );
      await recordAuditEvent({
        actorId: user._id,
        action: 'session.refresh-rotated',
        dbSession,
      });

      rotated = true;
    });

    if (!rotated) return null;
  } catch (error) {
    throw new ServiceError(
      'Unable to rotate the session',
      'SESSION_CREATION_FAILED',
      { cause: error },
    );
  } finally {
    await dbSession.endSession();
  }

  return { accessToken, refreshToken: newRefreshToken };
};

const logoutUserService = async (refreshToken) => {
  const tokenHash = hashToken(refreshToken);

  await Session.findOneAndUpdate(
    {
      tokenHash,
      revokedAt: null,
    },
    {
      revokedAt: new Date(),
    },
  );
};

const createRefreshToken = (userId, authTime, authMethods = ['pwd'], sessionVersion = 0) => {
  return jwt.sign(
    {
      sub: userId.toString(),
      jti: crypto.randomUUID(),
      auth_time: authTime,
      amr: authMethods,
      sessionVersion,
    },
    env.refreshTokenSecret,
    { expiresIn: '7d' },
  );
};

const logoutAllSessionsService = async (userId) => {
  const dbSession = await mongoose.startSession();
  try {
    await dbSession.withTransaction(async () => {
      await revokeActiveSessions(userId, dbSession);
    });
  } finally {
    await dbSession.endSession();
  }
};

const getCurrentUserService = (userId) => {
  return User.findById(userId).select('_id name email profilePictureVersion createdAt updatedAt');
};

const updateProfileService = async (userId, name) => {
  const user = await User.findById(userId);
  if (!user) return null;

  user.name = name || undefined;
  await user.save();
  return user;
};

const saveProfilePictureService = (userId, image) => User.findByIdAndUpdate(
  userId,
  { $set: { profilePictureData: image, profilePictureVersion: crypto.randomUUID() } },
  { new: true, runValidators: true },
).select('_id name email profilePictureVersion');

const getProfilePictureService = (userId) => User.findById(userId)
  .select('+profilePictureData profilePictureVersion');

const removeProfilePictureService = (userId) => User.findByIdAndUpdate(
  userId,
  { $unset: { profilePictureData: 1 }, $set: { profilePictureVersion: null } },
  { new: true },
).select('_id name email profilePictureVersion');

const getPendingEmailChangeService = async (userId) =>
  EmailChange.findOne({ userId, expiresAt: { $gt: new Date() } })
    .select('newEmail expiresAt')
    .lean();

const requestEmailChangeService = async (userId, newEmail) => {
  const rawToken = crypto.randomBytes(32).toString('hex');
  const tokenHash = hashToken(rawToken);
  const expiresAt = new Date(Date.now() + 30 * 60 * 1000);
  const dbSession = await mongoose.startSession();
  let pendingChange;

  try {
    await dbSession.withTransaction(async () => {
      const user = await User.findById(userId).session(dbSession);
      if (!user) throw new ServiceError('Account not found', 'EMAIL_CHANGE_ACCOUNT_NOT_FOUND');
      if (user.email === newEmail) {
        throw new ServiceError('This is already your current email address', 'EMAIL_CHANGE_SAME');
      }

      const existingUser = await User.findOne({ email: newEmail }).select('_id').session(dbSession);
      if (existingUser) {
        throw new ServiceError('That email address is already in use', 'EMAIL_CHANGE_CONFLICT');
      }

      const otherPendingChange = await EmailChange.findOne({
        userId: { $ne: userId },
        newEmail,
        expiresAt: { $gt: new Date() },
      }).select('_id').session(dbSession);
      if (otherPendingChange) {
        throw new ServiceError('That email address is already in use', 'EMAIL_CHANGE_CONFLICT');
      }

      const existingChange = await EmailChange.findOne({ userId }).session(dbSession);
      if (existingChange?.expiresAt > new Date()) {
        throw new ServiceError('An email change is already pending', 'EMAIL_CHANGE_PENDING');
      }
      if (existingChange) {
        await EmailChange.deleteOne({ _id: existingChange._id }, { session: dbSession });
        await EmailOutbox.updateMany(
          { aggregateId: userId, type: 'email-change-verification', status: 'pending' },
          { $set: { status: 'cancelled', completedAt: new Date(), lockedAt: null } },
          { session: dbSession },
        );
      }

      const [change] = await EmailChange.create([{
        userId,
        newEmail,
        tokenHash,
        expiresAt,
      }], { session: dbSession });

      await enqueueEmailChangeVerificationEmail({
        aggregateId: user._id,
        recipientEmail: newEmail,
        rawToken,
        idempotencyKey: `email-change-verification:${change._id}`,
        dbSession,
      });
      pendingChange = { newEmail, expiresAt };
    });

    return pendingChange;
  } catch (error) {
    if (error instanceof ServiceError) throw error;
    if (error.code === 11000 && error.keyPattern?.userId) {
      throw new ServiceError('An email change is already pending', 'EMAIL_CHANGE_PENDING', { cause: error });
    }
    throw new ServiceError('Email change confirmation could not be queued', 'EMAIL_DELIVERY_FAILED', { cause: error });
  } finally {
    await dbSession.endSession();
  }
};

const cancelEmailChangeService = async (userId) => {
  const dbSession = await mongoose.startSession();
  try {
    let cancelled = false;
    await dbSession.withTransaction(async () => {
      const change = await EmailChange.findOne({ userId }).session(dbSession);
      if (!change) return;

      await EmailChange.deleteOne({ _id: change._id }, { session: dbSession });
      await EmailOutbox.updateMany(
        { aggregateId: userId, type: 'email-change-verification', status: 'pending' },
        { $set: { status: 'cancelled', completedAt: new Date(), lockedAt: null } },
        { session: dbSession },
      );
      cancelled = true;
    });
    return cancelled;
  } finally {
    await dbSession.endSession();
  }
};

const confirmEmailChangeService = async (rawToken) => {
  const dbSession = await mongoose.startSession();
  let confirmedUserId = null;

  try {
    await dbSession.withTransaction(async () => {
      const now = new Date();
      const change = await EmailChange.findOneAndDelete(
        { tokenHash: hashToken(rawToken), expiresAt: { $gt: now } },
        { session: dbSession },
      );
      if (!change) return;

      const user = await User.findById(change.userId).session(dbSession);
      if (!user) return;

      const addressOwner = await User.findOne({ email: change.newEmail, _id: { $ne: user._id } })
        .select('_id')
        .session(dbSession);
      if (addressOwner) {
        throw new ServiceError('That email address is already in use', 'EMAIL_CHANGE_CONFLICT');
      }

      const previousEmail = user.email;
      user.email = change.newEmail;
      user.isEmailVerified = true;
      await user.save({ session: dbSession });
      await revokeActiveSessions(user._id, dbSession);
      await PasswordReset.deleteMany({ userId: user._id }, { session: dbSession });
      await EmailVerification.deleteMany({ userId: user._id }, { session: dbSession });
      await EmailOutbox.updateMany(
        { aggregateId: user._id, type: { $in: ['password-reset', 'email-verification'] }, status: 'pending' },
        { $set: { status: 'cancelled', completedAt: now, lockedAt: null } },
        { session: dbSession },
      );
      await enqueueEmailChangeNoticeEmail({
        aggregateId: user._id,
        recipientEmail: previousEmail,
        newEmail: change.newEmail,
        idempotencyKey: `email-change-notice:${change._id}`,
        dbSession,
      });
      confirmedUserId = user._id.toString();
    });
    return confirmedUserId ? { userId: confirmedUserId } : null;
  } catch (error) {
    if (error instanceof ServiceError) throw error;
    if (error.code === 11000 && error.keyPattern?.email) {
      throw new ServiceError('That email address is already in use', 'EMAIL_CHANGE_CONFLICT', { cause: error });
    }
    throw error;
  } finally {
    await dbSession.endSession();
  }
};

const requestPasswordResetService = async (email) => {
  const user = await findUserByEmailService(email);

  if (!user) {
    return null;
  }

  const rawToken = crypto.randomBytes(32).toString('hex');
  const tokenHash = hashToken(rawToken);
  const dbSession = await mongoose.startSession();

  try {
    await dbSession.withTransaction(async () => {
      await PasswordReset.deleteMany({ userId: user._id }, { session: dbSession });

      const [resetRequest] = await PasswordReset.create([{
        userId: user._id,
        tokenHash,
        expiresAt: new Date(Date.now() + 15 * 60 * 1000),
      }], { session: dbSession });

      await enqueuePasswordResetEmail({
        aggregateId: user._id,
        recipientEmail: user.email,
        rawToken,
        idempotencyKey: `password-reset:${resetRequest._id}`,
        dbSession,
      });
    });
  } catch (error) {
    throw new ServiceError(
      'Password reset email could not be queued',
      'EMAIL_DELIVERY_FAILED',
      { cause: error },
    );
  } finally {
    await dbSession.endSession();
  }
};

const resetPasswordService = async (rawToken, newPassword) => {
  const dbSession = await mongoose.startSession();

  try {
    let success = false;

    await dbSession.withTransaction(async () => {
      const resetRequest = await PasswordReset.findOneAndUpdate(
        {
          tokenHash: hashToken(rawToken),
          usedAt: null,
          expiresAt: { $gt: new Date() },
        },
        { $set: { usedAt: new Date() } },
        { returnDocument: 'after', session: dbSession },
      );

      if (!resetRequest) return;

      const user = await User.findById(resetRequest.userId).session(dbSession);
      if (!user) return;

      user.password = newPassword;
      await user.save({ session: dbSession });
      await revokeActiveSessions(user._id, dbSession);
      success = true;
    });

    return success;
  } finally {
    await dbSession.endSession();
  }
};

const changePasswordService = async (userId, currentPassword, newPassword) => {
  const user = await User.findById(userId);

  if (!user) {
    return false;
  }

  const matches = await user.comparePassword(currentPassword);

  if (!matches) {
    return false;
  }

  user.password = newPassword;
  await user.save();

  await Session.updateMany(
    { userId, revokedAt: null },
    { revokedAt: new Date() },
  );

  return true;
};

const sendVerificationEmailService = async (user) => {
  const rawToken = crypto.randomBytes(32).toString('hex');
  const tokenHash = hashToken(rawToken);
  const dbSession = await mongoose.startSession();

  try {
    await dbSession.withTransaction(async () => {
      await EmailVerification.deleteMany({ userId: user._id }, { session: dbSession });

      const [verification] = await EmailVerification.create([{
        userId: user._id,
        tokenHash,
        expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000),
      }], { session: dbSession });

      await enqueueVerificationEmail({
        aggregateId: user._id,
        recipientEmail: user.email,
        rawToken,
        idempotencyKey: `email-verification:${verification._id}`,
        dbSession,
      });
    });
  } catch (error) {
    throw new ServiceError(
      'Verification email could not be queued',
      'EMAIL_DELIVERY_FAILED',
      { cause: error },
    );
  } finally {
    await dbSession.endSession();
  }
};

const verifyEmailService = async (rawToken) => {
  const dbSession = await mongoose.startSession();

  try {
    let verified = false;

    await dbSession.withTransaction(async () => {
      const tokenHash = hashToken(rawToken);
      const verification = await EmailVerification.findOneAndUpdate(
        {
          tokenHash,
          usedAt: null,
          expiresAt: { $gt: new Date() },
        },
        { $set: { usedAt: new Date() } },
        { returnDocument: 'after', session: dbSession },
      );

      if (!verification) {
        const previousVerification = await EmailVerification.findOne({ tokenHash })
          .session(dbSession);
        if (!previousVerification?.usedAt) return;

        const previouslyVerifiedUser = await User.findById(previousVerification.userId)
          .session(dbSession);
        verified = Boolean(previouslyVerifiedUser?.isEmailVerified);
        return;
      }

      const user = await User.findById(verification.userId).session(dbSession);
      if (!user) return;

      user.isEmailVerified = true;
      await user.save({ session: dbSession });
      verified = true;
    });

    return verified;
  } finally {
    await dbSession.endSession();
  }
};

const resendVerificationEmailService = async (email) => {
  const user = await findUserByEmailService(email);

  // Do not reveal whether the account exists.
  if (!user || user.isEmailVerified) {
    return;
  }

  await sendVerificationEmailService(user);
};

const createPkcePair = () => {
  const verifier = crypto.randomBytes(32).toString('base64url');

  const challenge = crypto
    .createHash('sha256')
    .update(verifier)
    .digest('base64url');

  return { verifier, challenge };
};

const googleClient = new OAuth2Client(
  env.googleClientId,
  env.googleClientSecret,
  env.googleRedirectUri,
);
const googleLinkClient = new OAuth2Client(
  env.googleClientId,
  env.googleClientSecret,
  env.googleLinkRedirectUri,
);
const googleMfaReauthClient = new OAuth2Client(
  env.googleClientId,
  env.googleClientSecret,
  env.googleMfaReauthRedirectUri,
);

const getGoogleAuthorizationUrlService = () => {
  const state = crypto.randomBytes(32).toString('base64url');
  const { verifier, challenge } = createPkcePair();

  const url = googleClient.generateAuthUrl({
    access_type: 'online',
    scope: ['openid', 'email', 'profile'],
    include_granted_scopes: true,
    state,
    code_challenge: challenge,
    code_challenge_method: 'S256',
    prompt: 'select_account',
  });

  return {
    url,
    state,
    verifier,
  };
};

const createGoogleUser = async (googleProfile) => {
  const name = typeof googleProfile.name === 'string' ? googleProfile.name.trim() : '';
  const userData = {
    googleId: googleProfile.sub,
    email: googleProfile.email.toLowerCase(),
    isEmailVerified: true,
  };

  if (name.length > 0 && name.length <= 80) userData.name = name;

  try {
    return await User.create(userData);
  } catch (error) {
    if (error.code === 11000 && error.keyPattern?.email) return null;
    throw error;
  }
};

const findOrCreateGoogleUserService = async (googleProfile) => {
  let user = await User.findOne({ googleId: googleProfile.sub });

  if (!user) {
    const existingEmailUser = await findUserByEmailService(googleProfile.email);

    if (existingEmailUser) return { emailConflict: true };

    user = await createGoogleUser(googleProfile);
    if (!user) return { emailConflict: true };
  }

  return { emailConflict: false, user };
};

const completeGoogleLoginService = async ({
  code,
  state,
  savedState,
  verifier,
}) => {
  if (!code || !state || !savedState || !verifier) {
    return { invalidRequest: true };
  }

  if (state !== savedState) {
    return { invalidState: true };
  }

  let tokens;

  try {
    ({ tokens } = await googleClient.getToken({
      code,
      codeVerifier: verifier,
      redirect_uri: env.googleRedirectUri,
    }));
  } catch {
    return { invalidGoogleRequest: true };
  }

  if (!tokens.id_token) {
    return { invalidGoogleToken: true };
  }

  let payload;

  try {
    const ticket = await googleClient.verifyIdToken({
      idToken: tokens.id_token,
      audience: env.googleClientId,
    });

    payload = ticket.getPayload();
  } catch {
    return { invalidGoogleToken: true };
  }

  if (!payload?.sub || !payload.email || !payload.email_verified) {
    return { unverifiedGoogleEmail: true };
  }

  return findOrCreateGoogleUserService(payload);
};

const createApplicationTokens = async (
  user,
  authMethods = ['pwd'],
  dbSession = null,
) => {
  const authTime = Math.floor(Date.now() / 1000);

  const accessToken = jwt.sign(
    {
      sub: user._id.toString(),
      auth_time: authTime,
      amr: authMethods,
      sessionVersion: user.sessionVersion ?? 0,
    },
    env.accessTokenSecret,
    { expiresIn: '15m' },
  );

  const refreshToken = createRefreshToken(user._id, authTime, authMethods, user.sessionVersion ?? 0);

  try {
    const now = new Date();
    const absoluteExpiresAt = new Date(now.getTime() + SESSION_ABSOLUTE_MS);
    const idleExpiresAt = new Date(now.getTime() + SESSION_IDLE_MS);
    const sessionDocument = {
      userId: user._id,
      tokenHash: hashToken(refreshToken),
      absoluteExpiresAt,
      idleExpiresAt,
      expiresAt: getEffectiveExpiry(idleExpiresAt, absoluteExpiresAt),
      lastUsedAt: now,
    };

    if (dbSession) {
      await Session.create([sessionDocument], { session: dbSession });
    } else {
      await Session.create(sessionDocument);
    }
  } catch (error) {
    throw new ServiceError(
      'Unable to create a session',
      'SESSION_CREATION_FAILED',
      { cause: error },
    );
  }

  return {
    user,
    accessToken,
    refreshToken,
  };
};

const loginWithGoogleService = async (googleProfile) => {
  const result = await findOrCreateGoogleUserService(googleProfile);
  if (result.emailConflict) return result;

  return {
    emailConflict: false,
    ...(await completeLoginForUser(result.user, ['google'])),
  };
};

const createGoogleLoginGrantService = async (userId) => {
  const code = crypto.randomBytes(32).toString('base64url');
  const bindingToken = crypto.randomBytes(32).toString('base64url');

  await GoogleLoginGrant.create({
    userId,
    codeHash: hashToken(code),
    bindingHash: hashToken(bindingToken),
    expiresAt: new Date(Date.now() + GOOGLE_LOGIN_GRANT_TTL_MS),
  });

  return { code, bindingToken };
};

const exchangeGoogleLoginGrantService = async (code, bindingToken) => {
  if (!code || !bindingToken || typeof code !== 'string' || typeof bindingToken !== 'string') return null;

  const now = new Date();
  const grant = await GoogleLoginGrant.findOneAndUpdate(
    {
      codeHash: hashToken(code),
      bindingHash: hashToken(bindingToken),
      usedAt: null,
      expiresAt: { $gt: now },
    },
    { $set: { usedAt: now } },
    { returnDocument: 'after' },
  );

  if (!grant) return null;

  const user = await User.findOne({ _id: grant.userId, googleId: { $exists: true, $ne: null } });
  if (!user) return null;

  return completeLoginForUser(user, ['google']);
};

const startGoogleLinkService = async (userId) => {
  const state = crypto.randomBytes(32).toString('base64url');
  const { verifier, challenge } = createPkcePair();

  await OAuthLink.create({
    userId,
    state,
    codeVerifier: verifier,
    purpose: 'account-link',
    expiresAt: new Date(Date.now() + 10 * 60 * 1000),
  });

  const url = googleLinkClient.generateAuthUrl({
    access_type: 'online',
    scope: ['openid', 'email', 'profile'],
    state,
    code_challenge: challenge,
    code_challenge_method: 'S256',
    prompt: 'select_account',
  });

  return url;
};

const completeGoogleLinkService = async (code, state) => {
  if (!code || !state) {
    return { invalid: true };
  }

  const transaction = await OAuthLink.findOneAndUpdate(
    {
      state,
      purpose: 'account-link',
      claimedAt: null,
      expiresAt: { $gt: new Date() },
    },
    { $set: { claimedAt: new Date() } },
    { returnDocument: 'after' },
  );

  if (!transaction) {
    return { invalid: true };
  }

  try {
    let tokens;

    try {
      ({ tokens } = await googleLinkClient.getToken({
        code,
        codeVerifier: transaction.codeVerifier,
        redirect_uri: env.googleLinkRedirectUri,
      }));
    } catch {
      return { invalidGoogleRequest: true };
    }

    if (!tokens.id_token) {
      return { invalidGoogleToken: true };
    }

    let profile;

    try {
      const ticket = await googleLinkClient.verifyIdToken({
        idToken: tokens.id_token,
        audience: env.googleClientId,
      });

      profile = ticket.getPayload();
    } catch {
      return { invalidGoogleToken: true };
    }

    if (!profile?.sub || !profile.email || !profile.email_verified) {
      return { unverifiedGoogleEmail: true };
    }

    const linkedUser = await User.findOne({
      googleId: profile.sub,
    });

    if (
      linkedUser &&
      linkedUser._id.toString() !== transaction.userId.toString()
    ) {
      return { alreadyLinked: true };
    }

    const user = await User.findById(transaction.userId);

    if (!user) {
      return { invalid: true };
    }

    if (user.googleId && user.googleId !== profile.sub) {
      return { alreadyLinked: true };
    }

    user.googleId = profile.sub;
    user.isEmailVerified = true;
    await user.save();

    return { success: true };
  } finally {
    await OAuthLink.deleteOne({ _id: transaction._id });
  }
};

const isValidTotpCode = (code) => {
  return typeof code === 'string' && /^\d{6}$/.test(code);
};

const normalizeRecoveryCode = (code) => {
  if (typeof code !== 'string') {
    return null;
  }

  const normalized = code.replace(/[\s-]/g, '').toUpperCase();

  return /^[A-F0-9]{16}$/.test(normalized) ? normalized : null;
};

const revokeActiveSessions = async (userId, dbSession = null) => {
  const options = dbSession ? { session: dbSession } : {};
  await User.updateOne({ _id: userId }, { $inc: { sessionVersion: 1 } }, options);
  await Session.updateMany(
    { userId, revokedAt: null },
    { $set: { revokedAt: new Date() } },
    options,
  );
};

const enqueueMfaChangedNotification = (user, action, dbSession = null) =>
  enqueueMfaChangedEmail({
    aggregateId: user._id,
    recipientEmail: user.email,
    action,
    idempotencyKey: `mfa-changed:${user._id}:${action}:${crypto.randomUUID()}`,
    dbSession,
  });

const withMfaTransaction = async (operation) => {
  const dbSession = await mongoose.startSession();

  try {
    return await dbSession.withTransaction(() => operation(dbSession));
  } finally {
    await dbSession.endSession();
  }
};

const createPendingTotpFactor = async (userId, email) => {
  if (!userId || !mongoose.isObjectIdOrHexString(userId)) {
    return { error: MFA_ERROR.INVALID };
  }

  const existingFactor = await MfaFactor.findOne({
    userId,
  });

  if (existingFactor?.enabledAt) {
    return { error: MFA_ERROR.ALREADY_ENABLED };
  }

  const secret = authenticator.generateSecret();

  const otpauthUrl = authenticator.keyuri(email, 'RelayVault', secret);

  const qrCode = await QRCode.toDataURL(otpauthUrl);

  try {
    await MfaFactor.findOneAndUpdate(
      { userId, enabledAt: null },
      {
        $set: {
          type: 'totp',
          secretEncrypted: encryptSecret(secret),
          pendingCreatedAt: new Date(),
        },
        $setOnInsert: {
          userId,
        },
      },
      {
        upsert: true,
        returnDocument: 'after',
        runValidators: true,
      },
    );

    return {
      qrCode,
      expiresInSeconds: 10 * 60,
    };
  } catch (error) {
    if (error.code === 11000 && error.keyPattern?.userId) {
      return { error: MFA_ERROR.ALREADY_ENABLED };
    }

    throw error;
  }
};

const RECOVERY_CODE_COUNT = 10;

const generateRecoveryCode = () => {
  return crypto.randomBytes(8).toString('hex').toUpperCase();
};

const createRecoveryCodesService = async (userId, dbSession = null) => {
  const rawCodes = Array.from(
    { length: RECOVERY_CODE_COUNT },
    generateRecoveryCode,
  );

  await MfaRecoveryCode.deleteMany(
    { userId },
    dbSession ? { session: dbSession } : undefined,
  );

  await MfaRecoveryCode.insertMany(
    rawCodes.map((code) => ({
      userId,
      codeHash: hashToken(code),
    })),
    dbSession ? { session: dbSession } : undefined,
  );

  return rawCodes;
};

const consumeRecoveryCodeService = async (userId, rawCode, dbSession = null) => {
  const normalizedCode = normalizeRecoveryCode(rawCode);

  if (!normalizedCode) {
    return null;
  }

  const query = MfaRecoveryCode.findOneAndUpdate(
    {
      userId,
      codeHash: hashToken(normalizedCode),
      usedAt: null,
    },
    {
      $set: {
        usedAt: new Date(),
      },
    },
    {
      returnDocument: 'after',
    },
  );

  if (dbSession) query.session(dbSession);

  return query;
};

const verifyRecoveryCodeService = async (rawChallenge, recoveryCode) => {
  const dbSession = await mongoose.startSession();

  try {
    let result;

    await dbSession.withTransaction(async () => {
      const challenge = await MfaChallenge.findOne({
        challengeHash: hashToken(rawChallenge),
      }).session(dbSession);

      if (!challenge || challenge.usedAt) {
        result = { error: MFA_ERROR.INVALID };
        return;
      }

      if (challenge.expiresAt <= new Date()) {
        result = { error: MFA_ERROR.EXPIRED };
        return;
      }

      const claimedAttempt = await MfaChallenge.findOneAndUpdate(
        {
          _id: challenge._id,
          usedAt: null,
          expiresAt: { $gt: new Date() },
          attempts: { $lt: 5 },
        },
        { $inc: { attempts: 1 } },
        { returnDocument: 'after', session: dbSession },
      );

      if (!claimedAttempt) {
        result = { error: MFA_ERROR.TOO_MANY_ATTEMPTS };
        return;
      }

      const consumedCode = await consumeRecoveryCodeService(
        challenge.userId,
        recoveryCode,
        dbSession,
      );

      if (!consumedCode) {
        result = { error: MFA_ERROR.INVALID };
        return;
      }

      const claimedChallenge = await MfaChallenge.findOneAndUpdate(
        { _id: challenge._id, usedAt: null },
        { $set: { usedAt: new Date() } },
        { returnDocument: 'after', session: dbSession },
      );

      if (!claimedChallenge) {
        result = { error: MFA_ERROR.INVALID };
        return;
      }

      const user = await User.findById(challenge.userId).session(dbSession);

      if (!user) {
        result = { error: MFA_ERROR.INVALID };
        return;
      }

      result = {
        success: true,
        ...(await createApplicationTokens(
          user,
          [...(challenge.authMethods?.length ? challenge.authMethods : ['pwd']), 'recovery'],
          dbSession,
        )),
      };
    });

    return result;
  } finally {
    await dbSession.endSession();
  }
};

const regenerateRecoveryCodesService = async ({
  userId,
  code,
  recoveryCode,
}) => {
  if (!userId || !mongoose.isObjectIdOrHexString(userId)) {
    return { error: MFA_ERROR.INVALID };
  }

  if ((code && recoveryCode) || (!code && !recoveryCode)) {
    return { error: MFA_ERROR.INVALID };
  }

  const user = await User.findById(userId).select('email');

  if (!user) {
    return { error: MFA_ERROR.INVALID };
  }

  const factor = await MfaFactor.findOne({
    userId,
    enabledAt: { $ne: null },
  });

  if (!factor) {
    return { error: MFA_ERROR.NOT_ENABLED };
  }

  const recoveryCodes = await withMfaTransaction(async (dbSession) => {
    if (code) {
      const result = await verifyCurrentTotpService(userId, code, dbSession);
      if (!result.success) return null;
    } else {
      const consumed = await consumeRecoveryCodeService(
        userId,
        recoveryCode,
        dbSession,
      );
      if (!consumed) return null;
    }

    const codes = await createRecoveryCodesService(userId, dbSession);
    await revokeActiveSessions(userId, dbSession);
    await enqueueMfaChangedNotification(
      user,
      'recovery-codes-regenerated',
      dbSession,
    );
    return codes;
  });

  if (!recoveryCodes) return { error: MFA_ERROR.INVALID };

  return {
    success: true,
    recoveryCodes,
  };
};

const consumeMfaReauthGrantService = async ({ userId, jti, tokenHash }) => {
  if (!userId || !jti || !tokenHash) {
    return false;
  }

  const grant = await MfaReauthGrant.findOneAndUpdate(
    {
      userId,
      jti,
      tokenHash,
      usedAt: null,
      expiresAt: { $gt: new Date() },
    },
    {
      $set: { usedAt: new Date() },
    },
    {
      returnDocument: 'after',
      runValidators: true,
    },
  ).select('_id');

  return Boolean(grant);
};

const startPasswordMfaSetupService = async ({ userId, currentPassword }) => {
  if (!userId || !mongoose.isObjectIdOrHexString(userId)) {
    return { error: MFA_ERROR.INVALID };
  }

  if (typeof currentPassword !== 'string' || currentPassword.length === 0) {
    return { error: MFA_ERROR.PASSWORD_REQUIRED };
  }

  const user = await User.findById(userId);

  if (!user) {
    return { error: MFA_ERROR.INVALID };
  }

  if (!user.password) {
    return { error: MFA_ERROR.PASSWORD_REQUIRED };
  }

  const passwordMatches = await user.comparePassword(currentPassword);

  if (!passwordMatches) {
    return { error: MFA_ERROR.INVALID };
  }

  return createPendingTotpFactor(user._id, user.email);
};

const startGoogleMfaSetupService = async ({
  userId,
  reauthUserId,
  reauthJti,
  reauthTokenHash,
}) => {
  if (
    !userId ||
    !mongoose.isObjectIdOrHexString(userId) ||
    !reauthUserId ||
    reauthUserId !== userId.toString() ||
    !reauthJti ||
    !reauthTokenHash
  ) {
    return { error: MFA_ERROR.INVALID };
  }

  const user = await User.findById(userId);

  if (!user || !user.googleId) {
    return { error: MFA_ERROR.INVALID };
  }

  const grant = await consumeMfaReauthGrantService({
    userId,
    jti: reauthJti,
    tokenHash: reauthTokenHash,
  });

  if (!grant) {
    return { error: MFA_ERROR.INVALID };
  }

  return createPendingTotpFactor(user._id, user.email);
};

const confirmMfaSetupService = async (userId, code) => {
  if (
    !userId ||
    !mongoose.isObjectIdOrHexString(userId) ||
    typeof code !== 'string' ||
    !/^\d{6}$/.test(code)
  ) {
    return { error: MFA_ERROR.INVALID };
  }

  const user = await User.findById(userId).select('email');

  if (!user) {
    return { error: MFA_ERROR.INVALID };
  }

  const factor = await MfaFactor.findOne({
    userId,
    enabledAt: null,
    pendingCreatedAt: {
      $gt: new Date(Date.now() - 10 * 60 * 1000),
    },
  });

  if (!factor) {
    return { error: MFA_ERROR.EXPIRED };
  }

  const secret = decryptSecret(factor.secretEncrypted);
  const isValid = authenticator.verify({
    token: code,
    secret,
  });

  if (!isValid) {
    return { error: MFA_ERROR.INVALID };
  }

  const { recoveryCodes } = await withMfaTransaction(async (dbSession) => {
    const enabledFactor = await MfaFactor.findOneAndUpdate(
    {
      _id: factor._id,
      userId,
      enabledAt: null,
      pendingCreatedAt: factor.pendingCreatedAt,
    },
    {
      $set: {
        enabledAt: new Date(),
        pendingCreatedAt: null,
        lastUsedStep: Math.floor(Date.now() / 30000),
      },
    },
    {
      returnDocument: 'after',
      runValidators: true,
      session: dbSession,
    },
    );

    if (!enabledFactor) {
      throw new Error('MFA factor claim failed');
    }

    const recoveryCodes = await createRecoveryCodesService(userId, dbSession);
    await revokeActiveSessions(userId, dbSession);
    await enqueueMfaChangedNotification(user, 'enabled', dbSession);
    return { recoveryCodes };
  });

  return {
    success: true,
    recoveryCodes,
  };
};

const verifyCurrentTotpService = async (userId, code, dbSession = null) => {
  const factorQuery = MfaFactor.findOne({
    userId,
    enabledAt: { $ne: null },
  });
  if (dbSession) factorQuery.session(dbSession);
  const factor = await factorQuery;

  if (!factor) {
    return { error: MFA_ERROR.NOT_ENABLED };
  }

  const secret = decryptSecret(factor.secretEncrypted);
  const currentStep = Math.floor(Date.now() / 30000);

  const valid = authenticator.verify({
    token: code,
    secret,
  });

  if (!valid) {
    return { error: MFA_ERROR.INVALID };
  }

  const claimedFactor = await MfaFactor.findOneAndUpdate(
    {
      _id: factor._id,
      userId,
      enabledAt: { $ne: null },
      lastUsedStep: { $ne: currentStep },
    },
    {
      $set: {
        lastUsedStep: currentStep,
      },
    },
    {
      returnDocument: 'after',
      runValidators: true,
      ...(dbSession ? { session: dbSession } : {}),
    },
  );

  if (!claimedFactor) {
    return { error: MFA_ERROR.INVALID };
  }

  return { success: true };
};

const verifyMfaService = async (rawChallenge, code) => {
  if (!isValidTotpCode(code)) {
    return { error: MFA_ERROR.INVALID };
  }
  const dbSession = await mongoose.startSession();

  try {
    let result;

    await dbSession.withTransaction(async () => {
      const challenge = await MfaChallenge.findOne({
        challengeHash: hashToken(rawChallenge),
      }).session(dbSession);

      if (!challenge || challenge.usedAt) {
        result = { error: MFA_ERROR.INVALID };
        return;
      }
      if (challenge.expiresAt <= new Date()) {
        result = { error: MFA_ERROR.EXPIRED };
        return;
      }

      const claimedAttempt = await MfaChallenge.findOneAndUpdate(
        {
          _id: challenge._id,
          usedAt: null,
          expiresAt: { $gt: new Date() },
          attempts: { $lt: 5 },
        },
        { $inc: { attempts: 1 } },
        { returnDocument: 'after', session: dbSession },
      );

      if (!claimedAttempt) {
        result = { error: MFA_ERROR.TOO_MANY_ATTEMPTS };
        return;
      }

      const factor = await MfaFactor.findOne({
        userId: challenge.userId,
        enabledAt: { $ne: null },
      }).session(dbSession);

      if (!factor) {
        result = { error: MFA_ERROR.INVALID };
        return;
      }

      const valid = authenticator.verify({
        token: code,
        secret: decryptSecret(factor.secretEncrypted),
      });

      if (!valid) {
        result = { error: MFA_ERROR.INVALID };
        return;
      }

      const currentStep = Math.floor(Date.now() / 30000);
      const claimedFactor = await MfaFactor.findOneAndUpdate(
        {
          _id: factor._id,
          userId: challenge.userId,
          enabledAt: { $ne: null },
          lastUsedStep: { $ne: currentStep },
        },
        { $set: { lastUsedStep: currentStep } },
        { returnDocument: 'after', session: dbSession },
      );

      if (!claimedFactor) {
        result = { error: MFA_ERROR.INVALID };
        return;
      }

      const claimedChallenge = await MfaChallenge.findOneAndUpdate(
        { _id: challenge._id, usedAt: null },
        { $set: { usedAt: new Date() } },
        { returnDocument: 'after', session: dbSession },
      );

      if (!claimedChallenge) {
        result = { error: MFA_ERROR.INVALID };
        return;
      }

      const user = await User.findById(challenge.userId).session(dbSession);
      if (!user) {
        result = { error: MFA_ERROR.INVALID };
        return;
      }

      result = {
        success: true,
        ...(await createApplicationTokens(
          user,
          [...(challenge.authMethods?.length ? challenge.authMethods : ['pwd']), 'totp'],
          dbSession,
        )),
      };
    });

    return result;
  } finally {
    await dbSession.endSession();
  }
};

const startMfaReplacementService = async (userId, code) => {
  if (
    !userId ||
    !mongoose.isObjectIdOrHexString(userId) ||
    typeof code !== 'string' ||
    !/^\d{6}$/.test(code)
  ) {
    return { error: MFA_ERROR.INVALID };
  }

  const secret = authenticator.generateSecret();
  const otpauthUrl = authenticator.keyuri(
    `user-${userId}`,
    'RelayVault',
    secret,
  );
  const qrCode = await QRCode.toDataURL(otpauthUrl);

  const factor = await withMfaTransaction(async (dbSession) => {
    const currentFactorResult = await verifyCurrentTotpService(
      userId,
      code,
      dbSession,
    );

    if (currentFactorResult.error) {
      return currentFactorResult;
    }

    const updatedFactor = await MfaFactor.findOneAndUpdate(
      {
        userId,
        enabledAt: { $ne: null },
      },
      {
        $set: {
          pendingSecretEncrypted: encryptSecret(secret),
          pendingCreatedAt: new Date(),
        },
      },
      {
        returnDocument: 'after',
        runValidators: true,
        session: dbSession,
      },
    );

    if (!updatedFactor) {
      return { error: MFA_ERROR.NOT_ENABLED };
    }

    return updatedFactor;
  });

  if (factor?.error) return factor;

  if (!factor) {
    return { error: MFA_ERROR.NOT_ENABLED };
  }

  return {
    success: true,
    qrCode,
    expiresInSeconds: 10 * 60,
  };
};

const confirmMfaReplacementService = async (userId, code) => {
  if (
    !userId ||
    !mongoose.isObjectIdOrHexString(userId) ||
    typeof code !== 'string' ||
    !/^\d{6}$/.test(code)
  ) {
    return { error: MFA_ERROR.INVALID };
  }

  const user = await User.findById(userId).select('email');

  if (!user) {
    return { error: MFA_ERROR.INVALID };
  }

  const factor = await MfaFactor.findOne({
    userId,
    enabledAt: { $ne: null },
    pendingSecretEncrypted: { $ne: null },
    pendingCreatedAt: {
      $gt: new Date(Date.now() - 10 * 60 * 1000),
    },
  });

  if (!factor) {
    return { error: MFA_ERROR.EXPIRED };
  }

  const pendingSecret = decryptSecret(factor.pendingSecretEncrypted);

  const valid = authenticator.verify({
    token: code,
    secret: pendingSecret,
  });

  if (!valid) {
    return { error: MFA_ERROR.INVALID };
  }

  await withMfaTransaction(async (dbSession) => {
    const updatedFactor = await MfaFactor.findOneAndUpdate(
    {
      _id: factor._id,
      userId,
      enabledAt: { $ne: null },
      pendingSecretEncrypted: factor.pendingSecretEncrypted,
      pendingCreatedAt: factor.pendingCreatedAt,
    },
    {
      $set: {
        secretEncrypted: factor.pendingSecretEncrypted,
        pendingSecretEncrypted: null,
        pendingCreatedAt: null,
        lastUsedStep: Math.floor(Date.now() / 30000),
      },
    },
    {
      returnDocument: 'after',
      runValidators: true,
      session: dbSession,
    },
    );

    if (!updatedFactor) {
      throw new Error('MFA factor replacement failed');
    }

    await revokeActiveSessions(userId, dbSession);
    await enqueueMfaChangedNotification(user, 'replaced', dbSession);
  });

  return { success: true };
};

const disableMfaService = async ({
  userId,
  currentPassword,
  code,
  authMethods = [],
}) => {
  if (
    !userId ||
    !mongoose.isObjectIdOrHexString(userId) ||
    typeof code !== 'string' ||
    !/^\d{6}$/.test(code)
  ) {
    return { error: MFA_ERROR.INVALID };
  }

  const user = await User.findById(userId).select('email password');

  if (!user) {
    return { error: MFA_ERROR.INVALID };
  }

  const factor = await MfaFactor.findOne({
    userId,
    enabledAt: { $ne: null },
  });

  if (!factor) {
    return { error: MFA_ERROR.NOT_ENABLED };
  }

  const hasPasswordAuth = authMethods.includes('pwd');
  const hasGoogleAuth = authMethods.includes('google');

  if (hasPasswordAuth) {
    if (
      typeof currentPassword !== 'string' ||
      currentPassword.length === 0 ||
      !user.password
    ) {
      return { error: MFA_ERROR.PASSWORD_REQUIRED };
    }

    const passwordMatches = await user.comparePassword(currentPassword);

    if (!passwordMatches) {
      return { error: MFA_ERROR.INVALID };
    }
  } else if (!hasGoogleAuth) {
    return { error: MFA_ERROR.INVALID };
  }

  const secret = decryptSecret(factor.secretEncrypted);
  const currentStep = Math.floor(Date.now() / 30000);

  const codeValid = authenticator.verify({
    token: code,
    secret,
  });

  if (!codeValid) {
    return { error: MFA_ERROR.INVALID };
  }

  const result = await withMfaTransaction(async (dbSession) => {
    const claimedFactor = await MfaFactor.findOneAndUpdate(
      {
        _id: factor._id,
        userId,
        enabledAt: { $ne: null },
        lastUsedStep: { $ne: currentStep },
      },
      {
        $set: { lastUsedStep: currentStep },
      },
      {
        returnDocument: 'after',
        runValidators: true,
        session: dbSession,
      },
    );

    if (!claimedFactor) {
      return { error: MFA_ERROR.INVALID };
    }

    await MfaFactor.deleteOne({ _id: factor._id, userId }, { session: dbSession });

    await MfaRecoveryCode.deleteMany({ userId }, { session: dbSession });

    await revokeActiveSessions(userId, dbSession);
    await enqueueMfaChangedNotification(user, 'disabled', dbSession);
    return { success: true };
  });

  return result;
};

const startGoogleMfaReauthService = async (userId) => {
  if (!userId || !mongoose.isObjectIdOrHexString(userId)) {
    return { error: MFA_ERROR.INVALID };
  }

  const user = await User.findById(userId);

  if (!user || !user.googleId) {
    return { error: MFA_ERROR.INVALID };
  }

  const state = crypto.randomBytes(32).toString('base64url');
  const { verifier, challenge } = createPkcePair();

  await OAuthLink.create({
    userId,
    state,
    codeVerifier: verifier,
    purpose: 'mfa-reauth',
    expiresAt: new Date(Date.now() + 5 * 60 * 1000),
  });

  const url = googleMfaReauthClient.generateAuthUrl({
    access_type: 'online',
    scope: ['openid', 'email', 'profile'],
    state,
    code_challenge: challenge,
    code_challenge_method: 'S256',
    prompt: 'select_account',
  });

  return { success: true, url, state };
};

const completeGoogleMfaReauthService = async ({ code, state, savedState }) => {
  if (
    typeof code !== 'string' ||
    code.length === 0 ||
    typeof state !== 'string' ||
    state.length === 0 ||
    typeof savedState !== 'string' ||
    savedState.length === 0 ||
    state !== savedState
  ) {
    return { error: MFA_ERROR.INVALID };
  }

  const now = new Date();

  const transaction = await OAuthLink.findOneAndUpdate(
    {
      state,
      purpose: 'mfa-reauth',
      claimedAt: null,
      expiresAt: { $gt: now },
    },
    {
      $set: {
        claimedAt: now,
      },
    },
    {
      returnDocument: 'after',
    },
  );

  if (!transaction) {
    return { error: MFA_ERROR.INVALID };
  }

  try {
    let tokens;

    try {
      ({ tokens } = await googleMfaReauthClient.getToken({
        code,
        codeVerifier: transaction.codeVerifier,
        redirect_uri: env.googleMfaReauthRedirectUri,
      }));
    } catch {
      return { error: MFA_ERROR.INVALID };
    }

    if (!tokens.id_token) {
      return { error: MFA_ERROR.INVALID };
    }

    let payload;

    try {
      const ticket = await googleMfaReauthClient.verifyIdToken({
        idToken: tokens.id_token,
        audience: env.googleClientId,
      });

      payload = ticket.getPayload();
    } catch {
      return { error: MFA_ERROR.INVALID };
    }

    if (
      !payload?.sub ||
      typeof payload.email !== 'string' ||
      payload.email.length === 0 ||
      payload.email_verified !== true
    ) {
      return { error: MFA_ERROR.INVALID };
    }

    const user = await User.findById(transaction.userId);

    if (!user || user.googleId !== payload.sub) {
      return { error: MFA_ERROR.INVALID };
    }

    const jti = crypto.randomUUID();

    const reauthToken = jwt.sign(
      {
        sub: user._id.toString(),
        purpose: 'mfa-reauth',
        jti,
        auth_time: Math.floor(Date.now() / 1000),
      },
      env.mfaReauthSecret,
      { expiresIn: '5m' },
    );

    await MfaReauthGrant.create({
      userId: user._id,
      jti,
      tokenHash: hashToken(reauthToken),
      expiresAt: new Date(Date.now() + 5 * 60 * 1000),
    });

    return {
      success: true,
      reauthToken,
    };
  } finally {
    await OAuthLink.deleteOne({
      _id: transaction._id,
    });
  }
};

export {
  registerUserService,
  loginUserService,
  refreshAccessTokenService,
  logoutUserService,
  logoutAllSessionsService,
  getCurrentUserService,
  updateProfileService,
  saveProfilePictureService,
  getProfilePictureService,
  removeProfilePictureService,
  getPendingEmailChangeService,
  requestEmailChangeService,
  cancelEmailChangeService,
  confirmEmailChangeService,
  requestPasswordResetService,
  resetPasswordService,
  changePasswordService,
  sendVerificationEmailService,
  verifyEmailService,
  resendVerificationEmailService,
  getGoogleAuthorizationUrlService,
  completeGoogleLoginService,
  loginWithGoogleService,
  createGoogleLoginGrantService,
  exchangeGoogleLoginGrantService,
  startGoogleLinkService,
  completeGoogleLinkService,
  startPasswordMfaSetupService,
  startGoogleMfaSetupService,
  confirmMfaSetupService,
  regenerateRecoveryCodesService,
  verifyMfaService,
  verifyRecoveryCodeService,
  startMfaReplacementService,
  confirmMfaReplacementService,
  disableMfaService,
  startGoogleMfaReauthService,
  completeGoogleMfaReauthService,
};

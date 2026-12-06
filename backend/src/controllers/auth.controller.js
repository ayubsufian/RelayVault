import {
  registerUserService,
  loginUserService,
  refreshAccessTokenService,
  logoutUserService,
  logoutAllSessionsService,
  getCurrentUserService,
  requestPasswordResetService,
  resetPasswordService,
  changePasswordService,
  verifyEmailService,
  resendVerificationEmailService,
  completeGoogleLoginService,
  getGoogleAuthorizationUrlService,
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
} from '../services/auth.service.js';
import HttpError from '../utils/http-error.js';
import { MFA_ERROR } from '../utils/mfa-errors.js';
import { schemas, parseBody } from '../validation/schemas.js';
import { env } from '../config/env.js';

const toPublicUser = (user) => ({
  id: user._id,
  email: user.email,
  name: user.name ?? null,
});


const refreshCookieOptions = {
  httpOnly: true,
  secure: process.env.NODE_ENV === 'production',
  sameSite: 'strict',
  maxAge: 7 * 24 * 60 * 60 * 1000,
  path: '/api/v1/auth',
};

const clearRefreshCookie = (res) =>
  res.clearCookie('refreshToken', {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'strict',
    path: '/api/v1/auth',
  });

const oauthCookieOptions = {
  httpOnly: true,
  secure: process.env.NODE_ENV === 'production',
  sameSite: 'lax',
  maxAge: 10 * 60 * 1000,
  path: '/api/v1/auth',
};

const googleLoginExchangeCookieOptions = {
  httpOnly: true,
  secure: process.env.NODE_ENV === 'production',
  sameSite: 'strict',
  maxAge: 2 * 60 * 1000,
  path: '/api/v1/auth',
};

const mfaReauthCookieOptions = {
  httpOnly: true,
  secure: process.env.NODE_ENV === 'production',
  sameSite: 'strict',
  maxAge: 5 * 60 * 1000,
  path: '/api/v1/auth/mfa',
};

const googleMfaStateCookieOptions = {
  ...oauthCookieOptions,
  maxAge: 5 * 60 * 1000,
};

const mapGoogleResult = (result, operation = 'authentication') => {
  if (!result) {
    throw new HttpError(`Unable to complete Google ${operation}`, 500);
  }
  if (result.invalidRequest || result.invalid) {
    throw new HttpError(`Invalid Google ${operation} request`, 400);
  }
  if (result.invalidState) {
    throw new HttpError('Invalid OAuth state', 400);
  }
  if (result.invalidGoogleRequest) {
    throw new HttpError(`Google ${operation} request failed`, 400);
  }
  if (result.invalidGoogleToken) {
    throw new HttpError('Google did not return a valid ID token', 401);
  }
  if (result.unverifiedGoogleEmail) {
    throw new HttpError('Google account email is not verified', 401);
  }
  if (result.emailConflict) {
    throw new HttpError('An account with this email already exists', 409);
  }
  if (result.alreadyLinked) {
    throw new HttpError('This Google account is already linked', 409);
  }
  return result;
};

const mapGoogleMfaReauthError = (result) => {
  if (!result) {
    throw new HttpError('Unable to complete Google reauthentication', 500);
  }
  if (result.error === MFA_ERROR.EXPIRED) {
    throw new HttpError('Google authentication was not recent enough', 401);
  }
  if (result.error === MFA_ERROR.INVALID) {
    throw new HttpError('Invalid Google reauthentication request', 400);
  }
  if (!result.success || !result.reauthToken) {
    throw new HttpError('Unable to complete Google reauthentication', 500);
  }
  return result;
};

const registerUser = async (req, res) => {
  const { name, email, password } = parseBody(req, schemas.register);

  const user = await registerUserService(name, email, password);
  if (!user) {
    throw new HttpError('User already exists', 409);
  }

  return res.status(201).json({
    message: 'User registered',
    user: toPublicUser(user),
  });
};

const loginUser = async (req, res) => {
  const { email, password } = parseBody(req, schemas.login);

  const result = await loginUserService(email, password);
  if (!result) {
    throw new HttpError('Invalid credentials', 401);
  }

  if (result.unverified) {
    throw new HttpError('Please verify your email first', 403);
  }

  if (result.mfaRequired) {
    return res.status(200).set('Cache-Control', 'no-store').json({
      message: 'MFA verification required',
      mfaRequired: true,
      challenge: result.mfaChallenge,
    });
  }

  return res
    .set('Cache-Control', 'no-store')
    .status(200)
    .cookie('refreshToken', result.refreshToken, refreshCookieOptions)
    .json({
      message: 'User logged in',
      user: toPublicUser(result.user),
      accessToken: result.accessToken,
    });
};

const logoutUser = async (req, res) => {
  const refreshToken = req.cookies.refreshToken;

  if (!refreshToken) {
    throw new HttpError('Refresh token is required', 400);
  }

  await logoutUserService(refreshToken);

  return clearRefreshCookie(res)
    .status(200)
    .json({
      message: 'Logout successful',
    });
};

const refreshAccessToken = async (req, res) => {
  const refreshToken = req.cookies.refreshToken;

  if (!refreshToken) {
    throw new HttpError('Refresh token is required', 401);
  }

  const result = await refreshAccessTokenService(refreshToken);

  if (!result) {
    throw new HttpError('Invalid, expired, or reused refresh token', 401);
  }

  return res
    .status(200)
    .cookie('refreshToken', result.refreshToken, refreshCookieOptions)
    .json({
      accessToken: result.accessToken,
    });
};

const logoutAllSessions = async (req, res) => {
  await logoutAllSessionsService(req.userId);

  return clearRefreshCookie(res)
    .status(200)
    .json({
      message: 'Logged out from all devices',
    });
};

const getCurrentUser = async (req, res) => {
  const user = await getCurrentUserService(req.userId);

  if (!user) {
    throw new HttpError('User not found', 404);
  }

  return res.status(200).json({
    user,
  });
};

const forgotPassword = async (req, res) => {
  const { email } = parseBody(req, schemas.forgotPassword);

  await requestPasswordResetService(email);

  // Do not reveal whether the email exists.
  return res.status(200).json({
    message: 'If the account exists, a reset link has been sent',
  });
};

const resetPassword = async (req, res) => {
  const { token, newPassword } = parseBody(req, schemas.resetPassword);

  const success = await resetPasswordService(token, newPassword);

  if (!success) {
    throw new HttpError('Invalid or expired reset token', 400);
  }

  return res.status(200).json({
    message: 'Password reset successfully',
  });
};

const changePassword = async (req, res) => {
  const { currentPassword, newPassword } = parseBody(req, schemas.changePassword);

  const success = await changePasswordService(
    req.userId,
    currentPassword,
    newPassword,
  );

  if (!success) {
    throw new HttpError('Current password is incorrect', 401);
  }

  return res.status(200).json({
    message: 'Password changed successfully',
  });
};

const verifyEmail = async (req, res) => {
  const { token } = parseBody(req, schemas.verifyEmail);

  const verified = await verifyEmailService(token);

  if (!verified) {
    throw new HttpError('Invalid or expired verification token', 400);
  }

  return res.status(200).set('Cache-Control', 'no-store').json({
    message: 'Email verified successfully',
  });
};

const resendVerificationEmail = async (req, res) => {
  const { email } = parseBody(req, schemas.forgotPassword);

  await resendVerificationEmailService(email);

  return res.status(200).json({
    message:
      'If the account exists and is unverified, a verification email has been sent',
  });
};

const googleLogin = (req, res) => {
  const { url, state, verifier } = getGoogleAuthorizationUrlService();

  return res
    .cookie('googleState', state, oauthCookieOptions)
    .cookie('googleVerifier', verifier, oauthCookieOptions)
    .redirect(url);
};

const googleCallback = async (req, res) => {
  const { code, state } = req.query;

  const clearGoogleCookies = () => {
    res.clearCookie('googleState', oauthCookieOptions);
    res.clearCookie('googleVerifier', oauthCookieOptions);
    res.clearCookie('googleLoginExchange', googleLoginExchangeCookieOptions);
  };
  const callbackUrl = new URL(
    'oauth/google/callback',
    env.clientUrl.endsWith('/') ? env.clientUrl : `${env.clientUrl}/`,
  );

  try {
    const result = await completeGoogleLoginService({
      code,
      state,
      savedState: req.cookies.googleState,
      verifier: req.cookies.googleVerifier,
    });

    mapGoogleResult(result);
    const grant = await createGoogleLoginGrantService(result.user._id);
    clearGoogleCookies();
    callbackUrl.searchParams.set('code', grant.code);

    return res
      .cookie('googleLoginExchange', grant.bindingToken, googleLoginExchangeCookieOptions)
      .set('Cache-Control', 'no-store')
      .set('Referrer-Policy', 'no-referrer')
      .set('X-Robots-Tag', 'noindex, nofollow')
      .redirect(302, callbackUrl.toString());
  } catch (error) {
    clearGoogleCookies();
    if (error instanceof HttpError && error.statusCode < 500) {
      const errorCode = error.statusCode === 409 ? 'email-conflict' : 'error';
      callbackUrl.searchParams.set('error', errorCode);
      return res
        .set('Cache-Control', 'no-store')
        .set('Referrer-Policy', 'no-referrer')
        .set('X-Robots-Tag', 'noindex, nofollow')
        .redirect(302, callbackUrl.toString());
    }
    throw error;
  }
};

const exchangeGoogleLogin = async (req, res) => {
  const { code } = parseBody(req, schemas.googleLoginExchange);
  const result = await exchangeGoogleLoginGrantService(
    code,
    req.cookies.googleLoginExchange,
  );

  res
    .clearCookie('googleLoginExchange', googleLoginExchangeCookieOptions)
    .set('Cache-Control', 'no-store');

  if (!result) {
    throw new HttpError('Google sign-in code is invalid or expired', 400);
  }

  if (result.mfaRequired) {
    if (!result.mfaChallenge) {
      throw new HttpError('Google sign-in verification could not be started', 500);
    }
    return res.status(200).json({
      message: 'MFA verification required',
      mfaRequired: true,
      challenge: result.mfaChallenge,
    });
  }

  if (!result.accessToken || !result.refreshToken || !result.user) {
    throw new HttpError('Google sign-in could not be completed', 500);
  }

  return res
    .cookie('refreshToken', result.refreshToken, refreshCookieOptions)
    .status(200)
    .json({
      message: 'Google login successful',
      accessToken: result.accessToken,
      user: toPublicUser(result.user),
    });
};

const googleLinkStart = async (req, res) => {
  const url = await startGoogleLinkService(req.userId);
  return res.status(200).json({ url });
};

const googleLinkCallback = async (req, res) => {
  const { code, state } = req.query;
  let status = 'error';

  try {
    const result = await completeGoogleLinkService(code, state);
    mapGoogleResult(result, 'linking');
    status = 'success';
  } catch (error) {
    if (error instanceof HttpError && error.statusCode === 409) status = 'already-linked';
  }

  return res.redirect(`${env.clientUrl}/app/account?googleLinkStatus=${status}`);
};

const mapMfaLifecycleError = (result) => {
  if (!result) {
    throw new HttpError('Unable to complete MFA operation', 500);
  }

  if (!result.error) {
    return result;
  }

  switch (result.error) {
    case MFA_ERROR.TOO_MANY_ATTEMPTS:
      throw new HttpError('Too many MFA attempts. Try again later.', 429);

    case MFA_ERROR.RECENT_AUTH_REQUIRED:
      throw new HttpError('Recent authentication is required', 401);

    case MFA_ERROR.PASSWORD_REQUIRED:
      throw new HttpError('Current password is required', 400);

    case MFA_ERROR.NOT_ENABLED:
      throw new HttpError('MFA is not enabled', 409);

    case MFA_ERROR.ALREADY_ENABLED:
      throw new HttpError('MFA is already enabled', 409);

    case MFA_ERROR.INVALID:
    case MFA_ERROR.EXPIRED:
      throw new HttpError('Invalid or expired MFA request', 401);

    default:
      throw new HttpError('Unable to complete MFA operation', 500);
  }
};

const startMfaSetupWithGoogle = async (req, res) => {
  try {
    const serviceResult = await startGoogleMfaSetupService({
      userId: req.userId,
      reauthUserId: req.mfaReauthUserId,
      reauthJti: req.mfaReauthJti,
      reauthTokenHash: req.mfaReauthTokenHash,
    });

    const result = mapMfaLifecycleError(serviceResult);

    return res.status(200).set('Cache-Control', 'no-store').json({
      qrCode: result.qrCode,
    });
  } finally {
    res.clearCookie('mfaReauthToken', {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'strict',
      path: '/api/v1/auth/mfa',
    });
  }
};

const startMfaSetupWithPassword = async (req, res) => {
  const { currentPassword } = parseBody(req, schemas.currentPassword);

  if (typeof currentPassword !== 'string' || currentPassword.length === 0) {
    throw new HttpError('Current password is required', 400);
  }

  const serviceResult = await startPasswordMfaSetupService({
    userId: req.userId,
    currentPassword,
  });

  const result = mapMfaLifecycleError(serviceResult);

  return res.status(200).set('Cache-Control', 'no-store').json({
    qrCode: result.qrCode,
  });
};

const confirmMfaSetup = async (req, res) => {
  const { code } = parseBody(req, schemas.mfaCode);

  const serviceResult = await confirmMfaSetupService(req.userId, code);

  const result = mapMfaLifecycleError(serviceResult);

  return res.status(200).set('Cache-Control', 'no-store').json({
    message: 'MFA enabled successfully',
    recoveryCodes: result.recoveryCodes,
  });
};

const regenerateRecoveryCodes = async (req, res) => {
  const body = parseBody(req, schemas.mfaVerify);
  const { code, recoveryCode } = body;

  const hasTotpCode = typeof code === 'string' && code.length > 0;
  const hasRecoveryCode =
    typeof recoveryCode === 'string' && recoveryCode.length > 0;

  if (hasTotpCode === hasRecoveryCode) {
    throw new HttpError('Provide exactly one MFA verification method', 400);
  }

  if (hasTotpCode) parseBody({ body: { code } }, schemas.mfaCode);

  const serviceResult = await regenerateRecoveryCodesService({
    userId: req.userId,
    code,
    recoveryCode,
  });

  const result = mapMfaLifecycleError(serviceResult);

  return res.status(200).set('Cache-Control', 'no-store').json({
    message: 'Recovery codes regenerated successfully',
    recoveryCodes: result.recoveryCodes,
  });
};

const verifyMfa = async (req, res) => {
  const body = parseBody(req, schemas.recoveryCode);
  const { challenge, code, recoveryCode } = body;

  if (typeof challenge !== 'string' || challenge.length === 0) {
    throw new HttpError('MFA challenge is required', 400);
  }

  if (challenge.length > 256) {
    throw new HttpError('Invalid MFA challenge', 400);
  }

  const hasTotpCode = typeof code === 'string' && code.length > 0;
  const hasRecoveryCode =
    typeof recoveryCode === 'string' && recoveryCode.length > 0;

  if (hasTotpCode === hasRecoveryCode) {
    throw new HttpError('Provide exactly one MFA verification method', 400);
  }

  if (hasTotpCode) parseBody({ body: { code } }, schemas.mfaCode);

  const serviceResult = hasRecoveryCode
    ? await verifyRecoveryCodeService(challenge, recoveryCode)
    : await verifyMfaService(challenge, code);

  const result = mapMfaLifecycleError(serviceResult);

  if (!result.accessToken || !result.refreshToken || !result.user) {
    throw new HttpError('Unable to complete MFA login', 500);
  }

  return res
    .status(200)
    .set('Cache-Control', 'no-store')
    .cookie('refreshToken', result.refreshToken, refreshCookieOptions)
    .json({
      message: 'MFA verification successful',
      accessToken: result.accessToken,
      user: toPublicUser(result.user),
    });
};

const startMfaReplacement = async (req, res) => {
  const body = parseBody(req, schemas.mfaCode);
  const { code } = body;

  parseBody({ body: { code } }, schemas.mfaCode);

  const serviceResult = await startMfaReplacementService(req.userId, code);

  const result = mapMfaLifecycleError(serviceResult);

  return res.status(200).set('Cache-Control', 'no-store').json({
    qrCode: result.qrCode,
    expiresInSeconds: result.expiresInSeconds,
  });
};

const confirmMfaReplacement = async (req, res) => {
  const body = parseBody(req, schemas.mfaCode);
  const { code } = body;

  parseBody({ body: { code } }, schemas.mfaCode);

  const serviceResult = await confirmMfaReplacementService(req.userId, code);

  mapMfaLifecycleError(serviceResult);

  return res.status(200).json({
    message: 'MFA authenticator replaced successfully',
  });
};

const disableMfa = async (req, res) => {
  const body = parseBody(req, schemas.mfaCode);
  const { currentPassword, code } = body;

  parseBody({ body: { code } }, schemas.mfaCode);

  const serviceResult = await disableMfaService({
    userId: req.userId,
    currentPassword,
    code,
    authMethods: req.authMethods,
  });

  mapMfaLifecycleError(serviceResult);

  return res
    .clearCookie('refreshToken', refreshCookieOptions)
    .status(200)
    .set('Cache-Control', 'no-store')
    .json({
      message: 'MFA disabled successfully',
    });
};

const startGoogleMfaReauth = async (req, res) => {
  const result = await startGoogleMfaReauthService(req.userId);

  if (!result || result.error) {
    throw new HttpError('Google reauthentication is unavailable', 400);
  }

  return res
    .cookie('googleMfaReauthState', result.state, googleMfaStateCookieOptions)
    .set('Cache-Control', 'no-store')
    .json({ url: result.url });
};

const completeGoogleMfaReauth = async (req, res) => {
  const { code, state } = req.query;
  const clearStateCookieOptions = {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/api/v1/auth',
  };
  const accountUrl = new URL('/app/account', env.clientUrl);

  try {
    const result = await completeGoogleMfaReauthService({
      code,
      state,
      savedState: req.cookies.googleMfaReauthState,
    });

    mapGoogleMfaReauthError(result);

    return res
      .clearCookie('googleMfaReauthState', clearStateCookieOptions)
      .cookie('mfaReauthToken', result.reauthToken, mfaReauthCookieOptions)
      .set('Cache-Control', 'no-store')
      .set('Referrer-Policy', 'no-referrer')
      .set('X-Robots-Tag', 'noindex, nofollow')
      .redirect(302, `${accountUrl.toString()}?googleMfaSetup=ready`);
  } catch (error) {
    res.clearCookie('googleMfaReauthState', clearStateCookieOptions);
    if (error instanceof HttpError && error.statusCode < 500) {
      return res
        .set('Cache-Control', 'no-store')
        .set('Referrer-Policy', 'no-referrer')
        .set('X-Robots-Tag', 'noindex, nofollow')
        .redirect(302, `${accountUrl.toString()}?googleMfaSetup=error`);
    }
    throw error;
  }
};

export {
  registerUser,
  loginUser,
  logoutUser,
  refreshAccessToken,
  logoutAllSessions,
  getCurrentUser,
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
};

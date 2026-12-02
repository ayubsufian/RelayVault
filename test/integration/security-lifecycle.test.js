import test from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';

const enabled = process.env.RUN_INTEGRATION_TESTS === 'true';
const maybeTest = enabled ? test : test.skip;

maybeTest('MFA lifecycle, recovery codes, OAuth failure/replay, sessions, and exhausted outbox jobs', async (t) => {
  const { createServer } = await import('../../backend/src/server.js');
  const runtime = await createServer({ port: 0 });
  t.after(() => runtime.stop());

  const {
    loginUserService, refreshAccessTokenService, logoutUserService,
    logoutAllSessionsService, startPasswordMfaSetupService,
    confirmMfaSetupService, verifyRecoveryCodeService,
    regenerateRecoveryCodesService, startMfaReplacementService,
    confirmMfaReplacementService, disableMfaService,
    completeGoogleLoginService, completeGoogleLinkService,
  } = await import('../../backend/src/services/auth.service.js');
  const { User } = await import('../../backend/src/models/user.model.js');
  const { MfaFactor } = await import('../../backend/src/models/mfa-factor.model.js');
  const { MfaRecoveryCode } = await import('../../backend/src/models/mfa-recovery-code.model.js');
  const { OAuthLink } = await import('../../backend/src/models/oauth-link.model.js');
  const { Session } = await import('../../backend/src/models/session.model.js');
  const { EmailOutbox } = await import('../../backend/src/models/email-outbox.model.js');
  const { decryptSecret, encryptSecret } = await import('../../backend/src/utils/mfa-crypto.js');
  const { authenticator } = await import('../../backend/src/utils/totp.js');
  const { encryptHandoff } = await import('../../backend/src/utils/secret-crypto.js');
  const { processNextEmailJob } = await import('../../backend/src/services/email-outbox.service.js');

  const suffix = `${Date.now()}${crypto.randomInt(100000, 999999)}`;
  const password = 'CorrectHorseBattery!2';
  const user = await User.create({ username: `lifecycle${suffix}`, email: `lifecycle${suffix}@example.test`, password, isEmailVerified: true });

  const setup = await startPasswordMfaSetupService({ userId: user._id.toString(), currentPassword: password });
  assert.equal(setup.success, true);
  let factor = await MfaFactor.findOne({ userId: user._id });
  const setupSecret = decryptSecret(factor.pendingSecretEncrypted);
  const setupCode = (await import('otplib')).generate({ secret: setupSecret });
  const confirmed = await confirmMfaSetupService(user._id.toString(), setupCode);
  assert.equal(confirmed.success, true);
  assert.equal(confirmed.recoveryCodes.length, 10);

  let login = await loginUserService(user.email, password);
  assert.equal(login.mfaRequired, true);
  const badRecovery = await verifyRecoveryCodeService(login.mfaChallenge, 'not-a-code');
  assert.equal(badRecovery.error, 'MFA_INVALID');
  const recovery = await verifyRecoveryCodeService(login.mfaChallenge, confirmed.recoveryCodes[0]);
  assert.equal(recovery.success, true);
  const replayRecovery = await verifyRecoveryCodeService(login.mfaChallenge, confirmed.recoveryCodes[1]);
  assert.equal(replayRecovery.error, 'MFA_INVALID');

  const regenerated = await regenerateRecoveryCodesService({ userId: user._id.toString(), recoveryCode: confirmed.recoveryCodes[1] });
  assert.equal(regenerated.success, true);
  assert.equal(regenerated.recoveryCodes.length, 10);
  assert.equal(await MfaRecoveryCode.countDocuments({ userId: user._id, usedAt: null }), 10);

  factor = await MfaFactor.findOne({ userId: user._id });
  await MfaFactor.updateOne({ _id: factor._id }, { $set: { lastUsedStep: null } });
  const replacementStart = await startMfaReplacementService(user._id.toString(), (await import('otplib')).generate({ secret: decryptSecret(factor.secretEncrypted) }));
  assert.equal(replacementStart.success, true);
  factor = await MfaFactor.findOne({ userId: user._id });
  const replacementSecret = decryptSecret(factor.pendingSecretEncrypted);
  assert.equal((await confirmMfaReplacementService(user._id.toString(), (await import('otplib')).generate({ secret: replacementSecret }))).success, true);

  factor = await MfaFactor.findOne({ userId: user._id });
  await MfaFactor.updateOne({ _id: factor._id }, { $set: { lastUsedStep: null } });
  const disabled = await disableMfaService({ userId: user._id.toString(), currentPassword: password, code: (await import('otplib')).generate({ secret: decryptSecret(factor.secretEncrypted) }), authMethods: ['pwd'] });
  assert.equal(disabled.success, true);
  assert.equal(await MfaFactor.exists({ userId: user._id }), null);
  assert.equal(await MfaRecoveryCode.countDocuments({ userId: user._id }), 0);

  login = await loginUserService(user.email, password);
  assert.ok(login.refreshToken);
  let session = await Session.findOne({ userId: user._id, revokedAt: null });
  assert.ok(session.absoluteExpiresAt);
  assert.ok(session.idleExpiresAt);
  assert.ok(session.lastUsedAt);
  assert.ok(session.absoluteExpiresAt > session.idleExpiresAt);
  const refreshed = await refreshAccessTokenService(login.refreshToken);
  assert.ok(refreshed?.refreshToken);
  const rotated = await Session.findOne({ tokenHash: (await import('../../backend/src/utils/token.js')).hashToken(refreshed.refreshToken) });
  assert.equal(rotated.absoluteExpiresAt.getTime(), session.absoluteExpiresAt.getTime());
  assert.ok(rotated.idleExpiresAt > session.idleExpiresAt);
  await logoutUserService(refreshed.refreshToken);
  assert.equal(await refreshAccessTokenService(refreshed.refreshToken), null);
  await logoutAllSessionsService(user._id);
  assert.equal(await refreshAccessTokenService(login.refreshToken), null);
  assert.equal(await refreshAccessTokenService('not-a-jwt'), null);

  login = await loginUserService(user.email, password);
  session = await Session.findOne({ tokenHash: (await import('../../backend/src/utils/token.js')).hashToken(login.refreshToken) });
  await Session.updateOne({ _id: session._id }, { $set: { absoluteExpiresAt: new Date(Date.now() - 1), expiresAt: new Date(Date.now() - 1) } });
  assert.equal(await refreshAccessTokenService(login.refreshToken), null);

  assert.deepEqual(await completeGoogleLoginService({ code: 'x', state: 'a', savedState: 'b', verifier: 'v' }), { invalidState: true });
  assert.deepEqual(await completeGoogleLoginService({ code: null, state: null, savedState: null, verifier: null }), { invalidRequest: true });
  assert.deepEqual(await completeGoogleLinkService(null, null), { invalid: true });
  const oauthLink = await OAuthLink.create({ userId: user._id, state: `state-${suffix}`, codeVerifier: 'verifier', purpose: 'account-link', expiresAt: new Date(Date.now() + 60_000) });
  const failedLink = await completeGoogleLinkService('invalid-code', oauthLink.state);
  assert.deepEqual(failedLink, { invalidGoogleRequest: true });
  assert.equal(await OAuthLink.findById(oauthLink._id), null);
  assert.deepEqual(await completeGoogleLinkService('invalid-code', oauthLink.state), { invalid: true });

  const job = await EmailOutbox.create({
    type: 'handoff-shared', aggregateType: 'user', aggregateId: user._id,
    idempotencyKey: `exhausted-${suffix}`, providerIdempotencyKey: `provider-exhausted-${suffix}`,
    recipientEmail: user.email, payloadEncrypted: encryptHandoff(JSON.stringify({ title: 'x', redemptionUrl: 'https://example.test', expiresAt: new Date() })),
    status: 'pending', attempts: 3, nextAttemptAt: new Date(),
  });
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async () => new Response('provider failure', { status: 503 });
  try { assert.equal(await processNextEmailJob(), true); } finally { globalThis.fetch = originalFetch; }
  const exhausted = await EmailOutbox.findById(job._id).lean();
  assert.equal(exhausted.status, 'failed');
  assert.equal(exhausted.attempts, 4);
});

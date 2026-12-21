import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import mongoose from 'mongoose';
import { integrationTest, mockBrevoProvider } from '../support/integration.js';

integrationTest('security lifecycle flows', async (t) => {
  mockBrevoProvider(t);

  const { createServer } = await import('../../src/server.js');
  const runtime = await createServer({ port: 0, startWorker: false });
  t.after(() => runtime.stop());

  const {
    loginUserService,
    refreshAccessTokenService,
    logoutUserService,
    logoutAllSessionsService,
    startPasswordMfaSetupService,
    confirmMfaSetupService,
    verifyRecoveryCodeService,
    regenerateRecoveryCodesService,
    startMfaReplacementService,
    confirmMfaReplacementService,
    disableMfaService,
    completeGoogleLoginService,
    completeGoogleLinkService,
  } = await import('../../src/services/auth.service.js');
  const { User } = await import('../../src/models/user.model.js');
  const { MfaFactor } = await import('../../src/models/mfa-factor.model.js');
  const { MfaRecoveryCode } = await import('../../src/models/mfa-recovery-code.model.js');
  const { OAuthLink } = await import('../../src/models/oauth-link.model.js');
  const { Session } = await import('../../src/models/session.model.js');
  const { EmailOutbox } = await import('../../src/models/email-outbox.model.js');
  const { decryptSecret, encryptSecret } = await import('../../src/utils/mfa-crypto.js');
  const { encryptHandoff } = await import('../../src/utils/secret-crypto.js');
  const { authenticator } = await import('../../src/utils/totp.js');
  const { processNextEmailJob } = await import('../../src/services/email-outbox.service.js');
  const { hashToken } = await import('../../src/utils/token.js');
  const { generate } = await import('otplib');

  const suffix = `${Date.now()}${crypto.randomInt(100000, 999999)}`;
  const password = 'CorrectHorseBattery!2';
  const createUser = (prefix) => User.create({
    name: `${prefix} ${suffix}`,
    email: `${prefix}${suffix}@example.test`,
    password,
    isEmailVerified: true,
  });

  await t.test('MFA setup, recovery, replacement, and disablement', async () => {
    const user = await createUser('mfa');
    const setup = await startPasswordMfaSetupService({
      userId: user._id.toString(),
      currentPassword: password,
    });
    assert.match(setup.qrCode, /^data:image\/png;base64,/);
    assert.equal(setup.error, undefined);

    let factor = await MfaFactor.findOne({ userId: user._id });
    const setupSecret = decryptSecret(factor.secretEncrypted);
    const confirmed = await confirmMfaSetupService(
      user._id.toString(),
      await generate({ secret: setupSecret }),
    );
    assert.equal(confirmed.success, true);
    assert.equal(confirmed.recoveryCodes.length, 10);

    const login = await loginUserService(user.email, password);
    assert.equal(login.mfaRequired, true);
    assert.equal((await verifyRecoveryCodeService(login.mfaChallenge, 'not-a-code')).error, 'MFA_INVALID');
    assert.equal((await verifyRecoveryCodeService(login.mfaChallenge, confirmed.recoveryCodes[0])).success, true);
    assert.equal((await verifyRecoveryCodeService(login.mfaChallenge, confirmed.recoveryCodes[1])).error, 'MFA_INVALID');

    const regenerated = await regenerateRecoveryCodesService({
      userId: user._id.toString(),
      recoveryCode: confirmed.recoveryCodes[1],
    });
    assert.equal(regenerated.success, true);
    assert.equal(regenerated.recoveryCodes.length, 10);
    assert.equal(await MfaRecoveryCode.countDocuments({ userId: user._id, usedAt: null }), 10);

    factor = await MfaFactor.findOne({ userId: user._id });
    await MfaFactor.updateOne({ _id: factor._id }, { $set: { lastUsedStep: null } });
    const replacementStart = await startMfaReplacementService(
      user._id.toString(),
      await generate({ secret: decryptSecret(factor.secretEncrypted) }),
    );
    assert.equal(replacementStart.success, true);

    factor = await MfaFactor.findOne({ userId: user._id });
    const replacementSecret = decryptSecret(factor.pendingSecretEncrypted);
    const replacement = await confirmMfaReplacementService(
      user._id.toString(),
      await generate({ secret: replacementSecret }),
    );
    assert.equal(replacement.success, true);

    factor = await MfaFactor.findOne({ userId: user._id });
    await MfaFactor.updateOne({ _id: factor._id }, { $set: { lastUsedStep: null } });
    const disabled = await disableMfaService({
      userId: user._id.toString(),
      currentPassword: password,
      code: await generate({ secret: decryptSecret(factor.secretEncrypted) }),
      authMethods: ['pwd'],
    });
    assert.equal(disabled.success, true);
    assert.equal(await MfaFactor.exists({ userId: user._id }), null);
    assert.equal(await MfaRecoveryCode.countDocuments({ userId: user._id }), 0);
  });

  await t.test('refresh rotation, logout, and session expiry', async () => {
    const user = await createUser('session');
    let login = await loginUserService(user.email, password);
    assert.ok(login.refreshToken);

    let session = await Session.findOne({ userId: user._id, revokedAt: null });
    assert.ok(session.absoluteExpiresAt);
    assert.ok(session.idleExpiresAt);
    assert.ok(session.lastUsedAt);
    assert.ok(session.absoluteExpiresAt > session.idleExpiresAt);

    const refreshed = await refreshAccessTokenService(login.refreshToken);
    assert.ok(refreshed?.refreshToken);
    const rotated = await Session.findOne({
      tokenHash: hashToken(refreshed.refreshToken),
    });
    assert.equal(rotated.absoluteExpiresAt.getTime(), session.absoluteExpiresAt.getTime());
    assert.ok(rotated.idleExpiresAt > session.idleExpiresAt);

    await logoutUserService(refreshed.refreshToken);
    assert.equal(await refreshAccessTokenService(refreshed.refreshToken), null);
    await logoutAllSessionsService(user._id);
    assert.equal(await refreshAccessTokenService(login.refreshToken), null);
    assert.equal(await refreshAccessTokenService('not-a-jwt'), null);

    login = await loginUserService(user.email, password);
    session = await Session.findOne({ tokenHash: hashToken(login.refreshToken) });
    await Session.updateOne(
      { _id: session._id },
      { $set: { absoluteExpiresAt: new Date(Date.now() - 1), expiresAt: new Date(Date.now() - 1) } },
    );
    assert.equal(await refreshAccessTokenService(login.refreshToken), null);
  });

  await t.test('OAuth rejects invalid, mismatched, and replayed state without contacting Google', async () => {
    assert.deepEqual(
      await completeGoogleLoginService({ code: 'x', state: 'a', savedState: 'b', verifier: 'v' }),
      { invalidState: true },
    );
    assert.deepEqual(
      await completeGoogleLoginService({ code: null, state: null, savedState: null, verifier: null }),
      { invalidRequest: true },
    );
    assert.deepEqual(await completeGoogleLinkService(null, null), { invalid: true });

    const user = await createUser('oauth');
    const mismatched = await OAuthLink.create({
      userId: user._id,
      state: `mismatch-${suffix}`,
      codeVerifier: 'test-verifier',
      purpose: 'account-link',
      expiresAt: new Date(Date.now() + 60_000),
    });
    assert.deepEqual(
      await completeGoogleLinkService('unused-test-code', `wrong-${mismatched.state}`),
      { invalid: true },
    );
    assert.equal((await OAuthLink.findById(mismatched._id)).claimedAt, null);

    const replayed = await OAuthLink.create({
      userId: user._id,
      state: `replayed-${suffix}`,
      codeVerifier: 'test-verifier',
      purpose: 'account-link',
      claimedAt: new Date(),
      expiresAt: new Date(Date.now() + 60_000),
    });
    assert.deepEqual(
      await completeGoogleLinkService('unused-test-code', replayed.state),
      { invalid: true },
    );
  });

  await t.test('an exhausted email job is marked failed', async () => {
    await EmailOutbox.deleteMany({});
    const job = await EmailOutbox.create({
      type: 'handoff-shared',
      aggregateType: 'user',
      aggregateId: new mongoose.Types.ObjectId(),
      idempotencyKey: `exhausted-${suffix}`,
      providerIdempotencyKey: `provider-exhausted-${suffix}`,
      recipientEmail: 'recipient@example.test',
      payloadEncrypted: encryptHandoff(JSON.stringify({
        title: 'x',
        redemptionUrl: 'https://example.test',
        expiresAt: new Date(),
      })),
      status: 'pending',
      attempts: 3,
      nextAttemptAt: new Date(),
    });

    const originalFetch = globalThis.fetch;
    globalThis.fetch = async () => new Response('provider failure', { status: 503 });
    try {
      assert.equal(await processNextEmailJob(), true);
    } finally {
      globalThis.fetch = originalFetch;
    }

    const exhausted = await EmailOutbox.findById(job._id).lean();
    assert.equal(exhausted.status, 'failed');
    assert.equal(exhausted.attempts, 4);
  });
});

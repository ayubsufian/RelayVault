import test from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';

const enabled = process.env.RUN_INTEGRATION_TESTS === 'true';
const maybeTest = enabled ? test : test.skip;

maybeTest('authentication, MFA, OAuth state, replay, concurrency, and outbox failure paths', async (t) => {
  const { createServer } = await import('../../backend/src/server.js');
  const runtime = await createServer({ port: 0 });
  t.after(() => runtime.stop());

  const baseUrl = `http://127.0.0.1:${runtime.server.address().port}/api/v1`;
  const json = async (path, options = {}) => {
    const response = await fetch(`${baseUrl}${path}`, {
      ...options,
      headers: { 'content-type': 'application/json', ...options.headers },
    });
    return { response, body: await response.json() };
  };
  const suffix = `${Date.now()}${crypto.randomInt(100000, 999999)}`;
  const account = { username: `security${suffix}`, email: `security${suffix}@example.test`, password: 'CorrectHorseBattery!1' };

  const { User } = await import('../../backend/src/models/user.model.js');
  const { MfaFactor } = await import('../../backend/src/models/mfa-factor.model.js');
  const { MfaChallenge } = await import('../../backend/src/models/mfa-challenge.model.js');
  const { Handoff } = await import('../../backend/src/models/handoff.model.js');
  const { HandoffToken } = await import('../../backend/src/models/handoff-token.model.js');
  const { EmailOutbox } = await import('../../backend/src/models/email-outbox.model.js');
  const { encryptSecret } = await import('../../backend/src/utils/mfa-crypto.js');
  const { encryptHandoff } = await import('../../backend/src/utils/secret-crypto.js');
  const { authenticator } = await import('../../backend/src/utils/totp.js');
  const { redeemHandoffService } = await import('../../backend/src/services/handoff.service.js');
  const { processNextEmailJob } = await import('../../backend/src/services/email-outbox.service.js');

  await json('/auth/register', { method: 'POST', body: JSON.stringify(account) });
  await User.updateOne({ email: account.email }, { $set: { isEmailVerified: true } });

  const factorSecret = authenticator.generateSecret();
  const user = await User.findOne({ email: account.email });
  await MfaFactor.create({ userId: user._id, type: 'totp', secretEncrypted: encryptSecret(factorSecret), enabledAt: new Date() });

  let result = await json('/auth/login', { method: 'POST', body: JSON.stringify(account) });
  assert.equal(result.response.status, 200);
  assert.equal(result.body.mfaRequired, true);
  assert.ok(result.body.challenge);

  // The project wrapper intentionally exposes verification only; generate a
  // current test code through otplib's public API.
  const { generate } = await import('otplib');
  const mfaCode = generate({ secret: factorSecret });
  result = await json('/auth/mfa/verify', { method: 'POST', body: JSON.stringify({ challenge: result.body.challenge, code: mfaCode }) });
  assert.equal(result.response.status, 200);
  assert.ok(result.body.accessToken);

  const oauthStart = await fetch(`${baseUrl}/auth/google`, { redirect: 'manual' });
  assert.equal(oauthStart.status, 302);
  assert.match(oauthStart.headers.get('set-cookie') || '', /googleState=/);
  assert.match(oauthStart.headers.get('location') || '', /code_challenge=/);

  const invalidOauth = await json('/auth/google/callback?code=bad&state=bad');
  assert.equal(invalidOauth.response.status, 400);

  const rawToken = crypto.randomBytes(32).toString('base64url');
  const handoff = await Handoff.create({
    ownerId: user._id,
    title: 'Concurrent handoff',
    instructionsEncrypted: encryptHandoff('one-time secret'),
    recipientEmails: ['recipient@example.test'],
    expiresAt: new Date(Date.now() + 60_000),
    status: 'active',
  });
  const { hashToken } = await import('../../backend/src/utils/token.js');
  await HandoffToken.create({ handoffId: handoff._id, tokenHash: hashToken(rawToken), expiresAt: handoff.expiresAt });
  const redemptions = await Promise.allSettled([
    redeemHandoffService(rawToken),
    redeemHandoffService(rawToken),
  ]);
  assert.equal(redemptions.filter((entry) => entry.status === 'fulfilled').length, 1);
  assert.equal(redemptions.filter((entry) => entry.status === 'rejected').length, 1);
  assert.equal((await HandoffToken.findOne({ handoffId: handoff._id })).usedAt !== null, true);

  const staleJob = await EmailOutbox.create({
    type: 'handoff-shared', aggregateType: 'handoff', aggregateId: handoff._id,
    idempotencyKey: `test:${suffix}`, providerIdempotencyKey: `provider:${suffix}`,
    recipientEmail: 'recipient@example.test', payloadEncrypted: encryptHandoff(JSON.stringify({ title: 'x', redemptionUrl: 'https://example.test', expiresAt: handoff.expiresAt })),
    status: 'pending', attempts: 0, nextAttemptAt: new Date(),
  });
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async () => new Response('provider failure', { status: 503 });
  try {
    assert.equal(await processNextEmailJob(), true);
  } finally {
    globalThis.fetch = originalFetch;
  }
  const retried = await EmailOutbox.findById(staleJob._id).lean();
  assert.equal(retried.status, 'pending');
  assert.equal(retried.attempts, 1);
  assert.match(retried.lastError, /Brevo email failed/);

  await MfaChallenge.deleteMany({ userId: user._id });
  await MfaFactor.deleteMany({ userId: user._id });
});

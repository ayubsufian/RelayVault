import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import mongoose from 'mongoose';
import { integrationTest, mockBrevoProvider } from '../support/integration.js';

integrationTest('security integration flows', async (t) => {
  mockBrevoProvider(t);

  const { createServer } = await import('../../src/server.js');
  const runtime = await createServer({ port: 0, startWorker: false });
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
  const { User } = await import('../../src/models/user.model.js');
  const { MfaFactor } = await import('../../src/models/mfa-factor.model.js');
  const { Handoff } = await import('../../src/models/handoff.model.js');
  const { HandoffToken } = await import('../../src/models/handoff-token.model.js');
  const { EmailOutbox } = await import('../../src/models/email-outbox.model.js');
  const { encryptSecret } = await import('../../src/utils/mfa-crypto.js');
  const { encryptHandoff } = await import('../../src/utils/secret-crypto.js');
  const { authenticator } = await import('../../src/utils/totp.js');
  const { redeemHandoffService } = await import('../../src/services/handoff.service.js');
  const { processNextEmailJob } = await import('../../src/services/email-outbox.service.js');
  const { hashToken } = await import('../../src/utils/token.js');
  const { generate } = await import('otplib');

  await t.test('MFA login requires and accepts a current TOTP code', async () => {
    const account = {
      name: `Security ${suffix}`,
      email: `security${suffix}@example.test`,
      password: 'CorrectHorseBattery!1',
    };
    let result = await json('/auth/register', { method: 'POST', body: JSON.stringify(account) });
    assert.equal(result.response.status, 201);
    await User.updateOne({ email: account.email }, { $set: { isEmailVerified: true } });

    const factorSecret = authenticator.generateSecret();
    const user = await User.findOne({ email: account.email });
    await MfaFactor.create({
      userId: user._id,
      type: 'totp',
      secretEncrypted: encryptSecret(factorSecret),
      enabledAt: new Date(),
    });

    result = await json('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email: account.email, password: account.password }),
    });
    assert.equal(result.response.status, 200);
    assert.equal(result.body.mfaRequired, true);
    assert.ok(result.body.challenge);

    result = await json('/auth/mfa/verify', {
      method: 'POST',
      body: JSON.stringify({ challenge: result.body.challenge, code: await generate({ secret: factorSecret }) }),
    });
    assert.equal(result.response.status, 200);
    assert.ok(result.body.accessToken);
  });

  await t.test('OAuth start creates state and an invalid callback is rejected', async () => {
    const oauthStart = await fetch(`${baseUrl}/auth/google`, { redirect: 'manual' });
    assert.equal(oauthStart.status, 302);
    assert.match(oauthStart.headers.get('set-cookie') || '', /googleState=/);
    assert.match(oauthStart.headers.get('location') || '', /code_challenge=/);

    const invalidOauth = await fetch(`${baseUrl}/auth/google/callback?code=bad&state=bad`, {
      redirect: 'manual',
    });
    assert.equal(invalidOauth.status, 302);
    const callbackLocation = new URL(invalidOauth.headers.get('location'));
    assert.equal(callbackLocation.pathname, '/oauth/google/callback');
    assert.equal(callbackLocation.searchParams.get('error'), 'error');
  });

  await t.test('concurrent redemption opens a handoff only once', async () => {
    const rawToken = crypto.randomBytes(32).toString('base64url');
    const handoff = await Handoff.create({
      ownerId: new mongoose.Types.ObjectId(),
      title: 'Concurrent handoff',
      instructionsEncrypted: encryptHandoff('one-time secret'),
      recipientEmails: ['recipient@example.test'],
      expiresAt: new Date(Date.now() + 60_000),
      status: 'active',
    });
    await HandoffToken.create({
      handoffId: handoff._id,
      tokenHash: hashToken(rawToken),
      expiresAt: handoff.expiresAt,
    });

    const redemptions = await Promise.allSettled([
      redeemHandoffService(rawToken),
      redeemHandoffService(rawToken),
    ]);
    assert.equal(redemptions.filter((entry) => entry.status === 'fulfilled').length, 1);
    assert.equal(redemptions.filter((entry) => entry.status === 'rejected').length, 1);
    assert.ok((await HandoffToken.findOne({ handoffId: handoff._id })).usedAt);
  });

  await t.test('a transient email provider failure leaves the job available to retry', async () => {
    await EmailOutbox.deleteMany({});
    const staleJob = await EmailOutbox.create({
      type: 'handoff-shared',
      aggregateType: 'handoff',
      aggregateId: new mongoose.Types.ObjectId(),
      idempotencyKey: `test:${suffix}`,
      providerIdempotencyKey: `provider:${suffix}`,
      recipientEmail: 'recipient@example.test',
      payloadEncrypted: encryptHandoff(JSON.stringify({
        title: 'x',
        redemptionUrl: 'https://example.test',
        expiresAt: new Date(Date.now() + 60_000),
      })),
      status: 'pending',
      attempts: 0,
      nextAttemptAt: new Date(),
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
  });
});

import assert from 'node:assert/strict';
import { integrationTest, mockBrevoProvider } from '../support/integration.js';

integrationTest('auth and handoff HTTP integration', async (t) => {
  mockBrevoProvider(t);
  const { createServer } = await import('../../src/server.js');
  const runtime = await createServer({ port: 0, startWorker: false });
  const baseUrl = `http://127.0.0.1:${runtime.server.address().port}/api/v1`;
  t.after(() => runtime.stop());

  const suffix = `${Date.now()}${Math.floor(Math.random() * 1e6)}`;
  const first = { name: `First ${suffix}`, email: `first${suffix}@example.test`, password: 'CorrectHorseBatteryStaple!1' };
  const second = { name: `Second ${suffix}`, email: `second${suffix}@example.test`, password: 'CorrectHorseBatteryStaple!2' };
  const json = async (path, options = {}) => {
    const response = await fetch(`${baseUrl}${path}`, { ...options, headers: { 'content-type': 'application/json', ...options.headers } });
    return { response, body: await response.json() };
  };

  let result = await json('/auth/register', { method: 'POST', body: JSON.stringify(first) });
  assert.equal(result.response.status, 201);
  const { User } = await import('../../src/models/user.model.js');
  await User.updateOne({ email: first.email }, { $set: { isEmailVerified: true } });

  result = await json('/auth/login', { method: 'POST', body: JSON.stringify({ email: first.email, password: first.password }) });
  assert.equal(result.response.status, 200);
  const firstToken = result.body.accessToken;
  const refreshCookie = result.response.headers.get('set-cookie')?.split(';', 1)[0];
  assert.ok(refreshCookie?.startsWith('refreshToken='));

  const refreshes = await Promise.all([
    json('/auth/refresh', { method: 'POST', headers: { cookie: refreshCookie } }),
    json('/auth/refresh', { method: 'POST', headers: { cookie: refreshCookie } }),
  ]);
  assert.deepEqual(refreshes.map(({ response }) => response.status).sort(), [200, 401]);

  result = await json('/handoffs');
  assert.equal(result.response.status, 401);

  result = await json('/handoffs', { method: 'POST', headers: { authorization: `Bearer ${firstToken}` }, body: JSON.stringify({ title: 'Emergency', instructions: 'Instructions', recipientEmails: ['recipient@example.test'], expiresAt: new Date(Date.now() + 3600_000).toISOString() }) });
  assert.equal(result.response.status, 201);
  const handoffId = result.body.handoff.id;

  result = await json('/auth/register', { method: 'POST', body: JSON.stringify(second) });
  assert.equal(result.response.status, 201);
  await User.updateOne({ email: second.email }, { $set: { isEmailVerified: true } });
  result = await json('/auth/login', { method: 'POST', body: JSON.stringify({ email: second.email, password: second.password }) });
  assert.equal(result.response.status, 200);
  result = await json(`/handoffs/${handoffId}`, { headers: { authorization: `Bearer ${result.body.accessToken}` } });
  assert.equal(result.response.status, 404);
});

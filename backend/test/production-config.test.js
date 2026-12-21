import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';

const base = {
  NODE_ENV: 'production', PORT: '8000', TRUST_PROXY: '1',
  MONGODB_URI: 'mongodb://localhost:27017/relayvault_test?tls=true',
  REDIS_URL: 'rediss://localhost:6380', CLIENT_URL: 'https://app.example.com',
  ACCESS_TOKEN_SECRET: 'a'.repeat(64), REFRESH_TOKEN_SECRET: 'b'.repeat(64), MFA_REAUTH_SECRET: 'c'.repeat(64),
  METRICS_TOKEN: 'd'.repeat(64),
  MFA_ENCRYPTION_KEY: Buffer.alloc(32, 1).toString('base64'), HANDOFF_ENCRYPTION_KEY: Buffer.alloc(32, 2).toString('base64'),
  BREVO_API_KEY: 'test', BREVO_SENDER_EMAIL: 'test@example.com', GOOGLE_CLIENT_ID: 'test', GOOGLE_CLIENT_SECRET: 'test',
  GOOGLE_REDIRECT_URI: 'https://api.example.com/api/v1/auth/google/callback',
  GOOGLE_LINK_REDIRECT_URI: 'https://api.example.com/api/v1/auth/google/link/callback',
  GOOGLE_MFA_REAUTH_REDIRECT_URI: 'https://api.example.com/api/v1/auth/google/mfa-reauth/callback',
};

const run = (overrides = {}) => spawnSync(process.execPath, ['-e', "import('./src/config/env.js')"], { encoding: 'utf8', env: { ...process.env, ...base, ...overrides } });

test('production configuration accepts HTTPS endpoints and strong keys', () => {
  assert.equal(run().status, 0);
});

test('production configuration rejects non-HTTPS browser endpoints', () => {
  const result = run({ CLIENT_URL: 'http://app.example.com' });
  assert.notEqual(result.status, 0);
  assert.match(result.stderr, /CLIENT_URL/);
});

test('configuration rejects weak secrets', () => {
  const result = run({ MFA_REAUTH_SECRET: 'short' });
  assert.notEqual(result.status, 0);
  assert.match(result.stderr, /MFA_REAUTH_SECRET/);
});

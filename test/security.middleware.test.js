import test from 'node:test';
import assert from 'node:assert/strict';

process.env.MFA_REAUTH_SECRET ||= 'test-mfa-reauth-secret-32-characters';
const { securityHeaders, cors, requireTrustedOrigin } = await import('../backend/src/middleware/security.middleware.js');

const response = () => ({ headers: {}, statusCode: 200, set(values, value) { if (typeof values === 'string') this.headers[values] = value; else Object.assign(this.headers, values); return this; }, sendStatus(code) { this.statusCode = code; return this; } });
const request = (overrides = {}) => ({ method: 'GET', cookies: {}, get(name) { return overrides[name] ?? overrides[name.toLowerCase()]; }, ...overrides });

test('security headers are set', () => {
  const res = response(); securityHeaders(request(), res, () => {});
  assert.equal(res.headers['X-Content-Type-Options'], 'nosniff');
  assert.equal(res.headers['X-Frame-Options'], 'DENY');
});

test('CORS rejects an untrusted origin', () => {
  assert.throws(() => cors(request({ Origin: 'https://attacker.example' }), response(), () => {}), /Origin is not allowed/);
});

test('CORS handles the configured origin and preflight', () => {
  const res = response(); cors(request({ method: 'OPTIONS', Origin: process.env.CLIENT_URL }), res, () => {});
  assert.equal(res.statusCode, 204);
  assert.equal(res.headers['Access-Control-Allow-Credentials'], 'true');
});

test('cookie-authenticated mutations require the trusted origin', () => {
  assert.throws(() => requireTrustedOrigin(request({ method: 'POST', Origin: 'https://attacker.example', cookies: { refreshToken: 'x' } }), response(), () => {}), /origin is not allowed/);
});

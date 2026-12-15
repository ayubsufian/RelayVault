import { env } from '../config/env.js';
import HttpError from '../utils/http-error.js';

const allowedOrigin = new URL(env.clientUrl).origin;

const securityHeaders = (req, res, next) => {
  res.set({
    'X-Content-Type-Options': 'nosniff',
    'X-Frame-Options': 'DENY',
    'Referrer-Policy': 'strict-origin-when-cross-origin',
    'Permissions-Policy': 'camera=(), microphone=(), geolocation=()',
    'Cross-Origin-Opener-Policy': 'same-origin',
    'Cross-Origin-Resource-Policy': 'same-site',
  });
  if (env.isProduction) res.set('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
  next();
};

const cors = (req, res, next) => {
  const origin = req.get('Origin');
  if (origin && origin !== allowedOrigin) throw new HttpError('Origin is not allowed', 403);
  if (origin) {
    res.set({ 'Access-Control-Allow-Origin': allowedOrigin, 'Access-Control-Allow-Credentials': 'true', Vary: 'Origin' });
  }
  if (req.method === 'OPTIONS') {
    res.set({ 'Access-Control-Allow-Methods': 'GET,POST,PUT,PATCH,DELETE,OPTIONS', 'Access-Control-Allow-Headers': 'Authorization, Content-Type, X-Request-Id, X-Attachment-Name, X-Upload-Id' });
    return res.sendStatus(204);
  }
  next();
};

// SameSite cookies are the primary CSRF defense. This origin check is defense-in-depth
// for cookie-authenticated state-changing requests and does not affect bearer requests.
const requireTrustedOrigin = (req, res, next) => {
  if (!['POST', 'PUT', 'PATCH', 'DELETE'].includes(req.method) || !req.cookies?.refreshToken) return next();
  let origin = req.get('Origin');
  if (!origin && req.get('Referer')) {
    try { origin = new URL(req.get('Referer')).origin; } catch { origin = null; }
  }
  if (origin && origin !== allowedOrigin) throw new HttpError('Request origin is not allowed', 403);
  next();
};

export { securityHeaders, cors, requireTrustedOrigin };

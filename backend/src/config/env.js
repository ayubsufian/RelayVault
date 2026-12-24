import dotenv from 'dotenv';

if (process.env.NODE_ENV !== 'production') {
  dotenv.config({
    path: new URL('../../.env', import.meta.url),
  });
}

const requiredEnvVars = [
  'MONGODB_URI',
  'ACCESS_TOKEN_SECRET',
  'REFRESH_TOKEN_SECRET',
  'BREVO_API_KEY',
  'BREVO_SENDER_EMAIL',
  'CLIENT_URL',
  'GOOGLE_CLIENT_ID',
  'GOOGLE_CLIENT_SECRET',
  'GOOGLE_REDIRECT_URI',
  'GOOGLE_LINK_REDIRECT_URI',
  'MFA_ENCRYPTION_KEY',
  'MFA_REAUTH_SECRET',
  'GOOGLE_MFA_REAUTH_REDIRECT_URI',
  'HANDOFF_ENCRYPTION_KEY',
  'REDIS_URL',
  ...(process.env.NODE_ENV === 'production' ? ['METRICS_TOKEN', 'TRUST_PROXY'] : []),
];

const missingEnvVars = requiredEnvVars.filter((name) => !process.env[name]);

const requireUrl = (name, { allowMongo = false } = {}) => {
  try {
    const parsed = new URL(process.env[name]);
    const allowed = allowMongo ? ['mongodb:', 'mongodb+srv:'] : ['http:', 'https:'];
    if (!allowed.includes(parsed.protocol)) throw new Error();
    if (process.env.NODE_ENV === 'production' && name !== 'MONGODB_URI' && parsed.protocol !== 'https:') throw new Error();
  } catch { throw new Error(`${name} must be a valid ${process.env.NODE_ENV === 'production' ? 'HTTPS' : 'HTTP(S)'} URL`); }
};
const requireSecret = (name, minimum = 32) => {
  if (process.env[name].length < minimum) throw new Error(`${name} must be at least ${minimum} characters`);
};

if (missingEnvVars.length > 0) {
  throw new Error(
    `Missing required environment variables: ${missingEnvVars.join(', ')}`,
  );
}

for (const name of ['ACCESS_TOKEN_SECRET', 'REFRESH_TOKEN_SECRET', 'MFA_REAUTH_SECRET']) requireSecret(name);
if (process.env.NODE_ENV === 'production') requireSecret('METRICS_TOKEN');
for (const name of ['MFA_ENCRYPTION_KEY', 'HANDOFF_ENCRYPTION_KEY']) {
  try { if (Buffer.from(process.env[name], 'base64').length !== 32) throw new Error(); }
  catch { throw new Error(`${name} must be a base64-encoded 32-byte key`); }
}
requireUrl('MONGODB_URI', { allowMongo: true });
if (process.env.NODE_ENV === 'production') {
  const mongoUri = new URL(process.env.MONGODB_URI);
  const tlsOption = (mongoUri.searchParams.get('tls') ?? mongoUri.searchParams.get('ssl'))?.toLowerCase();
  const tlsDisabled = mongoUri.protocol === 'mongodb+srv:' && tlsOption === 'false';
  const tlsMissing = mongoUri.protocol === 'mongodb:' && tlsOption !== 'true';
  if (tlsDisabled || tlsMissing) throw new Error('MONGODB_URI must use TLS in production');
}
for (const name of ['CLIENT_URL', 'GOOGLE_REDIRECT_URI', 'GOOGLE_LINK_REDIRECT_URI', 'GOOGLE_MFA_REAUTH_REDIRECT_URI']) requireUrl(name);
let redisUrl;
try {
  redisUrl = new URL(process.env.REDIS_URL);
} catch { throw new Error('REDIS_URL must be a valid redis:// or rediss:// URL'); }
if (!['redis:', 'rediss:'].includes(redisUrl.protocol)) throw new Error('REDIS_URL must be a valid redis:// or rediss:// URL');
if (process.env.NODE_ENV === 'production' && redisUrl.protocol !== 'rediss:') {
  throw new Error('REDIS_URL must use rediss:// in production');
}
const port = Number(process.env.PORT || 8000);
if (!Number.isInteger(port) || port < 1 || port > 65535) throw new Error('PORT must be an integer between 1 and 65535');
const trustProxy = process.env.TRUST_PROXY === 'true' ? true : Number(process.env.TRUST_PROXY || 0);
if (trustProxy !== true && (!Number.isInteger(trustProxy) || trustProxy < 0)) throw new Error('TRUST_PROXY must be true or a non-negative integer');
if (process.env.NODE_ENV === 'production' && (trustProxy === true || trustProxy < 1)) {
  throw new Error('TRUST_PROXY must be a positive integer in production');
}
const sessionAbsoluteDays = Number(process.env.SESSION_ABSOLUTE_DAYS || 30);
const sessionIdleDays = Number(process.env.SESSION_IDLE_DAYS || 7);
if (!Number.isInteger(sessionAbsoluteDays) || sessionAbsoluteDays < 1) throw new Error('SESSION_ABSOLUTE_DAYS must be a positive integer');
if (!Number.isInteger(sessionIdleDays) || sessionIdleDays < 1 || sessionIdleDays > sessionAbsoluteDays) throw new Error('SESSION_IDLE_DAYS must be a positive integer no greater than SESSION_ABSOLUTE_DAYS');

if (process.env.ACCESS_TOKEN_SECRET === process.env.REFRESH_TOKEN_SECRET) {
  throw new Error(
    'ACCESS_TOKEN_SECRET and REFRESH_TOKEN_SECRET must be different',
  );
}

export const env = {
  port,
  mongodbUri: process.env.MONGODB_URI,
  accessTokenSecret: process.env.ACCESS_TOKEN_SECRET,
  refreshTokenSecret: process.env.REFRESH_TOKEN_SECRET,
  brevoApiKey: process.env.BREVO_API_KEY,
  brevoSenderEmail: process.env.BREVO_SENDER_EMAIL,
  brevoSenderName: process.env.BREVO_SENDER_NAME || 'RelayVault',
  clientUrl: process.env.CLIENT_URL,
  googleClientId: process.env.GOOGLE_CLIENT_ID,
  googleClientSecret: process.env.GOOGLE_CLIENT_SECRET,
  googleRedirectUri: process.env.GOOGLE_REDIRECT_URI,
  googleLinkRedirectUri: process.env.GOOGLE_LINK_REDIRECT_URI,
  mfaEncryptionKey: process.env.MFA_ENCRYPTION_KEY,
  mfaReauthSecret: process.env.MFA_REAUTH_SECRET,
  googleMfaReauthRedirectUri: process.env.GOOGLE_MFA_REAUTH_REDIRECT_URI,
  handoffEncryptionKey: process.env.HANDOFF_ENCRYPTION_KEY,
  redisUrl: process.env.REDIS_URL,
  metricsToken: process.env.METRICS_TOKEN || null,
  trustProxy,
  sessionAbsoluteDays,
  sessionIdleDays,
  isProduction: process.env.NODE_ENV === 'production',
};

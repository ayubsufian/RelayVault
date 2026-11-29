import dotenv from 'dotenv';

dotenv.config({
  path: new URL('../../.env', import.meta.url),
});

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
  'MFA_ENCRYPTION_KEY',
  'MFA_REAUTH_SECRET',
  'GOOGLE_MFA_REAUTH_REDIRECT_URI',
  'HANDOFF_ENCRYPTION_KEY',
  'REDIS_URL',
];

const missingEnvVars = requiredEnvVars.filter((name) => !process.env[name]);

const requireUrl = (name) => {
  try { return new URL(process.env[name]); } catch { throw new Error(`${name} must be a valid URL`); }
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
for (const name of ['MFA_ENCRYPTION_KEY', 'HANDOFF_ENCRYPTION_KEY']) {
  try { if (Buffer.from(process.env[name], 'base64').length !== 32) throw new Error(); }
  catch { throw new Error(`${name} must be a base64-encoded 32-byte key`); }
}
for (const name of ['MONGODB_URI', 'CLIENT_URL', 'GOOGLE_REDIRECT_URI', 'GOOGLE_MFA_REAUTH_REDIRECT_URI', 'REDIS_URL']) requireUrl(name);
const port = Number(process.env.PORT || 8000);
if (!Number.isInteger(port) || port < 1 || port > 65535) throw new Error('PORT must be an integer between 1 and 65535');
const trustProxy = process.env.TRUST_PROXY === 'true' ? true : Number(process.env.TRUST_PROXY || 0);
if (trustProxy !== true && (!Number.isInteger(trustProxy) || trustProxy < 0)) throw new Error('TRUST_PROXY must be true or a non-negative integer');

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
  mfaEncryptionKey: process.env.MFA_ENCRYPTION_KEY,
  mfaReauthSecret: process.env.MFA_REAUTH_SECRET,
  googleMfaReauthRedirectUri: process.env.GOOGLE_MFA_REAUTH_REDIRECT_URI,
  handoffEncryptionKey: process.env.HANDOFF_ENCRYPTION_KEY,
  redisUrl: process.env.REDIS_URL,
  trustProxy,
  isProduction: process.env.NODE_ENV === 'production',
};

import crypto from 'crypto';
import { env } from '../config/env.js';

const ALGORITHM = 'aes-256-gcm';

const getKey = () => {
  const key = Buffer.from(env.handoffEncryptionKey, 'base64');

  if (key.length !== 32) {
    throw new Error('HANDOFF_ENCRYPTION_KEY must decode to 32 bytes');
  }

  return key;
};

const encryptScoped = (plaintext, context) => {
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv(ALGORITHM, getKey(), iv);
  cipher.setAAD(Buffer.from(context, 'utf8'));
  const encrypted = Buffer.concat([
    cipher.update(plaintext),
    cipher.final(),
  ]);
  return [
    'v2',
    iv.toString('base64url'),
    cipher.getAuthTag().toString('base64url'),
    encrypted.toString('base64url'),
  ].join('.');
};

const decryptScoped = (payload, context) => {
  const [version, ivEncoded, tagEncoded, encryptedEncoded] = payload.split('.');
  if (version !== 'v2' || !ivEncoded || !tagEncoded || encryptedEncoded === undefined) {
    throw new Error('Invalid encrypted payload');
  }
  const decipher = crypto.createDecipheriv(
    ALGORITHM,
    getKey(),
    Buffer.from(ivEncoded, 'base64url'),
  );
  decipher.setAAD(Buffer.from(context, 'utf8'));
  decipher.setAuthTag(Buffer.from(tagEncoded, 'base64url'));
  return Buffer.concat([
    decipher.update(Buffer.from(encryptedEncoded, 'base64url')),
    decipher.final(),
  ]);
};

export const encryptHandoff = (plaintext) => {
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv(ALGORITHM, getKey(), iv);

  const encrypted = Buffer.concat([
    cipher.update(plaintext, 'utf8'),
    cipher.final(),
  ]);

  const authTag = cipher.getAuthTag();

  return [
    iv.toString('base64url'),
    authTag.toString('base64url'),
    encrypted.toString('base64url'),
  ].join('.');
};

export const decryptHandoff = (payload) => {
  const [ivEncoded, authTagEncoded, encryptedEncoded] = payload.split('.');

  const decipher = crypto.createDecipheriv(
    ALGORITHM,
    getKey(),
    Buffer.from(ivEncoded, 'base64url'),
  );

  decipher.setAuthTag(Buffer.from(authTagEncoded, 'base64url'));

  const decrypted = Buffer.concat([
    decipher.update(Buffer.from(encryptedEncoded, 'base64url')),
    decipher.final(),
  ]);

  return decrypted.toString('utf8');
};

export const encryptScopedSecret = (plaintext, context) =>
  encryptScoped(Buffer.from(plaintext, 'utf8'), context);

export const decryptScopedSecret = (payload, context) =>
  decryptScoped(payload, context).toString('utf8');

export const encryptScopedBytes = (bytes, context) =>
  encryptScoped(Buffer.from(bytes), context);

export const decryptScopedBytes = (payload, context) =>
  decryptScoped(payload, context);

const audienceKey = () => Buffer.from(crypto.hkdfSync(
  'sha256',
  getKey(),
  Buffer.from('RelayVault handoff key separation v1', 'utf8'),
  Buffer.from('recipient audience hash', 'utf8'),
  32,
));
const uploadFingerprintKey = () => Buffer.from(crypto.hkdfSync(
  'sha256',
  getKey(),
  Buffer.from('RelayVault handoff key separation v1', 'utf8'),
  Buffer.from('attachment retry fingerprint', 'utf8'),
  32,
));
const safetyUploadFingerprintKey = () => Buffer.from(crypto.hkdfSync(
  'sha256',
  getKey(),
  Buffer.from('RelayVault handoff key separation v1', 'utf8'),
  Buffer.from('safety attachment retry fingerprint', 'utf8'),
  32,
));

export const recipientAudienceHash = (email) =>
  crypto.createHmac('sha256', audienceKey())
    .update(email.trim().toLowerCase(), 'utf8')
    .digest('base64url');

export const attachmentUploadFingerprint = (handoffId, uploadId, sectionId, name, contentType, bytes) =>
  crypto.createHmac('sha256', uploadFingerprintKey())
    .update('handoff:' + handoffId + ':upload:' + uploadId + ':section:' + sectionId + ':name:' + name + ':type:' + contentType + '\0', 'utf8')
    .update(bytes)
    .digest('base64url');

export const safetyAttachmentUploadFingerprint = (checkInId, uploadId, name, contentType, bytes) =>
  crypto.createHmac('sha256', safetyUploadFingerprintKey())
    .update('safety-check-in:' + checkInId + ':upload:' + uploadId + ':name:' + name + ':type:' + contentType + '\0', 'utf8')
    .update(bytes)
    .digest('base64url');

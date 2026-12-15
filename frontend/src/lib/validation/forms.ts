const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const maxHandoffLifetimeMs = 30 * 24 * 60 * 60 * 1000;

export const isValidEmail = (email: string) =>
  email.trim().length <= 254 && emailPattern.test(email.trim());

export const passwordProblem = (password: string) => {
  if (password.length < 6) return 'Use at least 6 characters.';
  if (new TextEncoder().encode(password).length > 72) return 'Use no more than 72 bytes.';
  return '';
};

export const validateLogin = (email: string, password: string) => ({
  email: isValidEmail(email) ? '' : 'Enter a valid email address.',
  password: passwordProblem(password),
});

export const validateRegistration = (
  name: string,
  email: string,
  password: string,
) => ({
  name:
    name.trim().length > 80
      ? 'Use a name no longer than 80 characters.'
      : '',
  email: isValidEmail(email) ? '' : 'Enter a valid email address.',
  password: passwordProblem(password),
});

export const validateMfaCode = (code: string) =>
  /^\d{6}$/.test(code) ? '' : 'Enter the 6-digit code from your authenticator app.';

export const validateRecoveryCode = (code: string) =>
  code.trim().length > 0 && code.trim().length <= 128
    ? ''
    : 'Enter a recovery code between 1 and 128 characters.';

export const normalizeRecipients = (value: string) => {
  const raw = value
    .split(/[\n,;]+/)
    .map((email) => email.trim().toLowerCase())
    .filter(Boolean);
  const unique = Array.from(new Set(raw));
  const invalid = unique.filter((email) => !isValidEmail(email));
  if (unique.length === 0) return { emails: unique, error: 'Add at least one recipient email.' };
  if (unique.length > 50) return { emails: unique, error: 'Add no more than 50 recipients.' };
  if (invalid.length) return { emails: unique, error: 'Check these email addresses: ' + invalid.join(', ') };
  return { emails: unique, error: '' };
};

export const validateHandoff = (
  title: string,
  instructions: string,
  recipientsText: string,
  expiresAt: string,
  requireInstructions = true,
) => {
  const details = validateHandoffDetails(title, recipientsText, expiresAt);
  return {
    ...details,
    instructions:
      (requireInstructions && instructions.trim().length < 1) ||
      instructions.trim().length > 20000
        ? requireInstructions
          ? 'Add instructions up to 20,000 characters.'
          : 'Instructions must be 20,000 characters or fewer.'
        : '',
  };
};

export const validateHandoffDetails = (
  title: string,
  recipientsText: string,
  expiresAt: string,
) => {
  const recipients = normalizeRecipients(recipientsText);
  const expiryTime = new Date(expiresAt).getTime();
  return {
    title:
      title.trim().length < 1 || title.trim().length > 120
        ? 'Use a title between 1 and 120 characters.'
        : '',
    recipients: recipients.error,
    expiresAt: !expiresAt || !Number.isFinite(expiryTime) || expiryTime <= Date.now()
      ? 'Choose a future expiry date and time.'
      : expiryTime > Date.now() + maxHandoffLifetimeMs
        ? 'Choose an expiry within the next 30 days.'
        : '',
  };
};

import { env } from '../config/env.js';

const escapeHtml = (value) =>
  String(value)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');

const sendBrevoEmail = async ({
  to,
  subject,
  textContent,
  htmlContent,
  idempotencyKey,
}) => {
  const response = await fetch('https://api.brevo.com/v3/smtp/email', {
    method: 'POST',
    headers: {
      accept: 'application/json',
      'api-key': env.brevoApiKey,
      'content-type': 'application/json',
    },
    body: JSON.stringify({
      sender: {
        name: env.brevoSenderName,
        email: env.brevoSenderEmail,
      },
      to: [{ email: to }],
      subject,
      textContent,
      htmlContent,
      ...(idempotencyKey
        ? { headers: { IdempotencyKey: idempotencyKey } }
        : {}),
    }),
  });

  if (!response.ok) {
    const details = await response.text();
    throw new Error(`Brevo email failed: ${details}`);
  }

  const data = await response.json();

  return data.messageId;
};

const sendPasswordResetEmail = async (email, rawToken, options = {}) => {
  const resetUrl =
    `${env.clientUrl}/reset-password?token=` + encodeURIComponent(rawToken);
  const safeResetUrl = escapeHtml(resetUrl);

  return sendBrevoEmail({
    to: email,
    subject: 'Reset your password',
    textContent: [
      'We received a request to reset your password.',
      '',
      `Reset your password here: ${resetUrl}`,
      '',
      'This link expires in 15 minutes.',
      'If you did not request this, you can ignore this email.',
    ].join('\n'),
    htmlContent: `
          <p>We received a request to reset your password.</p>
          <p>
            <a href="${safeResetUrl}">Reset your password</a>
          </p>
          <p>This link expires in 15 minutes.</p>
          <p>If you did not request this, you can ignore this email.</p>
        `,
    idempotencyKey: options.idempotencyKey,
  });
};

const sendVerificationEmail = async (email, rawToken, options = {}) => {
  const verificationUrl =
    `${env.clientUrl}/verify-email?token=` + encodeURIComponent(rawToken);
  const safeVerificationUrl = escapeHtml(verificationUrl);

  await sendBrevoEmail({
    to: email,
    subject: 'Verify your email address',
    textContent: [
      'Please verify your email address:',
      '',
      verificationUrl,
      '',
      'This link expires in 24 hours.',
    ].join('\n'),
    htmlContent: `<p>Please verify your email address.</p>
          <p>
            <a href="${safeVerificationUrl}">Verify email</a>
          </p>
          <p>This link expires in 24 hours.</p>
        `,
    idempotencyKey: options.idempotencyKey,
  });
};

const sendEmailChangeVerificationEmail = async (email, rawToken, options = {}) => {
  const confirmationUrl =
    `${env.clientUrl}/confirm-email-change?token=` + encodeURIComponent(rawToken);
  const safeConfirmationUrl = escapeHtml(confirmationUrl);

  return sendBrevoEmail({
    to: email,
    subject: 'Confirm your new RelayVault email address',
    textContent: [
      'Confirm this email address to change the sign-in email for your RelayVault account:',
      '',
      confirmationUrl,
      '',
      'This link expires in 30 minutes. Your current email address will remain active until you confirm.',
      'If you did not request this change, you can ignore this message.',
    ].join('\n'),
    htmlContent: `<p>Confirm this email address to change the sign-in email for your RelayVault account.</p>
      <p><a href="${safeConfirmationUrl}">Confirm new email address</a></p>
      <p>This link expires in 30 minutes. Your current email address will remain active until you confirm.</p>
      <p>If you did not request this change, you can ignore this message.</p>`,
    idempotencyKey: options.idempotencyKey,
  });
};

const sendEmailChangeNoticeEmail = async (email, newEmail, options = {}) => {
  const safeNewEmail = escapeHtml(newEmail);
  const recoveryUrl = `${env.clientUrl}/forgot-password`;
  const safeRecoveryUrl = escapeHtml(recoveryUrl);

  return sendBrevoEmail({
    to: email,
    subject: 'Your RelayVault email address changed',
    textContent: [
      `The email address for your RelayVault account changed to ${newEmail}.`,
      'Any Google account linked to RelayVault remains connected.',
      '',
      `If you did not make this change, reset your password: ${recoveryUrl}`,
    ].join('\n'),
    htmlContent: `<p>The email address for your RelayVault account changed to <strong>${safeNewEmail}</strong>.</p>
      <p>Any Google account linked to RelayVault remains connected.</p>
      <p>If you did not make this change, <a href="${safeRecoveryUrl}">reset your password</a>.</p>`,
    idempotencyKey: options.idempotencyKey,
  });
};

const sendMfaChangedEmail = async (email, action, options = {}) => {
  const actionTextByType = {
    enabled: 'enabled',
    replaced: 'replaced',
    disabled: 'disabled',
    'recovery-codes-regenerated': 'regenerated',
  };

  const actionText = actionTextByType[action];

  if (!actionText) {
    throw new TypeError(`Unsupported MFA action: ${action}`);
  }

  const safeActionText = escapeHtml(actionText);

  return sendBrevoEmail({
    to: email,
    subject: 'Your MFA settings changed',
    textContent: [
      `MFA was ${actionText} on your account.`,
      '',
      'If you did not make this change, reset your password and contact support immediately.',
    ].join('\n'),
    htmlContent: `
      <p>MFA was <strong>${safeActionText}</strong> on your account.</p>
      <p>
        If you did not make this change, reset your password and contact
        support immediately.
      </p>
    `,
    idempotencyKey: options.idempotencyKey,
  });
};

const sendHandoffEmail = async (
  email,
  { title, redemptionUrl, expiresAt, maxOpenCount = 1, recipientCount = 1, hasSections = false, idempotencyKey },
) => {
  const expiryDate = new Date(expiresAt);
  const expiryDateText = new Intl.DateTimeFormat('en-US', {
    dateStyle: 'medium',
    timeZone: 'UTC',
  }).format(expiryDate);
  const expiryTimeText = new Intl.DateTimeFormat('en-US', {
    timeStyle: 'short',
    timeZone: 'UTC',
  }).format(expiryDate);
  const expiryText = `${expiryDateText} at ${expiryTimeText} UTC`;
  const safeTitle = escapeHtml(title);
  const safeRedemptionUrl = escapeHtml(redemptionUrl);
  const safeExpiryText = escapeHtml(expiryText);
  const content = hasSections ? 'their assigned sections' : 'the instructions';
  const openingPolicy = maxOpenCount >= recipientCount
    ? `Each recipient link can reveal ${content} once.`
    : maxOpenCount === 1
      ? `Each link works once. The first link opened reveals ${content}; all remaining links then stop working.`
      : `Each link works once. The first ${maxOpenCount} links opened can reveal ${content}; all remaining links stop working when the limit is reached.`;
  const safeOpeningPolicy = escapeHtml(openingPolicy);

  return sendBrevoEmail({
    to: email,
    subject: 'You received a RelayVault handoff',
    textContent: [
      'Someone shared a secure RelayVault handoff with you.',
      '',
      `Title: ${title}`,
      `Open the handoff: ${redemptionUrl}`,
      '',
      `${openingPolicy} This link expires ${expiryText}.`,
      'Do not forward this link. RelayVault will never ask for your password through this email.',
    ].join('\n'),
    htmlContent: `
      <p>Someone shared a secure RelayVault handoff with you.</p>
      <p><strong>Title:</strong> ${safeTitle}</p>
      <p><a href="${safeRedemptionUrl}">Open the handoff</a></p>
      <p>${safeOpeningPolicy} This link expires ${safeExpiryText}.</p>
      <p>Do not forward this link. RelayVault will never ask for your password through this email.</p>
    `,
    idempotencyKey,
  });
};

const sendSafetyContactConfirmationEmail = (email, { confirmationUrl }, options = {}) => {
  const safeUrl = escapeHtml(confirmationUrl);
  return sendBrevoEmail({
    to: email,
    subject: 'Confirm your RelayVault check-in contact email',
    textContent: [
      'Someone added this address as a trusted contact for their RelayVault check-ins.',
      'Confirm that this address can receive a time-limited instructions link if they miss a check-in.',
      '',
      `Confirm contact email: ${confirmationUrl}`,
      '',
      'A missed check-in is a reason to check on someone, not proof of an emergency. RelayVault is not an emergency-response service.',
      'If you do not recognize this request, you can ignore this email.',
    ].join('\n'),
    htmlContent: `<p>Someone added this address as a trusted contact for their RelayVault check-ins.</p>
      <p>Confirm that this address can receive a time-limited instructions link if they miss a check-in.</p>
      <p><a href="${safeUrl}">Confirm this email address</a></p>
      <p>A missed check-in is a reason to check on someone, not proof of an emergency. RelayVault is not an emergency-response service.</p>
      <p>If you do not recognize this request, you can ignore this email.</p>`,
    idempotencyKey: options.idempotencyKey,
  });
};

const sendSafetyCheckInReminderEmail = (email, { checkInUrl, graceEndsAt, timeZone = 'UTC', reminderNumber }, options = {}) => {
  const safeUrl = escapeHtml(checkInUrl);
  const graceText = new Intl.DateTimeFormat('en-US', { dateStyle: 'medium', timeStyle: 'short', timeZone }).format(new Date(graceEndsAt)) + ` ${timeZone}`;
  return sendBrevoEmail({
    to: email,
    subject: reminderNumber === 1 ? 'Your RelayVault check-in is due' : 'Reminder: check in with RelayVault',
    textContent: [
      'Your scheduled RelayVault check-in was missed.',
      `You can check in before ${graceText}. You will receive another reminder during the grace period.`,
      '',
      `Open your check-in: ${checkInUrl}`,
      '',
      'If you are OK, mark yourself OK in RelayVault. If you need more time, snooze or pause the schedule.',
      'A missed check-in is not proof of an emergency.',
    ].join('\n'),
    htmlContent: `<p>Your scheduled RelayVault check-in was missed.</p>
      <p>You can check in before <strong>${escapeHtml(graceText)}</strong>. You will receive another reminder during the grace period.</p>
      <p><a href="${safeUrl}">Open your check-in</a></p>
      <p>If you are OK, mark yourself OK in RelayVault. If you need more time, snooze or pause the schedule. A missed check-in is not proof of an emergency.</p>`,
    idempotencyKey: options.idempotencyKey,
  });
};

const sendSafetyContactAlertEmail = (email, { ownerName, releaseUrl, expiresAt }, options = {}) => {
  const safeName = escapeHtml(ownerName || 'Someone you know');
  const safeUrl = escapeHtml(releaseUrl);
  const expiryText = new Intl.DateTimeFormat('en-US', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'UTC' }).format(new Date(expiresAt)) + ' UTC';
  return sendBrevoEmail({
    to: email,
    subject: 'A RelayVault check-in was missed',
    textContent: [
      `${ownerName || 'Someone you know'} missed a scheduled RelayVault check-in and the grace period has ended.`,
      'This is a reason to check in with them, not proof of an emergency. Please try to contact them directly.',
      'RelayVault is not an emergency-response service.',
      '',
      `Open the instructions they chose to share: ${releaseUrl}`,
      `This link expires ${expiryText}. Do not forward it.`,
    ].join('\n'),
    htmlContent: `<p><strong>${safeName}</strong> missed a scheduled RelayVault check-in and the grace period has ended.</p>
      <p>This is a reason to check in with them, not proof of an emergency. Please try to contact them directly. RelayVault is not an emergency-response service.</p>
      <p><a href="${safeUrl}">Open the instructions they chose to share</a></p>
      <p>This link expires ${escapeHtml(expiryText)}. Do not forward it.</p>`,
    idempotencyKey: options.idempotencyKey,
  });
};

const sendSafetyContactResolvedEmail = (email, { ownerName }, options = {}) => {
  const safeName = escapeHtml(ownerName || 'Your contact');
  return sendBrevoEmail({
    to: email,
    subject: 'RelayVault check-in update',
    textContent: [
      `${ownerName || 'Your contact'} updated their RelayVault check-in schedule.`,
      'If you received a time-limited instructions link from a missed check-in, it is now disabled.',
      'RelayVault is not an emergency-response service.',
    ].join('\n'),
    htmlContent: `<p><strong>${safeName}</strong> updated their RelayVault check-in schedule.</p>
      <p>If you received a time-limited instructions link from a missed check-in, it is now disabled. RelayVault is not an emergency-response service.</p>`,
    idempotencyKey: options.idempotencyKey,
  });
};

export {
  sendPasswordResetEmail,
  sendVerificationEmail,
  sendEmailChangeVerificationEmail,
  sendEmailChangeNoticeEmail,
  sendMfaChangedEmail,
  sendHandoffEmail,
  sendSafetyContactConfirmationEmail,
  sendSafetyCheckInReminderEmail,
  sendSafetyContactAlertEmail,
  sendSafetyContactResolvedEmail,
};

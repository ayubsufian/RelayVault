import { describe, expect, it } from 'vitest';
import {
  normalizeRecipients,
  passwordProblem,
  validateHandoff,
  validateLogin,
  validateMfaCode,
  validateRecoveryCode,
  validateRegistration,
} from './forms';

describe('shared form validation', () => {
  it('validates login email and password', () => {
    expect(validateLogin('person@example.test', 'secret123')).toEqual({ email: '', password: '' });
    expect(validateLogin('wrong', '')).toEqual({
      email: 'Enter a valid email address.',
      password: 'Use at least 6 characters.',
    });
  });

  it('validates registration username, email, and the API password byte limit', () => {
    expect(validateRegistration('Mara', 'mara@example.test', 'secret123')).toEqual({
      username: '',
      email: '',
      password: '',
    });
    expect(validateRegistration(' ', 'not-an-email', 'a'.repeat(73))).toEqual({
      username: 'Use a username between 1 and 30 characters.',
      email: 'Enter a valid email address.',
      password: 'Use no more than 72 bytes.',
    });
    expect(passwordProblem('é'.repeat(37))).toBe('Use no more than 72 bytes.');
  });

  it('validates authenticator and recovery codes', () => {
    expect(validateMfaCode('123456')).toBe('');
    expect(validateMfaCode('12345x')).toContain('6-digit');
    expect(validateRecoveryCode('rv-ABCD-1234')).toBe('');
    expect(validateRecoveryCode('')).toContain('recovery code');
  });

  it('normalizes handoff recipients and catches invalid addresses and counts', () => {
    expect(normalizeRecipients('MARA@example.test\nmara@example.test, lee@example.test').emails).toEqual([
      'mara@example.test',
      'lee@example.test',
    ]);
    expect(normalizeRecipients('bad-address').error).toContain('Check these email addresses');
    expect(normalizeRecipients(Array.from({ length: 51 }, (_, i) => 'p' + i + '@example.test').join('\n')).error).toContain('50');
  });

  it('validates handoff title, instructions, recipient list, and future expiry', () => {
    const past = new Date(Date.now() - 60_000).toISOString().slice(0, 16);
    const withinThirtyDays = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString().slice(0, 16);
    const beyondThirtyDays = new Date(Date.now() + 31 * 24 * 60 * 60 * 1000).toISOString().slice(0, 16);
    expect(validateHandoff('', '', '', past)).toEqual({
      title: 'Use a title between 1 and 120 characters.',
      instructions: 'Add instructions up to 20,000 characters.',
      recipients: 'Add at least one recipient email.',
      expiresAt: 'Choose a future expiry date and time.',
    });
    expect(validateHandoff('Emergency details', 'Call Sam', 'sam@example.test', withinThirtyDays)).toEqual({
      title: '',
      instructions: '',
      recipients: '',
      expiresAt: '',
    });
    expect(validateHandoff('Keep note', '', 'sam@example.test', '2099-01-01T09:00', false).instructions).toBe('');
    expect(validateHandoff('Emergency details', 'Call Sam', 'sam@example.test', beyondThirtyDays).expiresAt).toBe('Choose an expiry within the next 30 days.');
  });
});

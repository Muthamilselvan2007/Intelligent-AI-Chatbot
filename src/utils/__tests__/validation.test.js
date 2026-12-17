import { describe, expect, it } from 'vitest';
import {
  buildConversationTitle,
  validateEmail,
  validateFullName,
  validatePassword,
  mapAuthErrorMessage,
} from '../validation';

describe('chatbot input validation', () => {
  it('accepts trimmed email addresses and rejects malformed addresses', () => {
    expect(validateEmail(' person@example.com ')).toBe('');
    expect(validateEmail('not-an-email')).not.toBe('');
  });

  it('requires stronger passwords for registration', () => {
    expect(validatePassword('short', { isRegistration: true })).not.toBe('');
    expect(validatePassword('long-enough', { isRegistration: true })).toBe('');
  });

  it('bounds profile names and produces a readable conversation title', () => {
    expect(validateFullName('A')).not.toBe('');
    expect(validateFullName('Alex Doe')).toBe('');
    expect(buildConversationTitle('  Explain   this idea  ')).toBe('Explain this idea');
    expect(buildConversationTitle('x'.repeat(60))).toHaveLength(48);
  });

  it('explains how to correct an invalid Firebase web API key', () => {
    const message = mapAuthErrorMessage({
      code: 'auth/api-key-not-valid-please-pass-a-valid-api-key',
    });
    expect(message).toContain('Firebase Console');
    expect(message).toContain('VITE_FIREBASE_API_KEY');
    expect(message).toContain('restart Vite');
  });

  it('explains that Google sign-in falls back to redirect when blocked', () => {
    const message = mapAuthErrorMessage({ code: 'auth/popup-blocked' });
    expect(message).toContain('redirect fallback');
    expect(message).toContain('Allow sign-in popups and redirects');
  });
});

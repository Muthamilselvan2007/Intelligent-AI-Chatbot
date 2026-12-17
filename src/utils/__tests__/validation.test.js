import { describe, expect, it } from 'vitest';
import {
  buildConversationTitle,
  validateEmail,
  validateFullName,
  validatePassword,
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
});

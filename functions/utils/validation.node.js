const assert = require('node:assert/strict');
const test = require('node:test');
const { validateChatRequest } = require('./validation');

test('trims and accepts a valid chat request', () => {
  assert.deepEqual(
    validateChatRequest({ conversationId: 'conversation_123', prompt: '  Hello  ' }),
    {
      conversationId: 'conversation_123',
      prompt: 'Hello',
      mode: 'chat',
      replaceMessageId: null,
    }
  );
});

test('rejects empty or oversized prompts and malformed conversation ids', () => {
  assert.throws(() => validateChatRequest({ conversationId: 'abc', prompt: '  ' }), {
    code: 'invalid-argument',
  });
  assert.throws(() => validateChatRequest({ conversationId: 'abc', prompt: 'x'.repeat(16001) }), {
    code: 'invalid-argument',
  });
  assert.throws(() => validateChatRequest({ conversationId: 'bad/id', prompt: 'Hello' }), {
    code: 'invalid-argument',
  });
});

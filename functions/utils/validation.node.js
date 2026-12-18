const assert = require('node:assert/strict');
const test = require('node:test');
const { validateChatRequest } = require('./validation');
const {
  buildGeminiContents,
  extractInteractionText,
} = require('../providers/geminiProvider');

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

test('builds Gemini contents from user and model history', () => {
  assert.deepEqual(
    buildGeminiContents(
      [
        { role: 'user', message: 'Hello' },
        { role: 'assistant', message: 'Hi there' },
      ],
      'What is 2 + 2?'
    ),
    [
      { role: 'user', parts: [{ text: 'Hello' }] },
      { role: 'model', parts: [{ text: 'Hi there' }] },
      { role: 'user', parts: [{ text: 'What is 2 + 2?' }] },
    ]
  );
});

test('extracts text from Gemini Developer API candidates', () => {
  assert.equal(
    extractInteractionText({
      candidates: [{ content: { parts: [{ text: 'The answer is 4.' }] } }],
    }),
    'The answer is 4.'
  );
});

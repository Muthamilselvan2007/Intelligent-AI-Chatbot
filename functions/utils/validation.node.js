const assert = require('node:assert/strict');
const test = require('node:test');
const { validateChatRequest } = require('./validation');
const { mapProviderError } = require('./providerError');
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

test('maps OpenAI-compatible provider errors to provider-specific messages', () => {
  const result = mapProviderError({ status: 401 }, 'openai');
  assert.equal(result.code, 'failed-precondition');
  assert.match(result.message, /OpenAI-compatible provider rejected the API key/);
  assert.doesNotMatch(result.message, /Gemini/);
});

test('preserves the Gemini quota message for rate-limit errors', () => {
  const result = mapProviderError({ status: 429 }, 'gemini');
  assert.equal(result.code, 'resource-exhausted');
  assert.match(result.message, /Gemini free-tier quota/);
});

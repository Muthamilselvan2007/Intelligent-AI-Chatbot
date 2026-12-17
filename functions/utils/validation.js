const { HttpsError } = require('firebase-functions/v2/https');

const MAX_PROMPT_LENGTH = 16000;
const MAX_ID_LENGTH = 128;
const ID_PATTERN = /^[A-Za-z0-9_-]+$/;

/**
 * Validates and normalizes incoming chat request parameters from the client.
 * Never trusts or reads any userId from client payload.
 */
function validateChatRequest(data) {
  if (!data || typeof data !== 'object') {
    throw new HttpsError('invalid-argument', 'Request payload must be a JSON object.');
  }

  const { conversationId, prompt, mode = 'chat', replaceMessageId = null } = data;

  if (
    typeof conversationId !== 'string' ||
    conversationId.trim().length === 0 ||
    conversationId.length > MAX_ID_LENGTH ||
    !ID_PATTERN.test(conversationId)
  ) {
    throw new HttpsError('invalid-argument', 'A valid conversationId is required.');
  }

  if (typeof prompt !== 'string') {
    throw new HttpsError('invalid-argument', 'Prompt must be a text string.');
  }

  const trimmedPrompt = prompt.trim();
  if (trimmedPrompt.length === 0) {
    throw new HttpsError('invalid-argument', 'Message cannot be empty.');
  }

  if (trimmedPrompt.length > MAX_PROMPT_LENGTH) {
    throw new HttpsError(
      'invalid-argument',
      `Message exceeds the maximum length of ${MAX_PROMPT_LENGTH} characters.`
    );
  }

  if (mode !== 'chat' && mode !== 'regenerate') {
    throw new HttpsError('invalid-argument', 'Invalid request mode.');
  }

  if (
    replaceMessageId !== null &&
    (typeof replaceMessageId !== 'string' ||
      replaceMessageId.length === 0 ||
      replaceMessageId.length > MAX_ID_LENGTH ||
      !ID_PATTERN.test(replaceMessageId))
  ) {
    throw new HttpsError('invalid-argument', 'Invalid replaceMessageId.');
  }

  return {
    conversationId,
    prompt: trimmedPrompt,
    mode,
    replaceMessageId,
  };
}

module.exports = {
  MAX_PROMPT_LENGTH,
  validateChatRequest,
};

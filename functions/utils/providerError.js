function mapProviderError(error, provider) {
  const isGemini = provider === 'gemini';
  const providerName = isGemini ? 'Gemini' : 'OpenAI-compatible provider';
  const status = Number(error?.status || error?.response?.status);
  const providerCode = String(error?.code || '').toUpperCase();

  if (status === 429 || providerCode.includes('RESOURCE_EXHAUSTED')) {
    return {
      code: 'resource-exhausted',
      message: isGemini
        ? "The Gemini free-tier quota is currently exhausted. Please wait and try again, or check your Google AI Studio usage limits."
        : 'The OpenAI-compatible provider rate limit has been reached. Please wait and try again.',
    };
  }
  if (
    status === 401 ||
    status === 403 ||
    providerCode.includes('UNAUTHENTICATED') ||
    providerCode.includes('PERMISSION_DENIED')
  ) {
    return {
      code: 'failed-precondition',
      message: isGemini
        ? 'Gemini rejected the API key. Check that GEMINI_API_KEY is valid and enabled for the Gemini Developer API.'
        : 'The OpenAI-compatible provider rejected the API key. Check that AI_API_KEY is valid.',
    };
  }
  if (status === 400 || status === 404 || providerCode.includes('INVALID_ARGUMENT')) {
    return {
      code: 'failed-precondition',
      message: `${providerName} rejected the request. Check that AI_MODEL names a model available to your API key.`,
    };
  }

  return {
    code: 'unavailable',
    message: `${providerName} could not complete the request. Check the Firebase Functions logs for details, then try again.`,
  };
}

module.exports = { mapProviderError };

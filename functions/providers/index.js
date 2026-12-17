const { generateGeminiResponse } = require('./geminiProvider');
const { generateOpenAIResponse } = require('./openaiCompatibleProvider');

/**
 * Routes AI generation requests to the configured provider.
 * Supported providers: 'gemini' (default) and 'openai' (OpenAI-compatible REST API).
 */
async function generateAiReply({
  provider = 'gemini',
  model = '',
  aiApiKey = '',
  openaiBaseUrl = 'https://api.openai.com/v1',
  systemInstruction,
  history,
  prompt,
}) {
  const normalizedProvider = String(provider || 'gemini').trim().toLowerCase();

  if (normalizedProvider === 'openai') {
    return generateOpenAIResponse({
      apiKey: aiApiKey,
      baseUrl: openaiBaseUrl,
      model,
      systemInstruction,
      history,
      prompt,
    });
  }

  return generateGeminiResponse({
    apiKey: aiApiKey,
    model,
    systemInstruction,
    history,
    prompt,
  });
}

module.exports = {
  generateAiReply,
};

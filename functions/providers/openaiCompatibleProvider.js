const DEFAULT_OPENAI_MODEL = 'gpt-4o-mini';

/**
 * Generates a chat completion from any OpenAI-compatible Chat Completions endpoint.
 */
async function generateOpenAIResponse({
  apiKey,
  baseUrl = 'https://api.openai.com/v1',
  model,
  systemInstruction,
  history,
  prompt,
}) {
  if (!apiKey) {
    throw new Error('OPENAI_API_KEY is not configured.');
  }

  const resolvedModel = model || DEFAULT_OPENAI_MODEL;
  const endpoint = `${baseUrl.replace(/\/+$/, '')}/chat/completions`;

  const messages = [
    { role: 'system', content: systemInstruction },
    ...history.map((item) => ({
      role: item.role === 'assistant' ? 'assistant' : 'user',
      content: item.message,
    })),
    { role: 'user', content: prompt },
  ];

  const response = await fetch(endpoint, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model: resolvedModel,
      messages,
      temperature: 0.7,
    }),
  });

  const payload = await response.json().catch(() => ({}));

  if (!response.ok) {
    const errMsg = payload?.error?.message || `Provider returned HTTP ${response.status}`;
    const error = new Error(errMsg);
    error.status = response.status;
    throw error;
  }

  const text = payload?.choices?.[0]?.message?.content?.trim();
  if (!text) {
    throw new Error('The AI provider returned an empty response.');
  }

  return {
    text,
    model: resolvedModel,
    provider: 'openai',
    usage: payload.usage || null,
  };
}

module.exports = {
  generateOpenAIResponse,
};

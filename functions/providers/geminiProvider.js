const { GoogleGenAI } = require('@google/genai');

const DEFAULT_GEMINI_MODEL = 'gemini-2.5-flash';

function extractInteractionText(interaction) {
  if (typeof interaction?.output_text === 'string' && interaction.output_text.trim()) {
    return interaction.output_text.trim();
  }
  if (typeof interaction?.text === 'string' && interaction.text.trim()) {
    return interaction.text.trim();
  }

  const steps = Array.isArray(interaction?.steps) ? interaction.steps : [];
  const texts = [];
  for (const step of steps) {
    if (step?.type !== 'model_output') continue;
    for (const part of step.content || []) {
      if (part?.type === 'text' && typeof part.text === 'string') {
        texts.push(part.text);
      }
    }
  }
  if (texts.length === 0) {
    const parts = interaction?.candidates?.[0]?.content?.parts;
    if (Array.isArray(parts)) {
      for (const part of parts) {
        if (typeof part?.text === 'string') texts.push(part.text);
      }
    }
  }
  return texts.join('').trim();
}

/**
 * Builds a Gemini Developer API conversation with the recent chat history.
 */
function buildGeminiContents(history = [], prompt) {
  return [
    ...history.map((item) => ({
      role: item.role === 'assistant' ? 'model' : 'user',
      parts: [{ text: String(item.message || '') }],
    })),
    {
      role: 'user',
      parts: [{ text: prompt }],
    },
  ];
}

/**
 * Generates a conversational reply using the Gemini Developer API.
 */
async function generateGeminiResponse({
  apiKey,
  model,
  systemInstruction,
  history = [],
  prompt,
}) {
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY is not configured.');
  }

  const resolvedModel = model || DEFAULT_GEMINI_MODEL;
  const client = new GoogleGenAI({ apiKey });

  const response = await client.models.generateContent({
    model: resolvedModel,
    contents: buildGeminiContents(history, prompt),
    config: {
      systemInstruction,
    },
  });

  const text =
    typeof response?.text === 'function'
      ? response.text()
      : typeof response?.text === 'string'
        ? response.text
        : extractInteractionText(response);
  const normalizedText = typeof text === 'string' ? text.trim() : '';
  if (!normalizedText) {
    throw new Error('Gemini returned an empty response.');
  }

  return {
    text: normalizedText,
    model: resolvedModel,
    provider: 'gemini',
    usage: response.usageMetadata || null,
  };
}

module.exports = {
  DEFAULT_GEMINI_MODEL,
  buildGeminiContents,
  extractInteractionText,
  generateGeminiResponse,
};

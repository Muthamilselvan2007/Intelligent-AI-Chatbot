const { GoogleGenAI } = require('@google/genai');

const DEFAULT_GEMINI_MODEL = 'gemini-2.5-flash';

function extractInteractionText(interaction) {
  if (typeof interaction?.output_text === 'string' && interaction.output_text.trim()) {
    return interaction.output_text.trim();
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
  return texts.join('').trim();
}

/**
 * Generates a conversational reply using the official @google/genai Interactions API.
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

  const steps = [
    ...history.map((item) => ({
      type: item.role === 'assistant' ? 'model_output' : 'user_input',
      content: [{ type: 'text', text: String(item.message || '') }],
    })),
    {
      type: 'user_input',
      content: [{ type: 'text', text: prompt }],
    },
  ];

  const interaction = await client.interactions.create({
    model: resolvedModel,
    system_instruction: systemInstruction,
    input: steps.length === 1 ? prompt : steps,
    store: false,
  });

  const text = extractInteractionText(interaction);
  if (!text) {
    throw new Error('Gemini returned an empty response.');
  }

  return {
    text,
    model: resolvedModel,
    provider: 'gemini',
    usage: interaction.usage || null,
  };
}

module.exports = {
  DEFAULT_GEMINI_MODEL,
  generateGeminiResponse,
};

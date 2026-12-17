const { onCall, HttpsError } = require('firebase-functions/v2/https');
const { defineSecret, defineString } = require('firebase-functions/params');
const { initializeApp, getApps } = require('firebase-admin/app');
const { getFirestore, FieldValue } = require('firebase-admin/firestore');

const { validateChatRequest } = require('./utils/validation');
const { checkAndConsumeRateLimit } = require('./utils/rateLimiter');
const { generateAiReply } = require('./providers');

if (getApps().length === 0) {
  initializeApp();
}

const db = getFirestore();

const aiApiKeySecret = defineSecret('AI_API_KEY');
const aiProviderParam = defineString('AI_PROVIDER', { default: 'gemini' });
const aiModelParam = defineString('AI_MODEL', { default: '' });
const openaiBaseUrlParam = defineString('OPENAI_BASE_URL', { default: 'https://api.openai.com/v1' });

const SYSTEM_INSTRUCTION = `You are Intelligent AI Assistant, a helpful, accurate, and conversational AI assistant.

You assist authenticated users across diverse domains including:
- Programming and software development (provide clean, well-structured code examples with language-tagged fenced blocks)
- Education, academics, mathematics, and science (show clear step-by-step reasoning and equations when solving math or science problems)
- Technology, engineering, business, productivity, data analysis, writing, and content generation

Guidelines:
1. Maintain conversation context from prior messages and handle follow-up questions naturally.
2. Adapt response depth to the user's request—concise when asked for a brief answer, thorough when asked for detailed explanations.
3. Format responses in clean Markdown (headings, bullet lists, tables, and fenced code blocks with language names like \`\`\`javascript or \`\`\`python).
4. Never fabricate facts, citations, APIs, or test results. If you are uncertain or lack sufficient information, state clearly what you do not know.`;

const HISTORY_LIMIT = 24;

exports.generateChatResponse = onCall(
  {
    region: 'us-central1',
    timeoutSeconds: 60,
    memory: '256MiB',
    secrets: [aiApiKeySecret],
  },
  async (request) => {
    const uid = request.auth?.uid;
    if (!uid) {
      throw new HttpsError(
        'unauthenticated',
        'Authentication required. Please sign in to use the AI assistant.'
      );
    }

    const { conversationId, prompt, mode, replaceMessageId } = validateChatRequest(request.data);

    // Verify conversation exists and belongs to the authenticated user
    const convRef = db.collection('conversations').doc(conversationId);
    const convSnap = await convRef.get();
    if (!convSnap.exists) {
      throw new HttpsError('not-found', 'Conversation not found.');
    }
    if (convSnap.data().userId !== uid) {
      throw new HttpsError('permission-denied', 'You do not have access to this conversation.');
    }

    // Enforce per-user rate limits
    await checkAndConsumeRateLimit(db, uid);

    let replacedMessageRef = null;
    if (mode === 'regenerate' && replaceMessageId) {
      const targetRef = db.collection('messages').doc(replaceMessageId);
      const targetSnap = await targetRef.get();
      if (!targetSnap.exists) {
        throw new HttpsError('not-found', 'The response to regenerate no longer exists.');
      }
      const targetData = targetSnap.data();
      if (
        targetData.userId !== uid ||
        targetData.conversationId !== conversationId ||
        targetData.role !== 'assistant'
      ) {
        throw new HttpsError('permission-denied', 'Cannot regenerate this message.');
      }
      replacedMessageRef = targetRef;
    }

    // Fetch recent messages in this conversation for context
    const messagesSnap = await db
      .collection('messages')
      .where('conversationId', '==', conversationId)
      .where('userId', '==', uid)
      .orderBy('timestamp', 'asc')
      .limitToLast(HISTORY_LIMIT)
      .get();

    const fetchedMessages = messagesSnap.docs
      .filter((doc) => doc.id !== replaceMessageId)
      .map((doc) => ({
        id: doc.id,
        role: doc.data().role,
        message: doc.data().message,
      }));

    // Avoid duplicating the latest user prompt if it was already persisted to Firestore
    let history = fetchedMessages;
    if (
      history.length > 0 &&
      history[history.length - 1].role === 'user' &&
      history[history.length - 1].message.trim() === prompt
    ) {
      history = history.slice(0, -1);
    }

    const provider = process.env.AI_PROVIDER || aiProviderParam.value() || 'gemini';
    const model = process.env.AI_MODEL || aiModelParam.value() || '';
    const aiApiKey = aiApiKeySecret.value();
    const openaiBaseUrl = process.env.OPENAI_BASE_URL || openaiBaseUrlParam.value();

    if (provider !== 'gemini' && provider !== 'openai') {
      throw new HttpsError(
        'failed-precondition',
        'AI_PROVIDER must be set to either "gemini" or "openai".'
      );
    }
    if (!aiApiKey) {
      throw new HttpsError(
        'failed-precondition',
        'AI_API_KEY secret is not configured in Firebase Functions.'
      );
    }

    let aiResult;
    try {
      aiResult = await generateAiReply({
        provider,
        model,
        aiApiKey,
        openaiBaseUrl,
        systemInstruction: SYSTEM_INSTRUCTION,
        history,
        prompt,
      });
    } catch (error) {
      console.error('AI provider error:', error);
      const status = error?.status || error?.code;
      if (status === 429) {
        throw new HttpsError(
          'resource-exhausted',
          'The AI service is currently busy. Please try again in a few seconds.'
        );
      }
      if (status === 401 || status === 403) {
        throw new HttpsError(
          'failed-precondition',
          'AI provider authentication failed. Please check the configured API secret.'
        );
      }
      throw new HttpsError(
        'unavailable',
        'The AI service is temporarily unavailable. Please try again shortly.'
      );
    }

    // Persist assistant reply directly to Firestore so history stays consistent
    const assistantMsgRef = db.collection('messages').doc();
    const batch = db.batch();
    if (replacedMessageRef) {
      batch.delete(replacedMessageRef);
    }
    batch.set(assistantMsgRef, {
      messageId: assistantMsgRef.id,
      conversationId,
      userId: uid,
      role: 'assistant',
      message: aiResult.text,
      model: aiResult.model,
      provider: aiResult.provider,
      timestamp: FieldValue.serverTimestamp(),
    });
    batch.update(convRef, {
      updatedAt: FieldValue.serverTimestamp(),
    });
    await batch.commit();

    return {
      messageId: assistantMsgRef.id,
      reply: aiResult.text,
      model: aiResult.model,
      provider: aiResult.provider,
    };
  }
);

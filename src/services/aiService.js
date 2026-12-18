import { httpsCallable } from 'firebase/functions';
import { functions } from './firebaseFunctions';

function mapAiErrorMessage(error) {
  const code = error?.code || '';
  const serverMsg = error?.message || '';

  if (code.includes('unauthenticated')) {
    return 'Your session has expired. Please sign in again to continue.';
  }
  if (code.includes('permission-denied')) {
    return 'You do not have permission to access this conversation.';
  }
  if (code.includes('resource-exhausted')) {
    return serverMsg || 'You have reached the message rate limit. Please wait a moment and try again.';
  }
  if (code.includes('invalid-argument')) {
    return serverMsg || 'Your message could not be processed. Please check your input.';
  }
  if (code.includes('failed-precondition')) {
    return serverMsg || 'The AI service is not configured yet. Check the Firebase Functions API secret and model configuration.';
  }
  if (code.includes('deadline-exceeded')) {
    return 'The AI request timed out. Please try again; if it keeps happening, check the Firebase Functions logs.';
  }
  if (code.includes('unavailable')) {
    return serverMsg || 'The AI service is temporarily unavailable. Please try again in a few moments.';
  }

  return serverMsg || 'Something went wrong while contacting the AI assistant. Please try again.';
}

/**
 * Calls the secure Firebase Cloud Function to generate an AI response.
 * Firebase Auth ID tokens are automatically verified by Cloud Functions.
 */
export async function requestAiResponse({
  conversationId,
  prompt,
  mode = 'chat',
  replaceMessageId = null,
}) {
  if (!functions) {
    throw new Error('Firebase Functions is not initialized.');
  }

  const callable = httpsCallable(functions, 'generateChatResponse', { timeout: 65000 });

  try {
    const response = await callable({
      conversationId,
      prompt,
      mode,
      replaceMessageId,
    });
    return response.data;
  } catch (error) {
    throw new Error(mapAiErrorMessage(error));
  }
}

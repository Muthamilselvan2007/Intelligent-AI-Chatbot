# Intelligent-AI-Chatbot — Intelligent AI Assistant

A responsive AI chat application built with React, Vite, Firebase Authentication, Cloud Firestore, and Firebase Cloud Functions. User messages and assistant replies are saved to each user's Firestore history. AI provider credentials stay in Functions Secret Manager and are never sent to the browser.

## Requirements

- Node.js 20 or later
- A Firebase project with the Authentication, Cloud Firestore, and Cloud Functions services enabled
- An API key from Gemini or an OpenAI-compatible provider

## 1. Install

Run these commands from this directory:

```powershell
npm install
Set-Location functions
npm install
Set-Location ..
```

## 2. Configure Firebase

1. In the Firebase console, create a project and register a **Web app**.
2. Enable **Authentication → Sign-in method → Email/Password** and **Google**. Add your local and deployed domains to Authentication's authorized domains.
3. Create a Cloud Firestore database.
4. Copy `.env.example` to `.env` and replace each `VITE_FIREBASE_*` value with the Web app config from **Project settings → Your apps**. These values identify the Firebase project; they are not AI provider secrets.
5. Copy `.firebaserc.example` to `.firebaserc` and replace the example project ID with your Firebase project ID.
6. Copy `functions/.env.example` to `functions/.env`. Set the provider and, if desired, a model:

   ```dotenv
   AI_PROVIDER=gemini
   AI_MODEL=
   OPENAI_BASE_URL=https://api.openai.com/v1
   ```

   Use `AI_PROVIDER=openai` for an OpenAI-compatible Chat Completions endpoint. For a compatible service, set `OPENAI_BASE_URL` to its trusted API base URL and set `AI_MODEL` to a model available to your account.
7. Store the selected provider's API key as a Firebase secret. From this directory, run:

   ```powershell
   # Gemini (Google AI Studio free API tier)
   npx firebase-tools functions:secrets:set GEMINI_API_KEY

   # OpenAI-compatible provider
   npx firebase-tools functions:secrets:set AI_API_KEY
   ```

   Create a Gemini API key at Google AI Studio (`https://aistudio.google.com/apikey`) and enter it for `GEMINI_API_KEY`. Gemini limits and availability depend on Google's free-tier quota. For backward compatibility, Gemini can also use `AI_API_KEY` if `GEMINI_API_KEY` is not set.

   Do not put AI API keys in `.env`, `VITE_*` variables, source files, or client requests.

### Troubleshooting Firebase sign-in

If sign-in reports `auth/api-key-not-valid-please-pass-a-valid-api-key`, copy the Web App's `apiKey` from **Firebase Console → Project settings → Your apps** into `VITE_FIREBASE_API_KEY` in `.env`. Copy the complete Firebase config from that same Web App so the API key, project ID, and auth domain match. If the API key has API or HTTP-referrer restrictions, allow Firebase Authentication (Identity Toolkit) and your local origin (for example, `http://localhost:5173`). Restart the Vite server after editing `.env` so the new values are loaded.

## 3. Deploy rules, indexes, and backend

```powershell
npx firebase-tools deploy --only firestore:rules,firestore:indexes
npx firebase-tools deploy --only functions
```

The callable `generateChatResponse` function requires an authenticated Firebase user. It derives the user ID from the verified Firebase Auth token, checks conversation ownership, applies per-user rate limits, loads recent messages for context, and writes the assistant response using the Admin SDK. The browser cannot create assistant messages or access another user's conversations.

## 4. Run locally

For the Vite app, set your Firebase Web app values in `.env`, then run:

```powershell
npm run dev
```

To use the Firebase emulators:

1. Set `VITE_USE_EMULATORS=true` in `.env`.
2. Start the emulators in another terminal:

   ```powershell
   npx firebase-tools emulators:start
   ```

3. For local AI calls, create `functions/.secret.local` with `GEMINI_API_KEY=your_gemini_key` for Gemini, or `AI_API_KEY=your_openai_compatible_key` for OpenAI. Gemini can also use `AI_API_KEY` for backward compatibility. Keep this file private; it is ignored by Git. Set `AI_PROVIDER` in `functions/.env` as above.
4. Create an account in the local Auth emulator. The app will not allow chat access until Firebase Authentication provides a signed-in user.

## 5. Verify and host

```powershell
npm test
npm run build
npx firebase-tools deploy --only hosting
```

`npm test` runs the focused client validation tests. The Functions request-validation tests can be run with:

```powershell
Set-Location functions
npm test
```

Firebase Hosting serves the Vite production build from `dist` and rewrites app routes to `index.html`.

## Data and security

- `users/{uid}`: minimal display profile, email, and account timestamps.
- `conversations/{conversationId}`: owner, title, and timestamps.
- `messages/{messageId}`: owner, conversation, role, content, and timestamp. Clients may create user messages only; assistant replies are written by the authenticated callable's Admin SDK operation.
- `rateLimits/{uid}`: server-managed rate counters; all client access is denied.

`firestore.rules` denies access by default, scopes profile and chat access to the signed-in owner, validates client-written chat data, and prevents client-written assistant replies. Review and deploy the rules with every Firebase project. Never use permissive test-mode rules in production.

Firebase Web config is required for Authentication and Firestore but does not grant Admin access. The AI API key is configured separately as the `AI_API_KEY` Functions secret.

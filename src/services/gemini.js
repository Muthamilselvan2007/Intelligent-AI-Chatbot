import { getAI, getGenerativeModel, GoogleAIBackend } from "firebase/ai";
import { app } from "./firebase";

let chat;

function getGeminiChat() {
  if (!app) {
    throw new Error("Firebase is not configured. Add your Firebase credentials to .env.");
  }

  if (!chat) {
    const ai = getAI(app, {
      backend: new GoogleAIBackend(),
    });
    const model = getGenerativeModel(ai, {
      model: "gemini-2.5-flash",
    });
    chat = model.startChat();
  }

  return chat;
}

export async function sendMessageToGemini(message) {
  const prompt = String(message || "").trim();
  if (!prompt) {
    throw new Error("Message cannot be empty.");
  }

  const result = await getGeminiChat().sendMessage(prompt);
  const response = result.response.text().trim();
  if (!response) {
    throw new Error("Gemini returned an empty response.");
  }

  return response;
}
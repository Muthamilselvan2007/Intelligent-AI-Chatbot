import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
  app: { name: 'test-app' },
  getAI: vi.fn(),
  getGenerativeModel: vi.fn(),
  startChat: vi.fn(),
  sendMessage: vi.fn(),
}));

vi.mock('firebase/ai', () => ({
  GoogleAIBackend: class {},
  getAI: mocks.getAI,
  getGenerativeModel: mocks.getGenerativeModel,
}));

vi.mock('../firebase', () => ({ app: mocks.app }));

import { sendMessageToGemini } from '../gemini';

describe('Gemini service', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.getAI.mockReturnValue({ name: 'test-ai' });
    mocks.getGenerativeModel.mockReturnValue({ startChat: mocks.startChat });
    mocks.startChat.mockReturnValue({ sendMessage: mocks.sendMessage });
    mocks.sendMessage.mockResolvedValue({ response: { text: () => '  Hello back.  ' } });
  });

  it('rejects empty prompts without calling Gemini', async () => {
    await expect(sendMessageToGemini('  ')).rejects.toThrow('Message cannot be empty.');
    expect(mocks.sendMessage).not.toHaveBeenCalled();
  });

  it('sends a trimmed prompt and returns trimmed response text', async () => {
    await expect(sendMessageToGemini('  Hello  ')).resolves.toBe('Hello back.');

    expect(mocks.getAI).toHaveBeenCalledWith(mocks.app, {
      backend: expect.any(Object),
    });
    expect(mocks.getGenerativeModel).toHaveBeenCalledWith(
      { name: 'test-ai' },
      { model: 'gemini-2.5-flash' }
    );
    expect(mocks.sendMessage).toHaveBeenCalledWith('Hello');
  });
});

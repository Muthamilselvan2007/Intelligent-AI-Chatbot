import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import { Bot, Check, Copy, Menu, RefreshCw, Send, Sparkles, UserRound } from 'lucide-react';
import ChatSidebar from '../components/ChatSidebar';
import SettingsModal from '../components/SettingsModal';
import { useAuth } from '../context/AuthContext';
import {
  createConversation,
  deleteConversationAndMessages,
  renameConversation,
  saveUserMessage,
  subscribeToConversations,
  subscribeToMessages,
} from '../services/firestore';
import { requestAiResponse } from '../services/aiService';
import { logoutUser } from '../services/auth';
import { buildConversationTitle } from '../utils/validation';

const MessageContent = lazy(() => import('../components/MessageContent'));

const suggestions = [
  { title: 'Help me understand', prompt: 'Explain a complex idea in simple terms.' },
  { title: 'Write something', prompt: 'Help me write a thoughtful message about...' },
  { title: 'Solve a problem', prompt: 'Walk me through how to solve...' },
  { title: 'Build something', prompt: 'Help me plan and build...' },
];

function initials(name = 'You') {
  return name.trim().split(/\s+/).slice(0, 2).map((part) => part[0]).join('').toUpperCase();
}

export default function ChatPage() {
  const { user, updateName } = useAuth();
  const [conversations, setConversations] = useState([]);
  const [conversationId, setConversationId] = useState(null);
  const [messages, setMessages] = useState([]);
  const [composer, setComposer] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [copiedId, setCopiedId] = useState(null);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const [notice, setNotice] = useState('');
  const messageEndRef = useRef(null);
  const textareaRef = useRef(null);
  const activeConversation = conversations.find((item) => item.id === conversationId);

  useEffect(() => subscribeToConversations(
    user.uid,
    setConversations,
    (subscriptionError) => setNotice(`Couldn't load conversation history: ${subscriptionError.message}`)
  ), [user.uid]);

  useEffect(() => {
    setMessages([]);
    if (!conversationId) return undefined;
    return subscribeToMessages(
      user.uid,
      conversationId,
      setMessages,
      (subscriptionError) => setNotice(`Couldn't load this conversation: ${subscriptionError.message}`)
    );
  }, [user.uid, conversationId]);

  useEffect(() => {
    messageEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [messages, busy]);

  async function startNewChat() {
    setConversationId(null);
    setMessages([]);
    setComposer('');
    setError('');
    setMobileSidebarOpen(false);
    textareaRef.current?.focus();
  }

  async function selectConversation(id) {
    setConversationId(id);
    setError('');
    setNotice('');
  }

  async function sendMessage(text = composer, retryMessage = null) {
    const prompt = text.trim();
    if (!prompt || busy) return;
    setError('');
    setNotice('');
    setBusy(true);
    setComposer('');
    try {
      let activeId = conversationId;
      if (!activeId) {
        activeId = await createConversation(user.uid, buildConversationTitle(prompt));
        setConversationId(activeId);
      } else if (activeConversation?.title === 'New Chat' && !retryMessage) {
        await renameConversation(activeId, buildConversationTitle(prompt));
      }

      if (!retryMessage) {
        await saveUserMessage(user.uid, activeId, prompt);
      }
      await requestAiResponse({
        conversationId: activeId,
        prompt,
        mode: retryMessage ? 'regenerate' : 'chat',
        replaceMessageId: retryMessage?.id || null,
      });
    } catch (requestError) {
      setError(requestError.message || 'The assistant could not respond. Please try again.');
    } finally {
      setBusy(false);
      textareaRef.current?.focus();
    }
  }

  async function regenerate(messageIndex) {
    const previousMessage = messages[messageIndex];
    const lastUserMessage = [...messages.slice(0, messageIndex)].reverse().find((message) => message.role === 'user');
    if (!lastUserMessage) return;
    await sendMessage(lastUserMessage.message, { id: previousMessage.id });
  }

  async function copyAnswer(message) {
    try {
      await navigator.clipboard.writeText(message.message);
      setCopiedId(message.id);
      window.setTimeout(() => setCopiedId(null), 1800);
    } catch {
      setNotice('Clipboard access is unavailable in this browser.');
    }
  }

  async function handleDelete(id) {
    if (!window.confirm('Delete this conversation and all of its messages? This cannot be undone.')) return;
    try {
      await deleteConversationAndMessages(user.uid, id);
      if (id === conversationId) {
        setConversationId(null);
        setMessages([]);
      }
    } catch (deleteError) {
      setNotice(`Couldn't delete this conversation: ${deleteError.message}`);
    }
  }

  async function handleRename(id, title) {
    try {
      await renameConversation(id, title);
    } catch (renameError) {
      setNotice(`Couldn't rename this conversation: ${renameError.message}`);
    }
  }

  async function handleSignOut() {
    try {
      await logoutUser();
    } catch (signOutError) {
      setNotice(`Couldn't sign out: ${signOutError.message}`);
    }
  }

  function handleKeyDown(event) {
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault();
      sendMessage();
    }
  }

  return (
    <main className="chat-app">
      <ChatSidebar
        conversations={conversations}
        currentId={conversationId}
        user={user}
        onNewChat={startNewChat}
        onSelect={selectConversation}
        onRename={handleRename}
        onDelete={handleDelete}
        onSettings={() => setSettingsOpen(true)}
        onSignOut={handleSignOut}
        mobileOpen={mobileSidebarOpen}
        onClose={() => setMobileSidebarOpen(false)}
      />
      <section className="chat-main">
        <header className="chat-topbar">
          <button className="icon-button mobile-menu-button" onClick={() => setMobileSidebarOpen(true)} aria-label="Open navigation"><Menu size={20} /></button>
          <div className="topbar-title"><span className="topbar-kicker">YOUR SPACE</span><strong>{activeConversation?.title || 'New conversation'}</strong></div>
          <div className="topbar-status"><span className="status-dot" /> Ready to explore</div>
        </header>

        <div className={`chat-scroll-area ${messages.length === 0 ? 'chat-empty-scroll' : ''}`}>
          {messages.length === 0 && !busy ? (
            <div className="welcome-panel">
              <div className="welcome-icon"><Bot size={27} /></div>
              <span className="welcome-kicker"><Sparkles size={14} /> A FRESH PERSPECTIVE</span>
              <h1>What’s on your mind{user.displayName ? `, ${user.displayName.split(' ')[0]}` : ''}?</h1>
              <p>Ask a question, explore an idea, or start working through something. We’ll figure it out together.</p>
              <div className="suggestion-grid">
                {suggestions.map((suggestion, index) => (
                  <button className="suggestion-card" key={suggestion.title} onClick={() => { setComposer(suggestion.prompt); textareaRef.current?.focus(); }}>
                    <span className={`suggestion-number suggestion-${index + 1}`}>0{index + 1}</span>
                    <strong>{suggestion.title}</strong>
                    <span>{suggestion.prompt}</span>
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <div className="message-thread">
              {messages.map((message, index) => {
                const isAssistant = message.role === 'assistant';
                const isLastAssistant = isAssistant && !messages.slice(index + 1).some((item) => item.role === 'assistant');
                return (
                  <article className={`message-row ${isAssistant ? 'assistant-row' : 'user-row'}`} key={message.id}>
                    <div className={`message-avatar ${isAssistant ? 'assistant-avatar' : 'user-avatar'}`}>{isAssistant ? <Bot size={18} /> : initials(user.displayName || 'You')}</div>
                    <div className="message-body">
                      <div className="message-byline">{isAssistant ? 'Intelligent AI' : 'You'}{isAssistant && <span className="ai-badge"><Sparkles size={11} /> Assistant</span>}</div>
                      {isAssistant ? (
                        <Suspense fallback={<div className="markdown-content">Loading response…</div>}>
                          <MessageContent content={message.message} />
                        </Suspense>
                      ) : <p className="user-message-text">{message.message}</p>}
                      {isAssistant && (
                        <div className="message-actions">
                          <button onClick={() => copyAnswer(message)} aria-label="Copy response">{copiedId === message.id ? <Check size={14} /> : <Copy size={14} />}{copiedId === message.id ? 'Copied' : 'Copy'}</button>
                          {isLastAssistant && <button onClick={() => regenerate(index)} disabled={busy}><RefreshCw size={14} /> Regenerate</button>}
                        </div>
                      )}
                    </div>
                  </article>
                );
              })}
              {busy && (
                <div className="message-row assistant-row typing-row">
                  <div className="message-avatar assistant-avatar"><Bot size={18} /></div>
                  <div className="message-body"><div className="message-byline">Intelligent AI <span className="ai-badge"><Sparkles size={11} /> Thinking</span></div><div className="typing-indicator" aria-label="Assistant is responding"><i /><i /><i /></div></div>
                </div>
              )}
              <div ref={messageEndRef} />
            </div>
          )}
        </div>

        <div className="composer-wrap">
          {error && (
            <div className="chat-error" role="alert">
              <span>{error}</span><button onClick={() => { const lastUser = [...messages].reverse().find((message) => message.role === 'user'); if (lastUser) sendMessage(lastUser.message, { id: '' }); }}>Try again</button>
            </div>
          )}
          {notice && <div className="chat-notice" role="status">{notice}<button className="icon-button" onClick={() => setNotice('')} aria-label="Dismiss notice">×</button></div>}
          <form className="composer" onSubmit={(event) => { event.preventDefault(); sendMessage(); }}>
            <textarea
              ref={textareaRef}
              rows={1}
              maxLength={16000}
              value={composer}
              onChange={(event) => setComposer(event.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="Ask anything, or describe what you’re working on..."
              aria-label="Message the AI assistant"
            />
            <div className="composer-bottom"><span>Shift + Enter for a new line</span><span className="composer-controls"><small>{composer.length > 14000 ? `${composer.length}/16000` : ''}</small><button className="send-button" type="submit" disabled={!composer.trim() || busy} aria-label="Send message"><Send size={17} /></button></span></div>
          </form>
          <p className="disclaimer">AI can make mistakes. Consider checking important information.</p>
        </div>
      </section>
      {settingsOpen && <SettingsModal user={user} onClose={() => setSettingsOpen(false)} onUpdateName={updateName} />}
    </main>
  );
}

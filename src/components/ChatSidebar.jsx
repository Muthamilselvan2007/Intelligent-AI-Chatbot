import { useMemo, useState } from 'react';
import { Bot, Check, ChevronDown, ChevronRight, LogOut, MessageSquare, Moon, MoreHorizontal, Pencil, Plus, Search, Settings2, Sun, Trash2, X } from 'lucide-react';
import { useTheme } from '../context/ThemeContext';

function initials(name = 'User') {
  return name.trim().split(/\s+/).slice(0, 2).map((part) => part[0]).join('').toUpperCase();
}

function labelForDate(value) {
  const date = value?.toDate ? value.toDate() : value ? new Date(value) : null;
  if (!date || Number.isNaN(date.getTime())) return 'Recent';
  const today = new Date();
  const yesterday = new Date(today);
  yesterday.setDate(today.getDate() - 1);
  if (date.toDateString() === today.toDateString()) return 'Today';
  if (date.toDateString() === yesterday.toDateString()) return 'Yesterday';
  return 'Previous 7 days';
}

export default function ChatSidebar({
  conversations,
  currentId,
  user,
  onNewChat,
  onSelect,
  onRename,
  onDelete,
  onSettings,
  onSignOut,
  mobileOpen,
  onClose,
}) {
  const { theme, toggleTheme } = useTheme();
  const [search, setSearch] = useState('');
  const [editingId, setEditingId] = useState(null);
  const [draftTitle, setDraftTitle] = useState('');
  const [menuId, setMenuId] = useState(null);

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase();
    return conversations.filter((conversation) => !term || conversation.title?.toLowerCase().includes(term));
  }, [conversations, search]);

  const grouped = useMemo(() => filtered.reduce((groups, conversation) => {
    const group = labelForDate(conversation.updatedAt || conversation.createdAt);
    (groups[group] ||= []).push(conversation);
    return groups;
  }, {}), [filtered]);

  function startRename(conversation) {
    setEditingId(conversation.id);
    setDraftTitle(conversation.title || '');
    setMenuId(null);
  }

  async function saveRename(event, conversationId) {
    event.preventDefault();
    if (!draftTitle.trim()) return;
    await onRename(conversationId, draftTitle.trim());
    setEditingId(null);
  }

  return (
    <>
      {mobileOpen && <button className="sidebar-backdrop" aria-label="Close navigation" onClick={onClose} />}
      <aside className={`chat-sidebar ${mobileOpen ? 'sidebar-open' : ''}`}>
        <div className="sidebar-brand">
          <span className="brand-mark"><Bot size={20} strokeWidth={2.2} /></span>
          <span>Intelligent AI</span>
          <button className="icon-button sidebar-close" aria-label="Close navigation" onClick={onClose}><X size={18} /></button>
        </div>
        <button className="new-chat-button" onClick={onNewChat}><Plus size={18} /> New conversation</button>
        <label className="conversation-search">
          <Search size={16} />
          <input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search conversations" aria-label="Search conversations" />
          {search && <button className="icon-button" aria-label="Clear search" onClick={() => setSearch('')}><X size={14} /></button>}
        </label>

        <div className="history-heading"><span>YOUR CHATS</span><ChevronDown size={14} /></div>
        <nav className="conversation-list" aria-label="Conversation history">
          {Object.keys(grouped).length === 0 ? (
            <p className="history-empty">{search ? 'No matching conversations.' : 'Your conversations will appear here.'}</p>
          ) : Object.entries(grouped).map(([group, items]) => (
            <section className="history-group" key={group}>
              <h2>{group}</h2>
              {items.map((conversation) => (
                <div className={`conversation-row ${currentId === conversation.id ? 'conversation-active' : ''}`} key={conversation.id}>
                  {editingId === conversation.id ? (
                    <form className="rename-form" onSubmit={(event) => saveRename(event, conversation.id)}>
                      <input autoFocus value={draftTitle} onChange={(event) => setDraftTitle(event.target.value)} maxLength={120} aria-label="Conversation title" onKeyDown={(event) => event.key === 'Escape' && setEditingId(null)} />
                      <button className="icon-button" aria-label="Save title" type="submit"><Check size={15} /></button>
                    </form>
                  ) : (
                    <>
                      <button className="conversation-select" onClick={() => { onSelect(conversation.id); onClose(); }}>
                        <MessageSquare size={15} />
                        <span>{conversation.title || 'New Chat'}</span>
                      </button>
                      <button className="icon-button conversation-more" aria-label={`Options for ${conversation.title || 'conversation'}`} onClick={() => setMenuId(menuId === conversation.id ? null : conversation.id)}>
                        <MoreHorizontal size={17} />
                      </button>
                      {menuId === conversation.id && (
                        <div className="conversation-menu">
                          <button onClick={() => startRename(conversation)}><Pencil size={14} /> Rename</button>
                          <button className="danger-action" onClick={() => { setMenuId(null); onDelete(conversation.id); }}><Trash2 size={14} /> Delete</button>
                        </div>
                      )}
                    </>
                  )}
                </div>
              ))}
            </section>
          ))}
        </nav>

        <div className="sidebar-footer">
          <button className="sidebar-action" onClick={toggleTheme}>{theme === 'dark' ? <Sun size={17} /> : <Moon size={17} />}<span>{theme === 'dark' ? 'Light appearance' : 'Dark appearance'}</span><ChevronRight size={15} /></button>
          <button className="sidebar-action" onClick={onSettings}><Settings2 size={17} /><span>Profile & settings</span><ChevronRight size={15} /></button>
          <div className="sidebar-user">
            <span className="avatar">{initials(user?.displayName || user?.email || 'User')}</span>
            <span className="user-summary"><strong>{user?.displayName || 'Your account'}</strong><small>{user?.email}</small></span>
            <button className="icon-button signout-button" onClick={onSignOut} aria-label="Sign out"><LogOut size={17} /></button>
          </div>
        </div>
      </aside>
    </>
  );
}

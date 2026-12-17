import { useState } from 'react';
import { Check, KeyRound, Moon, Sun, UserRound, X } from 'lucide-react';
import { useTheme } from '../context/ThemeContext';

export default function SettingsModal({ user, onClose, onUpdateName }) {
  const { theme, toggleTheme } = useTheme();
  const [fullName, setFullName] = useState(user?.displayName || '');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [saved, setSaved] = useState(false);

  async function save(event) {
    event.preventDefault();
    if (fullName.trim().length < 2) {
      setError('Name must be at least 2 characters.');
      return;
    }
    setBusy(true);
    setError('');
    setSaved(false);
    try {
      await onUpdateName(fullName.trim());
      setSaved(true);
    } catch (updateError) {
      setError(updateError.message || 'Could not update your profile.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="modal-backdrop" role="presentation" onMouseDown={(event) => event.target === event.currentTarget && onClose()}>
      <section className="settings-modal" role="dialog" aria-modal="true" aria-labelledby="settings-title">
        <header className="modal-header"><div><span className="auth-kicker">YOUR ACCOUNT</span><h2 id="settings-title">Profile & settings</h2></div><button className="icon-button" onClick={onClose} aria-label="Close settings"><X size={19} /></button></header>
        <form className="settings-form" onSubmit={save}>
          <label className="field-label">Full name<span className="input-wrap"><UserRound size={17} /><input value={fullName} maxLength={80} onChange={(event) => setFullName(event.target.value)} required /></span></label>
          <label className="field-label">Email address<span className="input-wrap"><KeyRound size={17} /><input value={user?.email || ''} readOnly /></span><small className="field-hint">Email is managed by your sign-in provider.</small></label>
          {error && <div className="alert alert-error" role="alert">{error}</div>}
          {saved && <div className="alert alert-success" role="status">Your profile was updated.</div>}
          <button className="primary-button modal-save" type="submit" disabled={busy}>{busy ? <span className="button-spinner" /> : <><Check size={16} /> Save changes</>}</button>
        </form>
        <div className="settings-divider" />
        <div className="appearance-setting"><span><strong>Appearance</strong><small>Choose the look that feels right.</small></span><button className="appearance-toggle" onClick={toggleTheme}>{theme === 'dark' ? <Sun size={16} /> : <Moon size={16} />}{theme === 'dark' ? 'Light' : 'Dark'}</button></div>
      </section>
    </div>
  );
}

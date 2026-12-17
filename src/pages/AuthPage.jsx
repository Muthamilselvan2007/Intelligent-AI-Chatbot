import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { ArrowRight, Bot, Eye, EyeOff, KeyRound, Mail, Sparkles, UserRound } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import {
  loginWithEmail,
  loginWithGoogle,
  registerWithEmail,
  requestPasswordReset,
} from '../services/auth';
import { isFirebaseConfigured } from '../services/firebase';
import {
  mapAuthErrorMessage,
  validateEmail,
  validateFullName,
  validatePassword,
} from '../utils/validation';

export default function AuthPage() {
  const location = useLocation();
  const navigate = useNavigate();
  const { authError, clearAuthError } = useAuth();
  const isRegister = location.pathname === '/register';
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [resetMode, setResetMode] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  async function submit(event) {
    event.preventDefault();
    setError('');
    setNotice('');
    clearAuthError();

    const emailError = validateEmail(email);
    if (emailError) return setError(emailError);
    if (resetMode) {
      setBusy(true);
      try {
        await requestPasswordReset(email);
        setNotice('If an account exists for that email, a password reset link is on its way.');
      } catch (requestError) {
        setError(mapAuthErrorMessage(requestError));
      } finally {
        setBusy(false);
      }
      return;
    }

    if (isRegister) {
      const nameError = validateFullName(fullName);
      if (nameError) return setError(nameError);
      const passwordError = validatePassword(password, { isRegistration: true });
      if (passwordError) return setError(passwordError);
      if (password !== confirmPassword) return setError('Your passwords do not match.');
    } else {
      const passwordError = validatePassword(password);
      if (passwordError) return setError(passwordError);
    }

    setBusy(true);
    try {
      if (isRegister) {
        await registerWithEmail({ fullName, email, password });
      } else {
        await loginWithEmail({ email, password });
      }
      navigate('/', { replace: true });
    } catch (authError) {
      setError(mapAuthErrorMessage(authError));
    } finally {
      setBusy(false);
    }
  }

  async function googleLogin() {
    setBusy(true);
    setError('');
    setNotice('');
    clearAuthError();
    try {
      const signedInUser = await loginWithGoogle();
      if (signedInUser) {
        navigate('/', { replace: true });
      }
    } catch (authError) {
      setError(mapAuthErrorMessage(authError));
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="auth-page">
      <section className="auth-showcase">
        <div className="showcase-topline">
          <span className="brand-mark"><Bot size={21} strokeWidth={2.2} /></span>
          <span>Intelligent AI</span>
        </div>
        <div className="showcase-copy">
          <div className="eyebrow"><Sparkles size={14} /> YOUR THOUGHT PARTNER</div>
          <h1>A little more clarity, for whatever’s on your mind.</h1>
          <p>Explore ideas, solve problems, and turn your next question into a new possibility.</p>
        </div>
        <div className="showcase-note">
          <span className="note-icon"><Sparkles size={17} /></span>
          <div><strong>A smarter way to think</strong><span>Thoughtful answers, one conversation at a time.</span></div>
        </div>
        <div className="showcase-decoration decoration-one" />
        <div className="showcase-decoration decoration-two" />
      </section>

      <section className="auth-panel">
        <div className="mobile-brand"><span className="brand-mark"><Bot size={20} /></span> Intelligent AI</div>
        <div className="auth-card">
          <div className="auth-heading">
            <span className="auth-kicker">{resetMode ? 'ACCOUNT RECOVERY' : isRegister ? 'GET STARTED' : 'WELCOME BACK'}</span>
            <h2>{resetMode ? 'Reset your password' : isRegister ? 'Create your account' : 'Good to see you'}</h2>
            <p>
              {resetMode
                ? 'We’ll email you a secure link to choose a new password.'
                : isRegister
                  ? 'Create an account to start your first conversation.'
                  : 'Sign in to pick up where your ideas left off.'}
            </p>
          </div>

          {!isFirebaseConfigured && (
            <div className="alert alert-warning" role="status">
              <KeyRound size={17} />
              <span>Firebase is not configured. Add your web app values to <code>.env</code> to enable account access.</span>
            </div>
          )}
          {(error || authError) && <div className="alert alert-error" role="alert">{error || authError}</div>}
          {notice && <div className="alert alert-success" role="status">{notice}</div>}

          <form onSubmit={submit} className="auth-form">
            {isRegister && !resetMode && (
              <label className="field-label">
                Full name
                <span className="input-wrap"><UserRound size={17} /><input autoComplete="name" value={fullName} onChange={(event) => setFullName(event.target.value)} placeholder="Your name" maxLength={80} required /></span>
              </label>
            )}
            <label className="field-label">
              Email address
              <span className="input-wrap"><Mail size={17} /><input type="email" autoComplete="email" value={email} onChange={(event) => setEmail(event.target.value)} placeholder="you@example.com" required /></span>
            </label>
            {!resetMode && (
              <label className="field-label">
                Password
                <span className="input-wrap"><KeyRound size={17} /><input type={showPassword ? 'text' : 'password'} autoComplete={isRegister ? 'new-password' : 'current-password'} value={password} onChange={(event) => setPassword(event.target.value)} placeholder={isRegister ? 'At least 8 characters' : 'Your password'} minLength={isRegister ? 8 : 6} required /><button className="icon-button input-action" type="button" onClick={() => setShowPassword((value) => !value)} aria-label={showPassword ? 'Hide password' : 'Show password'}>{showPassword ? <EyeOff size={17} /> : <Eye size={17} />}</button></span>
              </label>
            )}
            {isRegister && !resetMode && (
              <label className="field-label">
                Confirm password
                <span className="input-wrap"><KeyRound size={17} /><input type={showPassword ? 'text' : 'password'} autoComplete="new-password" value={confirmPassword} onChange={(event) => setConfirmPassword(event.target.value)} placeholder="Enter your password again" required /></span>
              </label>
            )}
            {!isRegister && !resetMode && (
              <div className="form-trailing"><button type="button" className="text-button" onClick={() => { setResetMode(true); setError(''); setNotice(''); }}>Forgot password?</button></div>
            )}
            {resetMode && (
              <div className="form-trailing"><button type="button" className="text-button" onClick={() => { setResetMode(false); setError(''); setNotice(''); }}>Back to sign in</button></div>
            )}
            <button className="primary-button auth-submit" type="submit" disabled={busy || !isFirebaseConfigured}>
              {busy ? <span className="button-spinner" /> : <>{resetMode ? 'Send reset link' : isRegister ? 'Create account' : 'Sign in'} <ArrowRight size={17} /></>}
            </button>
          </form>

          {!resetMode && (
            <>
              <div className="auth-divider"><span />or<span /></div>
              <button className="google-button" type="button" onClick={googleLogin} disabled={busy || !isFirebaseConfigured}>
                <svg aria-hidden="true" viewBox="0 0 24 24" width="18" height="18"><path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.77h3.57c2.08-1.92 3.27-4.75 3.27-8.1Z" /><path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.65l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.15v2.84A11 11 0 0 0 12 23Z" /><path fill="#FBBC05" d="M5.84 14.11a6.6 6.6 0 0 1 0-4.22V7.05H2.15a11 11 0 0 0 0 9.9l3.69-2.84Z" /><path fill="#EA4335" d="M12 4.36c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 1.09 14.97 0 12 0 7.7 0 3.99 2.46 2.15 7.05l3.69 2.84c.87-2.6 3.3-4.53 6.16-4.53Z" /></svg>
                Continue with Google
              </button>
            </>
          )}

          <p className="auth-switch">
            {resetMode ? 'Remember your password?' : isRegister ? 'Already have an account?' : 'New to Intelligent AI?'}{' '}
            <Link to={resetMode ? '/login' : isRegister ? '/login' : '/register'}>{resetMode ? 'Sign in' : isRegister ? 'Sign in' : 'Create an account'}</Link>
          </p>
          <p className="auth-privacy">By continuing, you agree to use this assistant responsibly.</p>
        </div>
      </section>
    </main>
  );
}

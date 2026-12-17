const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function validateEmail(email) {
  const trimmed = String(email || '').trim();
  if (!trimmed) return 'Email address is required.';
  if (!EMAIL_REGEX.test(trimmed)) return 'Enter an email address in the format you@example.com.';
  return '';
}

export function validatePassword(password, { isRegistration = false } = {}) {
  const value = String(password || '');
  if (!value) return 'Password is required.';
  if (isRegistration && value.length < 8) {
    return 'Password must be at least 8 characters long.';
  }
  if (!isRegistration && value.length < 6) {
    return 'Password must be at least 6 characters long.';
  }
  return '';
}

export function validateFullName(fullName) {
  const trimmed = String(fullName || '').trim();
  if (!trimmed) return 'Full name is required.';
  if (trimmed.length < 2) return 'Full name must be at least 2 characters.';
  if (trimmed.length > 80) return 'Full name must be 80 characters or fewer.';
  return '';
}

export function buildConversationTitle(prompt) {
  const cleaned = String(prompt || '')
    .replace(/\s+/g, ' ')
    .trim();
  if (!cleaned) return 'New Chat';
  if (cleaned.length <= 48) return cleaned;
  return `${cleaned.slice(0, 45).trimEnd()}...`;
}

export function mapAuthErrorMessage(error) {
  const code = error?.code || '';
  switch (code) {
    case 'auth/api-key-not-valid-please-pass-a-valid-api-key':
      return 'Firebase rejected the Web App API key. Copy the apiKey from Firebase Console → Project settings → Your apps into VITE_FIREBASE_API_KEY in .env. Make sure every VITE_FIREBASE_* value belongs to the same Firebase project, then restart Vite. If the API key is restricted, allow localhost:5173 and the Firebase Authentication (Identity Toolkit) API.';
    case 'auth/invalid-email':
      return 'Please enter a valid email address.';
    case 'auth/user-disabled':
      return 'This account has been disabled. Please contact support.';
    case 'auth/user-not-found':
    case 'auth/wrong-password':
    case 'auth/invalid-credential':
      return 'Incorrect email or password. Please check your credentials and try again.';
    case 'auth/email-already-in-use':
      return 'An account with this email already exists. Try signing in instead.';
    case 'auth/weak-password':
      return 'Password is too weak. Use at least 8 characters with letters and numbers.';
    case 'auth/too-many-requests':
      return 'Too many attempts. Please wait a few minutes and try again.';
    case 'auth/popup-closed-by-user':
      return 'Google sign-in was cancelled before completion.';
    case 'auth/popup-blocked':
      return 'Your browser blocked the Google sign-in popup and redirect fallback. Allow sign-in popups and redirects for this site, then try again.';
    case 'auth/operation-not-allowed':
      return 'This sign-in method is disabled. Enable Email/Password or Google in Firebase Console → Authentication → Sign-in method.';
    case 'auth/operation-not-supported-in-this-environment':
      return 'Google sign-in is unavailable in this browser context. Open the app on localhost or its authorized HTTPS domain.';
    case 'auth/unauthorized-domain':
      return 'This domain is not authorized for Google Sign-In in Firebase Console.';
    case 'auth/network-request-failed':
      return 'Network error. Please check your internet connection and try again.';
    default:
      return error?.message || 'Authentication failed. Please try again.';
  }
}

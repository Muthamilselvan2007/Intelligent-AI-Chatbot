import {
  createUserWithEmailAndPassword,
  GoogleAuthProvider,
  getRedirectResult,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signInWithRedirect,
  signOut,
  updateProfile,
} from 'firebase/auth';
import { auth } from './firebase';

async function upsertUserProfile(...args) {
  const firestore = await import('./firestore');
  return firestore.upsertUserProfile(...args);
}

let authRequestInFlight = false;
let redirectResultPromise;

function ensureAuth() {
  if (!auth) {
    throw new Error('Firebase is not configured. Add your Firebase credentials to .env.');
  }
  return auth;
}

async function runAuthRequest(operation) {
  if (authRequestInFlight) {
    throw new Error('An authentication request is already in progress. Please wait and try again.');
  }

  authRequestInFlight = true;
  try {
    return await operation();
  } finally {
    authRequestInFlight = false;
  }
}

export function registerWithEmail({ fullName, email, password }) {
  return runAuthRequest(async () => {
    const firebaseAuth = ensureAuth();
    const trimmedName = fullName.trim();
    const trimmedEmail = email.trim();

    const credential = await createUserWithEmailAndPassword(firebaseAuth, trimmedEmail, password);
    await updateProfile(credential.user, { displayName: trimmedName });
    await upsertUserProfile(credential.user, { fullName: trimmedName, isNewUser: true });

    return credential.user;
  });
}

export function loginWithEmail({ email, password }) {
  return runAuthRequest(async () => {
    const firebaseAuth = ensureAuth();
    const credential = await signInWithEmailAndPassword(firebaseAuth, email.trim(), password);
    await upsertUserProfile(credential.user, { isNewUser: false });
    return credential.user;
  });
}

export function loginWithGoogle() {
  return runAuthRequest(async () => {
    const firebaseAuth = ensureAuth();
    const provider = new GoogleAuthProvider();
    provider.setCustomParameters({ prompt: 'select_account' });

    try {
      const result = await signInWithPopup(firebaseAuth, provider);
      await upsertUserProfile(result.user, { isNewUser: false });
      return result.user;
    } catch (error) {
      if (error?.code !== 'auth/popup-blocked') {
        throw error;
      }

      await signInWithRedirect(firebaseAuth, provider);
      return null;
    }
  });
}

export function completeGoogleRedirect() {
  if (!redirectResultPromise) {
    const firebaseAuth = ensureAuth();
    redirectResultPromise = getRedirectResult(firebaseAuth).then(async (result) => {
      if (!result) return null;
      await upsertUserProfile(result.user, { isNewUser: false });
      return result.user;
    });
  }
  return redirectResultPromise;
}

export function requestPasswordReset(email) {
  return runAuthRequest(async () => {
    const firebaseAuth = ensureAuth();
    await sendPasswordResetEmail(firebaseAuth, email.trim());
  });
}

export function logoutUser() {
  return runAuthRequest(async () => {
    const firebaseAuth = ensureAuth();
    await signOut(firebaseAuth);
  });
}

export async function updateProfileName(user, fullName) {
  const cleanName = String(fullName || '').trim();
  if (!user || cleanName.length < 2 || cleanName.length > 80) {
    throw new Error('Enter a name between 2 and 80 characters.');
  }
  await updateProfile(user, { displayName: cleanName });
  await upsertUserProfile(user, { fullName: cleanName });
}

import {
  createUserWithEmailAndPassword,
  GoogleAuthProvider,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile,
} from 'firebase/auth';
import { auth } from './firebase';
import { upsertUserProfile } from './firestore';

function ensureAuth() {
  if (!auth) {
    throw new Error('Firebase is not configured. Add your Firebase credentials to .env.');
  }
  return auth;
}

export async function registerWithEmail({ fullName, email, password }) {
  const firebaseAuth = ensureAuth();
  const trimmedName = fullName.trim();
  const trimmedEmail = email.trim();

  const credential = await createUserWithEmailAndPassword(firebaseAuth, trimmedEmail, password);
  await updateProfile(credential.user, { displayName: trimmedName });
  await upsertUserProfile(credential.user, { fullName: trimmedName, isNewUser: true });

  return credential.user;
}

export async function loginWithEmail({ email, password }) {
  const firebaseAuth = ensureAuth();
  const credential = await signInWithEmailAndPassword(firebaseAuth, email.trim(), password);
  await upsertUserProfile(credential.user, { isNewUser: false });
  return credential.user;
}

export async function loginWithGoogle() {
  const firebaseAuth = ensureAuth();
  const provider = new GoogleAuthProvider();
  provider.setCustomParameters({ prompt: 'select_account' });

  const result = await signInWithPopup(firebaseAuth, provider);
  await upsertUserProfile(result.user, { isNewUser: false });
  return result.user;
}

export async function requestPasswordReset(email) {
  const firebaseAuth = ensureAuth();
  await sendPasswordResetEmail(firebaseAuth, email.trim());
}

export async function logoutUser() {
  const firebaseAuth = ensureAuth();
  await signOut(firebaseAuth);
}

export async function updateProfileName(user, fullName) {
  const cleanName = String(fullName || '').trim();
  if (!user || cleanName.length < 2 || cleanName.length > 80) {
    throw new Error('Enter a name between 2 and 80 characters.');
  }
  await updateProfile(user, { displayName: cleanName });
  await upsertUserProfile(user, { fullName: cleanName });
}

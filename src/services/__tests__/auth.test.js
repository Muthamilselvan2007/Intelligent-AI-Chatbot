import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
  auth: { name: 'test-auth' },
  createUserWithEmailAndPassword: vi.fn(),
  getRedirectResult: vi.fn(),
  sendPasswordResetEmail: vi.fn(),
  signInWithEmailAndPassword: vi.fn(),
  signInWithPopup: vi.fn(),
  signInWithRedirect: vi.fn(),
  signOut: vi.fn(),
  updateProfile: vi.fn(),
  setCustomParameters: vi.fn(),
  upsertUserProfile: vi.fn(),
}));

vi.mock('firebase/auth', () => ({
  GoogleAuthProvider: class {
    setCustomParameters(...args) {
      mocks.setCustomParameters(...args);
    }
  },
  createUserWithEmailAndPassword: mocks.createUserWithEmailAndPassword,
  getRedirectResult: mocks.getRedirectResult,
  sendPasswordResetEmail: mocks.sendPasswordResetEmail,
  signInWithEmailAndPassword: mocks.signInWithEmailAndPassword,
  signInWithPopup: mocks.signInWithPopup,
  signInWithRedirect: mocks.signInWithRedirect,
  signOut: mocks.signOut,
  updateProfile: mocks.updateProfile,
}));

vi.mock('../firebase', () => ({ auth: mocks.auth }));
vi.mock('../firestore', () => ({ upsertUserProfile: mocks.upsertUserProfile }));

import {
  completeGoogleRedirect,
  loginWithEmail,
  loginWithGoogle,
  logoutUser,
  registerWithEmail,
  requestPasswordReset,
} from '../auth';

describe('Firebase Google authentication', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.signInWithPopup.mockResolvedValue({ user: { uid: 'user-1' } });
    mocks.signInWithRedirect.mockResolvedValue(undefined);
    mocks.getRedirectResult.mockResolvedValue(null);
    mocks.upsertUserProfile.mockResolvedValue(undefined);
  });

  it('falls back to redirect when the browser blocks the popup', async () => {
    mocks.signInWithPopup.mockRejectedValueOnce(
      Object.assign(new Error('Popup blocked'), { code: 'auth/popup-blocked' })
    );

    await expect(loginWithGoogle()).resolves.toBeNull();

    expect(mocks.signInWithRedirect).toHaveBeenCalledWith(
      mocks.auth,
      expect.any(Object)
    );
    expect(mocks.upsertUserProfile).not.toHaveBeenCalled();
  });

  it('saves the profile after a successful popup sign-in', async () => {
    const user = { uid: 'user-1' };
    mocks.signInWithPopup.mockResolvedValueOnce({ user });

    await expect(loginWithGoogle()).resolves.toBe(user);

    expect(mocks.setCustomParameters).toHaveBeenCalledWith({ prompt: 'select_account' });
    expect(mocks.upsertUserProfile).toHaveBeenCalledWith(user, { isNewUser: false });
  });

  it('registers and logs in with a trimmed email and updates the user profile', async () => {
    const user = { uid: 'email-user' };
    mocks.createUserWithEmailAndPassword.mockResolvedValueOnce({ user });
    mocks.signInWithEmailAndPassword.mockResolvedValueOnce({ user });

    await expect(
      registerWithEmail({ fullName: '  Alex Doe  ', email: ' alex@example.com ', password: 'pass12345' })
    ).resolves.toBe(user);
    expect(mocks.createUserWithEmailAndPassword).toHaveBeenCalledWith(
      mocks.auth,
      'alex@example.com',
      'pass12345'
    );
    expect(mocks.updateProfile).toHaveBeenCalledWith(user, { displayName: 'Alex Doe' });

    await expect(loginWithEmail({ email: ' alex@example.com ', password: 'pass12345' })).resolves.toBe(user);
    expect(mocks.signInWithEmailAndPassword).toHaveBeenCalledWith(
      mocks.auth,
      'alex@example.com',
      'pass12345'
    );
  });

  it('sends password resets and signs out through Firebase Auth', async () => {
    await requestPasswordReset(' alex@example.com ');
    await logoutUser();

    expect(mocks.sendPasswordResetEmail).toHaveBeenCalledWith(mocks.auth, 'alex@example.com');
    expect(mocks.signOut).toHaveBeenCalledWith(mocks.auth);
  });

  it('completes a redirect result and saves the signed-in profile', async () => {
    const user = { uid: 'redirect-user' };
    mocks.getRedirectResult.mockResolvedValueOnce({ user });

    await expect(completeGoogleRedirect()).resolves.toBe(user);

    expect(mocks.getRedirectResult).toHaveBeenCalledWith(mocks.auth);
    expect(mocks.upsertUserProfile).toHaveBeenCalledWith(user, { isNewUser: false });
  });

  it('rejects duplicate concurrent sign-in requests', async () => {
    let finishPopup;
    mocks.signInWithPopup.mockReturnValueOnce(
      new Promise((resolve) => {
        finishPopup = resolve;
      })
    );

    const firstRequest = loginWithGoogle();
    await expect(loginWithGoogle()).rejects.toThrow('already in progress');

    finishPopup({ user: { uid: 'user-1' } });
    await expect(firstRequest).resolves.toEqual({ uid: 'user-1' });
  });
});

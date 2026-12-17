import { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { onAuthStateChanged } from 'firebase/auth';
import { auth } from '../services/firebase';
import { completeGoogleRedirect, updateProfileName } from '../services/auth';
import { mapAuthErrorMessage } from '../utils/validation';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(Boolean(auth));
  const [authError, setAuthError] = useState('');

  useEffect(() => {
    if (!auth) {
      setLoading(false);
      return undefined;
    }

    let active = true;
    const unsubscribe = onAuthStateChanged(
      auth,
      (nextUser) => {
        setUser(nextUser);
        setLoading(false);
      },
      (error) => {
        console.error('Unable to restore the Firebase session:', error);
        setUser(null);
        setAuthError(mapAuthErrorMessage(error));
        setLoading(false);
      }
    );

    completeGoogleRedirect().catch((error) => {
      if (!active) return;
      console.error('Google sign-in redirect failed:', error);
      setAuthError(mapAuthErrorMessage(error));
      setLoading(false);
    });

    return () => {
      active = false;
      unsubscribe();
    };
  }, []);

  const value = useMemo(
    () => ({
      user,
      loading,
      authError,
      clearAuthError: () => setAuthError(''),
      async updateName(fullName) {
        await updateProfileName(user, fullName);
        setUser({ ...user, displayName: fullName });
      },
    }),
    [user, loading, authError]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used inside AuthProvider.');
  }
  return context;
}

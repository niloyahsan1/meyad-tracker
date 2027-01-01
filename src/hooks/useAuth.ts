import { useCallback, useEffect, useState } from 'react';
import {
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  type AuthError,
  type User,
} from 'firebase/auth';
import { auth, googleProvider, isFirebaseConfigured } from '../firebase';
import { clearLegacyLocalCache } from '../utils/storage';

function formatAuthError(err: unknown): string {
  const code =
    typeof err === 'object' && err !== null && 'code' in err
      ? String((err as AuthError).code)
      : '';

  switch (code) {
    case 'auth/popup-closed-by-user':
    case 'auth/cancelled-popup-request':
      return 'Sign-in was cancelled. Click the button again whenever you are ready.';
    case 'auth/popup-blocked':
      return 'The sign-in pop-up was blocked by your browser. Please allow pop-ups for this site and try again.';
    case 'auth/network-request-failed':
      return 'Network error while contacting Google. Please check your internet connection and try again.';
    case 'auth/unauthorized-domain':
      return 'This domain is not authorized in Firebase Authentication. Add it under Authorized domains in the Firebase Console.';
    case 'auth/operation-not-allowed':
      return 'Google Sign-In is not enabled for this Firebase project. Enable Google under Authentication → Sign-in method.';
    case 'auth/invalid-api-key':
      return 'Invalid Firebase API key. Please verify your VITE_FIREBASE_API_KEY in .env.';
    default:
      if (err instanceof Error && err.message) {
        return err.message;
      }
      return 'Unable to sign in right now. Please try again.';
  }
}

export function useAuth() {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState<boolean>(isFirebaseConfigured);
  const [signingIn, setSigningIn] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!isFirebaseConfigured || !auth) {
      setLoading(false);
      return;
    }

    const unsubscribe = onAuthStateChanged(
      auth,
      (nextUser) => {
        if (nextUser) {
          clearLegacyLocalCache();
        }
        setUser(nextUser);
        setLoading(false);
      },
      (err) => {
        setError(formatAuthError(err));
        setLoading(false);
      }
    );

    return () => unsubscribe();
  }, []);

  const signInWithGoogle = useCallback(async () => {
    if (!auth || !googleProvider) {
      setError(
        'Firebase is not configured. Copy .env.example to .env and add your Firebase credentials.'
      );
      return;
    }

    setError(null);
    setSigningIn(true);
    try {
      await signInWithPopup(auth, googleProvider);
      clearLegacyLocalCache();
    } catch (err) {
      setError(formatAuthError(err));
    } finally {
      setSigningIn(false);
    }
  }, []);

  const signOutUser = useCallback(async () => {
    if (!auth) return;
    setError(null);
    try {
      await signOut(auth);
    } catch (err) {
      setError(formatAuthError(err));
      throw err;
    }
  }, []);

  const clearError = useCallback(() => {
    setError(null);
  }, []);

  return {
    user,
    loading,
    signingIn,
    error,
    signInWithGoogle,
    signOutUser,
    clearError,
  };
}

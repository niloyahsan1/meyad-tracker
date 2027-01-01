import { useCallback, useEffect, useState } from 'react';
import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signOut,
  type AuthError,
  type User,
} from 'firebase/auth';
import { auth, isFirebaseConfigured } from '../firebase';
import { clearLegacyLocalCache } from '../utils/storage';

function formatAuthError(err: unknown): string {
  const code =
    typeof err === 'object' && err !== null && 'code' in err
      ? String((err as AuthError).code)
      : '';

  switch (code) {
    case 'auth/invalid-credential':
      return 'Incorrect email or password. Please check your credentials and try again.';
    case 'auth/wrong-password':
      return 'Incorrect password. Please try again or reset your password.';
    case 'auth/user-not-found':
      return 'No account found with this email address. Try creating an account instead.';
    case 'auth/invalid-email':
      return 'Please enter a valid email address.';
    case 'auth/email-already-in-use':
      return 'An account with this email already exists. Try signing in instead.';
    case 'auth/weak-password':
      return 'Password is too weak. Please choose a password with at least 6 characters.';
    case 'auth/too-many-requests':
      return 'Too many attempts. Please wait a moment and try again.';
    case 'auth/operation-not-allowed':
      return 'Email & Password sign-in is not enabled for this Firebase project. Enable it under Authentication → Sign-in method.';
    case 'auth/network-request-failed':
      return 'Network error while connecting to Firebase. Please check your internet connection and try again.';
    case 'auth/invalid-api-key':
      return 'Invalid Firebase API key. Please verify your VITE_FIREBASE_API_KEY in .env.';
    default:
      if (err instanceof Error && err.message) {
        return err.message;
      }
      return 'Unable to complete authentication right now. Please try again.';
  }
}

export function useAuth() {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState<boolean>(isFirebaseConfigured);
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [resettingPassword, setResettingPassword] = useState<boolean>(false);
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

  const signInWithEmail = useCallback(async (email: string, password: string) => {
    if (!auth) {
      setError(
        'Firebase is not configured. Copy .env.example to .env and add your Firebase credentials.'
      );
      return;
    }

    setError(null);
    setSubmitting(true);
    try {
      await signInWithEmailAndPassword(auth, email.trim(), password);
      clearLegacyLocalCache();
    } catch (err) {
      setError(formatAuthError(err));
    } finally {
      setSubmitting(false);
    }
  }, []);

  const signUpWithEmail = useCallback(async (email: string, password: string) => {
    if (!auth) {
      setError(
        'Firebase is not configured. Copy .env.example to .env and add your Firebase credentials.'
      );
      return;
    }

    setError(null);
    setSubmitting(true);
    try {
      await createUserWithEmailAndPassword(auth, email.trim(), password);
      clearLegacyLocalCache();
    } catch (err) {
      setError(formatAuthError(err));
    } finally {
      setSubmitting(false);
    }
  }, []);

  const resetPassword = useCallback(async (email: string): Promise<boolean> => {
    if (!auth) {
      setError(
        'Firebase is not configured. Copy .env.example to .env and add your Firebase credentials.'
      );
      return false;
    }

    const trimmedEmail = email.trim();
    if (!trimmedEmail) {
      setError('Enter your email address above, then click Forgot password? again.');
      return false;
    }

    setError(null);
    setResettingPassword(true);
    try {
      await sendPasswordResetEmail(auth, trimmedEmail);
      return true;
    } catch (err) {
      setError(formatAuthError(err));
      return false;
    } finally {
      setResettingPassword(false);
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
    submitting,
    resettingPassword,
    error,
    signInWithEmail,
    signUpWithEmail,
    resetPassword,
    signOutUser,
    clearError,
  };
}

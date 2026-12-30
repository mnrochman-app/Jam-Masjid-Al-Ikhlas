import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import { doc, getDoc } from 'firebase/firestore';
import {
  OperationType,
  SUPER_ADMIN_EMAIL,
  auth,
  db,
  handleFirestoreError,
  signInWithGooglePopup,
  signOutAdmin,
} from '../services/firebaseClient';

interface FirebaseAuthState {
  authReady: boolean;
  user: User | null;
  isAuthorizedAdmin: boolean;
  checkingRole: boolean;
  signingIn: boolean;
  authError: string | null;
  signInWithGoogle: () => Promise<void>;
  signOut: () => Promise<void>;
}

const FirebaseAuthContext = createContext<FirebaseAuthState | null>(null);

export function FirebaseAuthProvider({ children }: { children: ReactNode }) {
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [isAuthorizedAdmin, setIsAuthorizedAdmin] = useState(false);
  const [checkingRole, setCheckingRole] = useState(false);
  const [signingIn, setSigningIn] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (nextUser) => {
      setUser(nextUser);
      setAuthError(null);
      if (!nextUser) {
        setIsAuthorizedAdmin(false);
        setCheckingRole(false);
        setAuthReady(true);
        return;
      }

      if (
        nextUser.emailVerified &&
        nextUser.email?.toLowerCase() === SUPER_ADMIN_EMAIL.toLowerCase()
      ) {
        setIsAuthorizedAdmin(true);
        setCheckingRole(false);
        setAuthReady(true);
        return;
      }

      setCheckingRole(true);
      const adminPath = `admins/${nextUser.uid}`;
      try {
        const snap = await getDoc(doc(db, 'admins', nextUser.uid));
        setIsAuthorizedAdmin(nextUser.emailVerified && snap.exists());
      } catch (err) {
        try {
          handleFirestoreError(err, OperationType.GET, adminPath);
        } catch {
          setIsAuthorizedAdmin(false);
        }
      } finally {
        setCheckingRole(false);
        setAuthReady(true);
      }
    });

    return () => unsub();
  }, []);

  const signInWithGoogle = useCallback(async () => {
    setSigningIn(true);
    setAuthError(null);
    try {
      await signInWithGooglePopup();
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Gagal masuk dengan Google.';
      setAuthError(
        msg.includes('popup-closed-by-user')
          ? 'Jendela login Google ditutup sebelum selesai.'
          : msg
      );
    } finally {
      setSigningIn(false);
    }
  }, []);

  const signOut = useCallback(async () => {
    setAuthError(null);
    try {
      await signOutAdmin();
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Gagal keluar akun.');
    }
  }, []);

  return (
    <FirebaseAuthContext.Provider
      value={{
        authReady,
        user,
        isAuthorizedAdmin,
        checkingRole,
        signingIn,
        authError,
        signInWithGoogle,
        signOut,
      }}
    >
      {children}
    </FirebaseAuthContext.Provider>
  );
}

export function useFirebaseAuth(): FirebaseAuthState {
  const ctx = useContext(FirebaseAuthContext);
  if (!ctx) {
    throw new Error('useFirebaseAuth must be used inside FirebaseAuthProvider');
  }
  return ctx;
}

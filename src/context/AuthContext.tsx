import React, { createContext, useContext, useEffect, useState } from 'react';
import {
  User,
  onAuthStateChanged,
  signInWithPopup,
  signOut as firebaseSignOut,
} from 'firebase/auth';
import {
  doc,
  getDoc,
  serverTimestamp,
  setDoc,
  updateDoc,
} from 'firebase/firestore';
import { auth, BOOTSTRAPPED_ADMIN_EMAIL, db, googleProvider } from '../lib/firebase';
import { clampString, handleFirestoreError, OperationType } from '../lib/firestoreError';
import { clearPrivateRuntimeCaches, clearUserLocalState } from '../lib/sessionCleanup';
import { UserProfile } from '../types';

interface AuthContextValue {
  user: User | null;
  profile: UserProfile | null;
  authReady: boolean;
  isAdmin: boolean;
  signInWithGoogle: () => Promise<void>;
  signOut: () => Promise<void>;
  refreshProfile: () => Promise<void>;
  updateOwnProfile: (patch: {
    displayName: string;
    companyName: string;
    country: string;
    phone: string;
    supplierId?: string;
  }) => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [adminGrantUid, setAdminGrantUid] = useState<string | null>(null);

  const loadOrCreateProfile = async (firebaseUser: User, attempt = 0): Promise<void> => {
    const userPath = `users/${firebaseUser.uid}`;
    const isBootstrapped =
      firebaseUser.emailVerified && firebaseUser.email === BOOTSTRAPPED_ADMIN_EMAIL;

    const fallbackProfile: UserProfile = {
      uid: firebaseUser.uid,
      displayName: clampString(firebaseUser.displayName || 'Global Trade Member', 120),
      email: clampString(firebaseUser.email || '', 180),
      companyName: '',
      country: 'Vietnam',
      phone: '',
      role: isBootstrapped ? 'admin' : 'buyer',
      supplierId: '',
    };

    try {
      const userRef = doc(db, 'users', firebaseUser.uid);
      const snap = await getDoc(userRef);

      if (snap.exists()) {
        const data = snap.data() as UserProfile;
        setProfile(data);
      } else {
        await setDoc(userRef, {
          ...fallbackProfile,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        setProfile(fallbackProfile);
      }

      if (isBootstrapped) {
        setAdminGrantUid(firebaseUser.uid);
      } else {
        try {
          const adminSnap = await getDoc(doc(db, 'admins', firebaseUser.uid));
          setAdminGrantUid(adminSnap.exists() ? firebaseUser.uid : null);
        } catch {
          setAdminGrantUid(null);
        }
      }
    } catch (error) {
      const msg = error instanceof Error ? error.message.toLowerCase() : String(error).toLowerCase();
      const isTransientOffline =
        msg.includes('client is offline') ||
        msg.includes('unavailable') ||
        msg.includes('failed to fetch') ||
        msg.includes('network');

      if (isTransientOffline) {
        if (attempt === 0) {
          await new Promise((r) => setTimeout(r, 1200));
          return loadOrCreateProfile(firebaseUser, 1);
        }
        // Gracefully hydrate session profile so UI works smoothly until connection recovers
        setProfile((prev) => prev || fallbackProfile);
        if (isBootstrapped) setAdminGrantUid(firebaseUser.uid);
        return;
      }

      handleFirestoreError(error, OperationType.GET, userPath);
    }
  };

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (firebaseUser) => {
      setUser(firebaseUser);
      if (firebaseUser) {
        try {
          await loadOrCreateProfile(firebaseUser);
        } catch (err) {
          console.error('Failed to sync profile:', err);
        }
      } else {
        setProfile(null);
        setAdminGrantUid(null);
      }
      setAuthReady(true);
    });
    return unsub;
  }, []);

  const signInWithGoogle = async () => {
    await signInWithPopup(auth, googleProvider);
  };

  const signOut = async () => {
    await firebaseSignOut(auth);
    clearUserLocalState();
    await clearPrivateRuntimeCaches();
    setProfile(null);
    setAdminGrantUid(null);
  };

  const refreshProfile = async () => {
    if (auth.currentUser) {
      await loadOrCreateProfile(auth.currentUser);
    }
  };

  const updateOwnProfile = async (patch: {
    displayName: string;
    companyName: string;
    country: string;
    phone: string;
    supplierId?: string;
  }) => {
    if (!auth.currentUser || !profile) return;
    const userPath = `users/${auth.currentUser.uid}`;
    try {
      const nextPayload = {
        displayName: clampString(patch.displayName || profile.displayName, 120),
        companyName: clampString(patch.companyName, 160),
        country: clampString(patch.country, 80),
        phone: clampString(patch.phone, 40),
        supplierId: clampString(patch.supplierId ?? profile.supplierId, 128),
        updatedAt: serverTimestamp(),
      };
      await updateDoc(doc(db, 'users', auth.currentUser.uid), nextPayload);
      setProfile({
        ...profile,
        displayName: nextPayload.displayName,
        companyName: nextPayload.companyName,
        country: nextPayload.country,
        phone: nextPayload.phone,
        supplierId: nextPayload.supplierId,
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, userPath);
    }
  };

  // Profile roles alone do not grant platform administration; mirror Firestore's
  // verified bootstrap identity or an explicit /admins/{uid} grant.
  const isAdmin = Boolean(
    user?.emailVerified &&
      (user.email === BOOTSTRAPPED_ADMIN_EMAIL || adminGrantUid === user.uid),
  );

  return (
    <AuthContext.Provider
      value={{
        user,
        profile,
        authReady,
        isAdmin,
        signInWithGoogle,
        signOut,
        refreshProfile,
        updateOwnProfile,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}

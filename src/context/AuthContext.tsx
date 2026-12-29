import React, { createContext, useContext, useEffect, useRef, useState } from 'react';
import {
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
import { auth, db, googleProvider } from '../lib/firebase';
import { clampString, handleFirestoreError, OperationType } from '../lib/firestoreError';
import { clearPrivateRuntimeCaches, clearUserLocalState } from '../lib/sessionCleanup';
import {
  type AppUser,
  getSupabaseClient,
  isUsingSupabase,
  mapSupabaseUser,
  setActiveSessionUid,
} from '../lib/supabase';
import {
  BOOTSTRAPPED_ADMIN_EMAIL,
  computeVerifiedIsAdmin,
} from '../lib/supabaseClientConfig';
import { sbGetDoc, sbUpdateDoc, sbUpsertDoc } from '../lib/supabaseDb';
import { UserProfile } from '../types';

interface AuthContextValue {
  user: AppUser | null;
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
  const [user, setUser] = useState<AppUser | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [isAdminGrant, setIsAdminGrant] = useState(false);
  const activeUserRef = useRef<AppUser | null>(null);
  const useSupabase = isUsingSupabase();

  const buildFallbackProfile = (appUser: AppUser): UserProfile => {
    const isBootstrapped = computeVerifiedIsAdmin({
      email: appUser.email,
      emailVerified: appUser.emailVerified,
      hasServerAdminGrant: false,
    });
    return {
      uid: appUser.uid,
      displayName: clampString(appUser.displayName || 'Global Trade Member', 120),
      email: clampString(appUser.email || '', 180),
      companyName: '',
      country: 'Vietnam',
      phone: '',
      role: isBootstrapped ? 'admin' : 'buyer',
      supplierId: '',
    };
  };

  const loadOrCreateProfileSupabase = async (appUser: AppUser, attempt = 0): Promise<void> => {
    const isBootstrapped =
      appUser.emailVerified &&
      (appUser.email || '').trim().toLowerCase() === BOOTSTRAPPED_ADMIN_EMAIL;
    const fallbackProfile = buildFallbackProfile(appUser);

    try {
      const existing = await sbGetDoc<UserProfile>(['users', appUser.uid]);
      if (existing) {
        setProfile(existing);
      } else {
        await sbUpsertDoc(['users', appUser.uid], {
          ...fallbackProfile,
          uid: appUser.uid,
        });
        setProfile(fallbackProfile);
      }

      if (isBootstrapped) {
        setIsAdminGrant(true);
      } else {
        try {
          const adminRow = await sbGetDoc<{ id: string }>(['admins', appUser.uid]);
          setIsAdminGrant(Boolean(adminRow));
        } catch {
          setIsAdminGrant(false);
        }
      }
    } catch (error) {
      const msg = error instanceof Error ? error.message.toLowerCase() : String(error).toLowerCase();
      const isTransientOffline =
        msg.includes('failed to fetch') ||
        msg.includes('network') ||
        msg.includes('timeout');
      if (isTransientOffline && attempt === 0) {
        await new Promise((r) => setTimeout(r, 1000));
        return loadOrCreateProfileSupabase(appUser, 1);
      }
      if (isTransientOffline) {
        setProfile((prev) => prev || fallbackProfile);
        if (isBootstrapped) setIsAdminGrant(true);
        return;
      }
      console.error('Supabase profile sync failed:', error);
      setProfile((prev) => prev || fallbackProfile);
    }
  };

  const loadOrCreateProfileFirebase = async (firebaseUser: AppUser, attempt = 0): Promise<void> => {
    const userPath = `users/${firebaseUser.uid}`;
    const isBootstrapped =
      firebaseUser.emailVerified &&
      (firebaseUser.email || '').trim().toLowerCase() === BOOTSTRAPPED_ADMIN_EMAIL;
    const fallbackProfile = buildFallbackProfile(firebaseUser);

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
        setIsAdminGrant(true);
      } else {
        try {
          const adminSnap = await getDoc(doc(db, 'admins', firebaseUser.uid));
          setIsAdminGrant(adminSnap.exists());
        } catch {
          setIsAdminGrant(false);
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
          return loadOrCreateProfileFirebase(firebaseUser, 1);
        }
        setProfile((prev) => prev || fallbackProfile);
        if (isBootstrapped) setIsAdminGrant(true);
        return;
      }

      handleFirestoreError(error, OperationType.GET, userPath);
    }
  };

  const loadOrCreateProfile = async (nextUser: AppUser): Promise<void> => {
    if (useSupabase) {
      await loadOrCreateProfileSupabase(nextUser);
    } else {
      await loadOrCreateProfileFirebase(nextUser);
    }
  };

  useEffect(() => {
    if (useSupabase) {
      const client = getSupabaseClient();
      if (!client) {
        setAuthReady(true);
        return;
      }

      let mounted = true;
      const syncSession = async (sessionUser: Parameters<typeof mapSupabaseUser>[0]) => {
        if (!mounted) return;
        const mapped = mapSupabaseUser(sessionUser);
        activeUserRef.current = mapped;
        setActiveSessionUid(mapped?.uid ?? null);
        setUser(mapped);
        if (mapped) {
          try {
            await loadOrCreateProfileSupabase(mapped);
          } catch (err) {
            console.error('Failed to sync Supabase profile:', err);
          }
        } else {
          setProfile(null);
          setIsAdminGrant(false);
        }
        if (mounted) setAuthReady(true);
      };

      void client.auth.getSession().then(({ data }) => {
        void syncSession(data.session?.user ?? null);
      });

      const { data: listener } = client.auth.onAuthStateChange((_event, session) => {
        void syncSession(session?.user ?? null);
      });

      return () => {
        mounted = false;
        listener.subscription.unsubscribe();
      };
    }

    const unsub = onAuthStateChanged(auth, async (firebaseUser) => {
      const mapped: AppUser | null = firebaseUser
        ? {
            uid: firebaseUser.uid,
            email: firebaseUser.email,
            emailVerified: firebaseUser.emailVerified,
            displayName: firebaseUser.displayName,
            photoURL: firebaseUser.photoURL,
            provider: 'firebase',
          }
        : null;
      activeUserRef.current = mapped;
      setUser(mapped);
      if (mapped) {
        try {
          await loadOrCreateProfileFirebase(mapped);
        } catch (err) {
          console.error('Failed to sync profile:', err);
        }
      } else {
        setProfile(null);
        setIsAdminGrant(false);
      }
      setAuthReady(true);
    });
    return unsub;
  }, [useSupabase]);

  const signInWithGoogle = async () => {
    if (useSupabase) {
      const client = getSupabaseClient();
      if (!client) {
        throw new Error('SUPABASE_NOT_CONFIGURED: Configure VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY.');
      }
      const redirectTo = typeof window !== 'undefined' ? window.location.origin : undefined;
      const { error } = await client.auth.signInWithOAuth({
        provider: 'google',
        options: {
          redirectTo,
          queryParams: { prompt: 'select_account' },
        },
      });
      if (error) throw error;
      return;
    }
    await signInWithPopup(auth, googleProvider);
  };

  const signOut = async () => {
    if (useSupabase) {
      const client = getSupabaseClient();
      if (client) {
        await client.auth.signOut();
      }
    } else {
      await firebaseSignOut(auth);
    }
    activeUserRef.current = null;
    setActiveSessionUid(null);
    clearUserLocalState();
    await clearPrivateRuntimeCaches();
    setUser(null);
    setProfile(null);
    setIsAdminGrant(false);
  };

  const refreshProfile = async () => {
    if (activeUserRef.current) {
      await loadOrCreateProfile(activeUserRef.current);
    }
  };

  const updateOwnProfile = async (patch: {
    displayName: string;
    companyName: string;
    country: string;
    phone: string;
    supplierId?: string;
  }) => {
    const currentUser = activeUserRef.current;
    if (!currentUser || !profile) return;
    const userPath = `users/${currentUser.uid}`;
    const safeFields = {
      displayName: clampString(patch.displayName || profile.displayName, 120),
      companyName: clampString(patch.companyName, 160),
      country: clampString(patch.country, 80),
      phone: clampString(patch.phone, 40),
      supplierId: clampString(patch.supplierId ?? profile.supplierId, 128),
    };

    try {
      if (useSupabase) {
        await sbUpdateDoc(['users', currentUser.uid], safeFields);
      } else {
        await updateDoc(doc(db, 'users', currentUser.uid), {
          ...safeFields,
          updatedAt: serverTimestamp(),
        });
      }
      setProfile({
        ...profile,
        ...safeFields,
      });
    } catch (error) {
      if (useSupabase) {
        throw error;
      }
      handleFirestoreError(error, OperationType.UPDATE, userPath);
    }
  };

  // Strict server-verified authorization: NEVER trust mutable profile.role === 'admin'
  const isAdmin = computeVerifiedIsAdmin({
    email: user?.email,
    emailVerified: user?.emailVerified,
    hasServerAdminGrant: isAdminGrant,
  });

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

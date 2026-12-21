'use client';

import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import {
  User,
  GoogleAuthProvider,
  signInWithPopup,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  updateProfile,
  signOut as firebaseSignOut,
  onAuthStateChanged,
} from 'firebase/auth';
import { doc, onSnapshot, setDoc, getDoc } from 'firebase/firestore';
import {
  auth,
  db,
  ensureLocalhostForAuth,
  handleFirestoreError,
  OperationType,
} from '@/lib/firebase-client';
import { UserProfile, VipPlanId } from '@/types/exam';

const ADMIN_EMAILS = ['minhmuop2007@gmail.com', 'minht2007147@gmail.com'];

interface AuthContextValue {
  user: User | null;
  profile: UserProfile | null;
  loading: boolean;
  isVip: boolean;
  isAdmin: boolean;
  standaloneSignInUrl: string | null;
  authModalOpen: boolean;
  vipModalOpen: boolean;
  vipModalDefaultPlan: Exclude<VipPlanId, 'free'>;
  vipModalDefaultTab: 'vietqr' | 'pin';
  openAuthModal: () => void;
  closeAuthModal: () => void;
  openVipModal: (plan?: Exclude<VipPlanId, 'free'>, tab?: 'vietqr' | 'pin') => void;
  closeVipModal: () => void;
  signInWithGoogle: () => Promise<User | null>;
  signInWithEmail: (email: string, password: string) => Promise<User | null>;
  signUpWithEmail: (email: string, password: string, displayName: string) => Promise<User | null>;
  signOut: () => Promise<void>;
  getIdToken: () => Promise<string | null>;
  refreshProfileFromServer: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [standaloneSignInUrl, setStandaloneSignInUrl] = useState<string | null>(null);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [vipModalOpen, setVipModalOpen] = useState(false);
  const [vipModalDefaultPlan, setVipModalDefaultPlan] = useState<Exclude<VipPlanId, 'free'>>('pro');
  const [vipModalDefaultTab, setVipModalDefaultTab] = useState<'vietqr' | 'pin'>('vietqr');

  useEffect(() => {
    const url = ensureLocalhostForAuth();
    if (typeof window !== 'undefined' && window.self !== window.top && url) {
      setStandaloneSignInUrl(url);
    }
  }, []);

  const syncServerProfile = useCallback(async (firebaseUser: User) => {
    try {
      const token = await firebaseUser.getIdToken();
      const res = await fetch('/api/me', {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        const data = await res.json();
        if (data.profile) {
          setProfile(data.profile);
        }
      }
    } catch (err) {
      console.warn('Server profile sync skipped:', err);
    }
  }, []);

  useEffect(() => {
    let unsubProfile: (() => void) | null = null;

    const unsubAuth = onAuthStateChanged(auth, async (firebaseUser) => {
      if (unsubProfile) {
        unsubProfile();
        unsubProfile = null;
      }

      setUser(firebaseUser);

      if (!firebaseUser) {
        setProfile(null);
        setLoading(false);
        return;
      }

      const userRef = doc(db, 'users', firebaseUser.uid);

      try {
        const existing = await getDoc(userRef);
        if (!existing.exists()) {
          const nowIso = new Date().toISOString();
          const today = nowIso.slice(0, 10);
          const initialProfile: UserProfile = {
            uid: firebaseUser.uid,
            email: (firebaseUser.email || '').toLowerCase(),
            displayName:
              firebaseUser.displayName ||
              (firebaseUser.email ? firebaseUser.email.split('@')[0] : 'Học viên LexiPeak'),
            photoURL: firebaseUser.photoURL || '',
            plan: 'free',
            planExpiresAt: null,
            role: 'student',
            aiWritingUsedToday: 0,
            aiWritingDate: today,
            studyDates: [today],
            createdAt: nowIso,
            updatedAt: nowIso,
          };
          await setDoc(userRef, initialProfile);
        }
      } catch (err) {
        console.warn('Initial client user doc check:', err);
      }

      await syncServerProfile(firebaseUser);

      unsubProfile = onSnapshot(
        userRef,
        (snap) => {
          if (snap.exists()) {
            setProfile(snap.data() as UserProfile);
          }
          setLoading(false);
        },
        (err) => {
          setLoading(false);
          try {
            handleFirestoreError(err, OperationType.GET, `users/${firebaseUser.uid}`);
          } catch {
            // Logged in console with structured FirestoreErrorInfo
          }
        }
      );
    });

    return () => {
      unsubAuth();
      if (unsubProfile) unsubProfile();
    };
  }, [syncServerProfile]);

  const signInWithGoogle = useCallback(async (): Promise<User | null> => {
    if (typeof window !== 'undefined') {
      const normalized = new URL(window.location.href);
      if (normalized.hostname === '127.0.0.1') {
        normalized.hostname = 'localhost';
        window.location.replace(normalized.toString());
        return null;
      }
    }
    try {
      const provider = new GoogleAuthProvider();
      provider.setCustomParameters({ prompt: 'select_account' });
      const cred = await signInWithPopup(auth, provider);
      setAuthModalOpen(false);
      return cred.user;
    } catch (err: unknown) {
      const code = (err as { code?: string })?.code || '';
      if (
        code === 'auth/popup-blocked' ||
        code === 'auth/popup-closed-by-user' ||
        code === 'auth/cancelled-popup-request' ||
        code === 'auth/unauthorized-domain'
      ) {
        if (typeof window !== 'undefined') {
          setStandaloneSignInUrl(window.location.href);
        }
      }
      throw err;
    }
  }, []);

  const signInWithEmail = useCallback(async (email: string, password: string): Promise<User | null> => {
    const cred = await signInWithEmailAndPassword(auth, email.trim(), password);
    setAuthModalOpen(false);
    return cred.user;
  }, []);

  const signUpWithEmail = useCallback(
    async (email: string, password: string, displayName: string): Promise<User | null> => {
      const cred = await createUserWithEmailAndPassword(auth, email.trim(), password);
      if (displayName.trim()) {
        await updateProfile(cred.user, { displayName: displayName.trim() });
      }
      setAuthModalOpen(false);
      return cred.user;
    },
    []
  );

  const signOut = useCallback(async () => {
    await firebaseSignOut(auth);
  }, []);

  const getIdToken = useCallback(async (): Promise<string | null> => {
    if (!auth.currentUser) return null;
    return auth.currentUser.getIdToken();
  }, []);

  const refreshProfileFromServer = useCallback(async () => {
    if (auth.currentUser) {
      await syncServerProfile(auth.currentUser);
    }
  }, [syncServerProfile]);

  const emailLower = (user?.email || profile?.email || '').toLowerCase();
  const isAdmin =
    Boolean(user?.emailVerified && ADMIN_EMAILS.includes(emailLower)) || profile?.role === 'admin';

  const isVip =
    isAdmin ||
    Boolean(
      profile &&
        profile.plan !== 'free' &&
        (!profile.planExpiresAt || new Date(profile.planExpiresAt).getTime() > Date.now())
    );

  return (
    <AuthContext.Provider
      value={{
        user,
        profile,
        loading,
        isVip,
        isAdmin,
        standaloneSignInUrl,
        authModalOpen,
        vipModalOpen,
        vipModalDefaultPlan,
        vipModalDefaultTab,
        openAuthModal: () => setAuthModalOpen(true),
        closeAuthModal: () => setAuthModalOpen(false),
        openVipModal: (plan = 'pro', tab = 'vietqr') => {
          setVipModalDefaultPlan(plan);
          setVipModalDefaultTab(tab);
          setVipModalOpen(true);
        },
        closeVipModal: () => setVipModalOpen(false),
        signInWithGoogle,
        signInWithEmail,
        signUpWithEmail,
        signOut,
        getIdToken,
        refreshProfileFromServer,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return ctx;
}

import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut, User } from 'firebase/auth';
import { auth, BOOTSTRAP_ADMIN_EMAIL, googleProvider } from '@/src/services/firebase/config';
import {
  checkIsAdminGrant,
  createOrUpdateUserAccount,
  getUserPrivate,
  getUserProfile,
  seedPlatformDefaultsIfAdmin,
  subscribeUserNotifications,
} from '@/src/services/firebase/firestoreService';
import { AppNotification, UserPrivate, UserProfile, UserRole } from '@/src/types';

interface AuthContextValue {
  firebaseUser: User | null;
  profile: UserProfile | null;
  privateInfo: UserPrivate | null;
  effectiveRole: UserRole | null;
  isAdmin: boolean;
  needsOnboarding: boolean;
  authReady: boolean;
  authError: string | null;
  notifications: AppNotification[];
  signInWithGoogle: () => Promise<void>;
  completeOnboarding: (data: {
    displayName: string;
    role: 'tenant' | 'owner';
    phone: string;
    whatsappNumber?: string;
    district: string;
    city: string;
    showPhonePublicly: boolean;
  }) => Promise<void>;
  refreshProfile: () => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [privateInfo, setPrivateInfo] = useState<UserPrivate | null>(null);
  const [isAdminGrant, setIsAdminGrant] = useState(false);
  const [authReady, setAuthReady] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [notifications, setNotifications] = useState<AppNotification[]>([]);

  const loadAccount = useCallback(async (user: User) => {
    try {
      const [prof, priv, adminDoc] = await Promise.all([
        getUserProfile(user.uid),
        getUserPrivate(user.uid),
        checkIsAdminGrant(user.uid),
      ]);

      const isBootstrapAdmin =
        Boolean(user.emailVerified) &&
        (user.email || '').toLowerCase() === BOOTSTRAP_ADMIN_EMAIL.toLowerCase();

      if (!prof && isBootstrapAdmin) {
        await createOrUpdateUserAccount({
          uid: user.uid,
          displayName: user.displayName || 'Platform Admin',
          role: 'admin',
          email: user.email || BOOTSTRAP_ADMIN_EMAIL,
          avatarUrl: user.photoURL || undefined,
          district: 'Gwalior',
          city: 'Gwalior',
          showPhonePublicly: false,
          isNew: true,
        });
        await seedPlatformDefaultsIfAdmin(user.uid, user.email || BOOTSTRAP_ADMIN_EMAIL);
        const createdProf = await getUserProfile(user.uid);
        const createdPriv = await getUserPrivate(user.uid);
        setProfile(createdProf);
        setPrivateInfo(createdPriv);
        setIsAdminGrant(true);
        return;
      }

      if (isBootstrapAdmin || adminDoc) {
        await seedPlatformDefaultsIfAdmin(user.uid, user.email || BOOTSTRAP_ADMIN_EMAIL);
      }

      setProfile(prof);
      setPrivateInfo(priv);
      setIsAdminGrant(isBootstrapAdmin || adminDoc || prof?.role === 'admin');
    } catch (err) {
      console.error('Account load error:', err);
      setAuthError(err instanceof Error ? err.message : 'Unable to load account.');
    }
  }, []);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (user) => {
      setFirebaseUser(user);
      setAuthError(null);
      if (user) {
        await loadAccount(user);
      } else {
        setProfile(null);
        setPrivateInfo(null);
        setIsAdminGrant(false);
        setNotifications([]);
      }
      setAuthReady(true);
    });
    return unsub;
  }, [loadAccount]);

  useEffect(() => {
    if (!authReady || !firebaseUser) return;
    const unsub = subscribeUserNotifications(firebaseUser.uid, setNotifications);
    return unsub;
  }, [authReady, firebaseUser]);

  const signInWithGoogle = async () => {
    setAuthError(null);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Google Sign-In failed.';
      setAuthError(msg);
      throw err;
    }
  };

  const completeOnboarding = async (data: {
    displayName: string;
    role: 'tenant' | 'owner';
    phone: string;
    whatsappNumber?: string;
    district: string;
    city: string;
    showPhonePublicly: boolean;
  }) => {
    if (!firebaseUser) throw new Error('Not signed in.');
    await createOrUpdateUserAccount({
      uid: firebaseUser.uid,
      displayName: data.displayName,
      role: data.role, // Strictly 'tenant' or 'owner'; admin cannot be chosen client-side
      email: firebaseUser.email || '',
      phone: data.phone,
      whatsappNumber: data.whatsappNumber || data.phone,
      district: data.district,
      city: data.city,
      avatarUrl: firebaseUser.photoURL || undefined,
      showPhonePublicly: data.showPhonePublicly,
      isNew: true,
    });
    await loadAccount(firebaseUser);
  };

  const refreshProfile = async () => {
    if (firebaseUser) {
      await loadAccount(firebaseUser);
    }
  };

  const logout = async () => {
    await signOut(auth);
  };

  const effectiveRole: UserRole | null = isAdminGrant
    ? 'admin'
    : profile?.role || null;

  const needsOnboarding = Boolean(firebaseUser && authReady && !profile && !isAdminGrant);

  return (
    <AuthContext.Provider
      value={{
        firebaseUser,
        profile,
        privateInfo,
        effectiveRole,
        isAdmin: effectiveRole === 'admin',
        needsOnboarding,
        authReady,
        authError,
        notifications,
        signInWithGoogle,
        completeOnboarding,
        refreshProfile,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}

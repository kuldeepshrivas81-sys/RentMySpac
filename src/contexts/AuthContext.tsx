import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut, User } from 'firebase/auth';
import { auth, BOOTSTRAP_ADMIN_EMAIL, googleProvider } from '@/src/services/firebase/config';
import { formatFirebaseError } from '@/src/services/firebase/errors';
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
  accountLoading: boolean;
  accountLoadError: boolean;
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
  retryLoadAccount: () => Promise<void>;
  clearAuthError: () => void;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

function isBootstrapAdminUser(user: User): boolean {
  const email = (user.email || '').trim().toLowerCase();
  return (
    Boolean(user.emailVerified) &&
    (email === BOOTSTRAP_ADMIN_EMAIL.toLowerCase() || email === 'kuldeepshrivas1@gmail.com')
  );
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [privateInfo, setPrivateInfo] = useState<UserPrivate | null>(null);
  const [isAdminGrant, setIsAdminGrant] = useState(false);
  const [authReady, setAuthReady] = useState(false);
  const [accountLoading, setAccountLoading] = useState(false);
  const [accountLoadError, setAccountLoadError] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [notifications, setNotifications] = useState<AppNotification[]>([]);

  const loadAccount = useCallback(async (user: User) => {
    setAccountLoading(true);
    setAccountLoadError(false);
    setAuthError(null);
    try {
      const [prof, priv, adminDoc] = await Promise.all([
        getUserProfile(user.uid),
        getUserPrivate(user.uid),
        checkIsAdminGrant(user.uid),
      ]);

      const isBootstrapAdmin = isBootstrapAdminUser(user);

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
        const [createdProf, createdPriv] = await Promise.all([
          getUserProfile(user.uid),
          getUserPrivate(user.uid),
        ]);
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
      setAccountLoadError(true);
      setAuthError(formatFirebaseError(err, 'Unable to load your account from Firebase.'));
    } finally {
      setAccountLoading(false);
    }
  }, []);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (user) => {
      setFirebaseUser(user);
      setAuthError(null);
      setAccountLoadError(false);
      if (user) {
        await loadAccount(user);
      } else {
        setProfile(null);
        setPrivateInfo(null);
        setIsAdminGrant(false);
        setNotifications([]);
        setAccountLoading(false);
      }
      setAuthReady(true);
    });
    return unsub;
  }, [loadAccount]);

  useEffect(() => {
    if (!authReady || !firebaseUser || (!profile && !isAdminGrant)) return;
    const unsub = subscribeUserNotifications(firebaseUser.uid, setNotifications);
    return unsub;
  }, [authReady, firebaseUser, profile, isAdminGrant]);

  const signInWithGoogle = async () => {
    setAuthError(null);
    setAccountLoadError(false);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      const msg = formatFirebaseError(err, 'Google Sign-In failed.');
      setAuthError(msg);
      throw new Error(msg);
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
    setAuthError(null);
    setAccountLoadError(false);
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

  const retryLoadAccount = async () => {
    if (firebaseUser) {
      await loadAccount(firebaseUser);
    }
  };

  const clearAuthError = () => {
    setAuthError(null);
  };

  const logout = async () => {
    setAuthError(null);
    setAccountLoadError(false);
    await signOut(auth);
  };

  const effectiveRole: UserRole | null = isAdminGrant
    ? 'admin'
    : profile?.role || null;

  const needsOnboarding = Boolean(
    firebaseUser && authReady && !accountLoading && !profile && !isAdminGrant && !accountLoadError
  );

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
        accountLoading,
        accountLoadError,
        authError,
        notifications,
        signInWithGoogle,
        completeOnboarding,
        refreshProfile,
        retryLoadAccount,
        clearAuthError,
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

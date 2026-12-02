import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import {
  EmailAuthProvider,
  GoogleAuthProvider,
  User,
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  reauthenticateWithCredential,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updatePassword,
} from 'firebase/auth';
import { doc, getDoc, setDoc, updateDoc } from 'firebase/firestore';
import { auth, db } from '../firebase';
import {
  AuthProviderType,
  ShippingAddress,
  StaffPermissionKey,
  StaffPermissions,
  UserProfile,
  UserRole,
} from '../types/heritage';

interface AuthContextValue {
  user: User | null;
  profile: UserProfile | null;
  loading: boolean;
  isAdmin: boolean;
  isStaff: boolean;
  isCustomer: boolean;
  hasPortalAccess: boolean;
  canAccess: (permission: StaffPermissionKey) => boolean;
  authModalOpen: boolean;
  authModalTab: 'login' | 'signup' | 'forgot';
  pendingRedirect: string | null;
  openAuthModal: (tab?: 'login' | 'signup' | 'forgot', redirectAfter?: string | null) => void;
  closeAuthModal: () => void;
  login: (email: string, password: string) => Promise<UserRole>;
  loginWithGoogle: () => Promise<UserRole>;
  signup: (payload: { name: string; email: string; phone: string; password: string }) => Promise<void>;
  resetPassword: (email: string) => Promise<void>;
  logout: () => Promise<void>;
  updateAccountDetails: (payload: { name: string; phone: string; address: string }) => Promise<void>;
  saveCustomerAddress: (address: ShippingAddress) => Promise<ShippingAddress>;
  setDefaultCustomerAddress: (addressId: string) => Promise<void>;
  deleteCustomerAddress: (addressId: string) => Promise<void>;
  changeUserPassword: (currentPassword: string, newPassword: string) => Promise<void>;
  wishlist: string[];
  toggleWishlist: (productId: string) => Promise<void>;
  refreshProfile: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

function friendlyAuthError(err: unknown): string {
  const code = (err as { code?: string })?.code || '';
  const msg = (err as { message?: string })?.message || '';
  switch (code) {
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
      return 'Incorrect email or password. Please try again.';
    case 'auth/user-not-found':
      return 'No account found with that email address.';
    case 'auth/email-already-in-use':
      return 'An account with this email already exists. Please log in instead.';
    case 'auth/weak-password':
      return 'Please choose a stronger password (at least 6 characters).';
    case 'auth/invalid-email':
      return 'Please enter a valid email address.';
    case 'auth/too-many-requests':
      return 'Too many attempts. Please wait a moment before trying again.';
    case 'auth/requires-recent-login':
      return 'Please re-enter your current password to update your password.';
    case 'auth/popup-closed-by-user':
      return 'Google sign-in was closed before completing.';
    case 'auth/popup-blocked':
      return 'Popup was blocked by your browser. Please allow popups and try again.';
    case 'auth/account-exists-with-different-credential':
      return 'An account already exists with this email using another sign-in method.';
    case 'auth/operation-not-allowed':
      return 'Google Sign-In is not enabled in Firebase Authentication yet.';
    default:
      return msg || 'Authentication failed. Please try again.';
  }
}

function parseRole(raw: unknown): UserRole {
  if (raw === 'admin') return 'admin';
  if (raw === 'staff') return 'staff';
  return 'customer';
}

function parseAuthProvider(raw: unknown): AuthProviderType {
  return raw === 'google' ? 'google' : 'password';
}

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);

  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authModalTab, setAuthModalTab] = useState<'login' | 'signup' | 'forgot'>('login');
  const [pendingRedirect, setPendingRedirect] = useState<string | null>(null);

  const [localWishlist, setLocalWishlist] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem('potre_maamor_wishlist');
      return saved ? (JSON.parse(saved) as string[]) : [];
    } catch {
      return [];
    }
  });

  const loadUserProfile = useCallback(async (uid: string): Promise<UserProfile | null> => {
    const snap = await getDoc(doc(db, 'users', uid));
    if (!snap.exists()) return null;
    const data = snap.data();
    const addresses = Array.isArray(data.addresses) ? (data.addresses as ShippingAddress[]) : [];
    const defaultAddress =
      data.defaultAddress && typeof data.defaultAddress === 'object'
        ? (data.defaultAddress as ShippingAddress)
        : addresses.find((a) => a.isDefault) || null;

    return {
      uid,
      name: String(data.name || ''),
      email: String(data.email || ''),
      phone: String(data.phone || ''),
      role: parseRole(data.role),
      authProvider: parseAuthProvider(data.authProvider),
      active: data.active !== false,
      permissions:
        data.permissions && typeof data.permissions === 'object'
          ? (data.permissions as StaffPermissions)
          : {},
      address: String(data.address || defaultAddress?.fullText || ''),
      addresses,
      defaultAddress,
      wishlist: Array.isArray(data.wishlist) ? data.wishlist.map(String) : [],
      createdAt: String(data.createdAt || ''),
      createdBy: data.createdBy ? String(data.createdBy) : undefined,
    };
  }, []);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (fbUser) => {
      setLoading(true);
      if (!fbUser) {
        setUser(null);
        setProfile(null);
        setLoading(false);
        return;
      }
      try {
        const userProf = await loadUserProfile(fbUser.uid);
        if (!userProf || (userProf.role === 'staff' && userProf.active === false)) {
          if (userProf && userProf.role === 'staff' && userProf.active === false) {
            await signOut(auth);
          }
          setUser(null);
          setProfile(null);
        } else {
          setUser(fbUser);
          setProfile(userProf);
        }
      } catch {
        setUser(fbUser);
        setProfile(null);
      } finally {
        setLoading(false);
      }
    });
    return () => unsub();
  }, [loadUserProfile]);

  const openAuthModal = useCallback(
    (tab: 'login' | 'signup' | 'forgot' = 'login', redirectAfter: string | null = null) => {
      setAuthModalTab(tab);
      setPendingRedirect(redirectAfter);
      setAuthModalOpen(true);
    },
    []
  );

  const closeAuthModal = useCallback(() => {
    setAuthModalOpen(false);
  }, []);

  const login = useCallback(
    async (email: string, password: string): Promise<UserRole> => {
      try {
        const cred = await signInWithEmailAndPassword(auth, email.trim(), password);
        const userProf = await loadUserProfile(cred.user.uid);
        if (!userProf) {
          await signOut(auth);
          setUser(null);
          setProfile(null);
          throw new Error('Account not found. Please sign up.');
        }
        if (userProf.role === 'staff' && userProf.active === false) {
          await signOut(auth);
          setUser(null);
          setProfile(null);
          throw new Error('Your account is deactivated.');
        }
        // Sync authProvider safely without touching role/active/permissions
        if (userProf.authProvider !== 'password') {
          try {
            await updateDoc(doc(db, 'users', cred.user.uid), { authProvider: 'password' });
            userProf.authProvider = 'password';
          } catch {
            // non-blocking
          }
        }
        setUser(cred.user);
        setProfile(userProf);
        return userProf.role;
      } catch (err) {
        if (
          err instanceof Error &&
          (err.message === 'Account not found. Please sign up.' ||
            err.message === 'Your account is deactivated.')
        ) {
          throw err;
        }
        throw new Error(friendlyAuthError(err));
      }
    },
    [loadUserProfile]
  );

  const loginWithGoogle = useCallback(async (): Promise<UserRole> => {
    try {
      const provider = new GoogleAuthProvider();
      provider.setCustomParameters({ prompt: 'select_account' });
      const cred = await signInWithPopup(auth, provider);
      const userRef = doc(db, 'users', cred.user.uid);
      const snap = await getDoc(userRef);

      if (!snap.exists()) {
        const newDoc = {
          name: (cred.user.displayName || cred.user.email?.split('@')[0] || 'Customer').trim(),
          email: (cred.user.email || '').trim(),
          phone: (cred.user.phoneNumber || '').trim(),
          role: 'customer' as const,
          authProvider: 'google' as const,
          active: true,
          createdAt: new Date().toISOString(),
          address: '',
          addresses: [] as ShippingAddress[],
          defaultAddress: null,
          wishlist: localWishlist,
        };
        await setDoc(userRef, newDoc);
        setUser(cred.user);
        setProfile({ uid: cred.user.uid, ...newDoc });
        return 'customer';
      }

      const userProf = await loadUserProfile(cred.user.uid);
      if (!userProf) {
        await signOut(auth);
        throw new Error('Unable to load user profile.');
      }
      if (userProf.role === 'staff' && userProf.active === false) {
        await signOut(auth);
        setUser(null);
        setProfile(null);
        throw new Error('Your account is deactivated.');
      }

      if (userProf.authProvider !== 'google') {
        try {
          await updateDoc(userRef, { authProvider: 'google' });
          userProf.authProvider = 'google';
        } catch {
          // non-blocking
        }
      }

      setUser(cred.user);
      setProfile(userProf);
      return userProf.role;
    } catch (err) {
      if (err instanceof Error && err.message === 'Your account is deactivated.') {
        throw err;
      }
      throw new Error(friendlyAuthError(err));
    }
  }, [loadUserProfile, localWishlist]);

  const signup = useCallback(
    async ({ name, email, phone, password }: { name: string; email: string; phone: string; password: string }) => {
      try {
        const cred = await createUserWithEmailAndPassword(auth, email.trim(), password);
        const newDoc = {
          name: name.trim(),
          email: email.trim(),
          phone: phone.trim(),
          role: 'customer' as const,
          authProvider: 'password' as const,
          active: true,
          createdAt: new Date().toISOString(),
          address: '',
          addresses: [] as ShippingAddress[],
          defaultAddress: null,
          wishlist: localWishlist,
        };
        await setDoc(doc(db, 'users', cred.user.uid), newDoc);
        setUser(cred.user);
        setProfile({ uid: cred.user.uid, ...newDoc });
      } catch (err) {
        throw new Error(friendlyAuthError(err));
      }
    },
    [localWishlist]
  );

  const resetPassword = useCallback(async (email: string) => {
    try {
      await sendPasswordResetEmail(auth, email.trim());
    } catch (err) {
      throw new Error(friendlyAuthError(err));
    }
  }, []);

  const logout = useCallback(async () => {
    await signOut(auth);
    setUser(null);
    setProfile(null);
  }, []);

  const updateAccountDetails = useCallback(
    async (payload: { name: string; phone: string; address: string }) => {
      if (!user) throw new Error('Please log in first.');
      const clean = {
        name: payload.name.trim(),
        phone: payload.phone.trim(),
        address: payload.address.trim(),
      };
      // Never pass role/active/permissions from customer account edits
      await updateDoc(doc(db, 'users', user.uid), clean);
      setProfile((prev) => (prev ? { ...prev, ...clean } : prev));
    },
    [user]
  );

  const saveCustomerAddress = useCallback(
    async (addr: ShippingAddress): Promise<ShippingAddress> => {
      if (!user || !profile) throw new Error('Please log in first.');
      const existing = profile.addresses || [];
      const existingIndex = existing.findIndex((a) => a.id === addr.id);
      if (existingIndex === -1 && existing.length >= 5) {
        throw new Error('You can save up to 5 shipping addresses. Please edit or remove an existing one.');
      }

      const shouldBeDefault = addr.isDefault || existing.length === 0 || (existingIndex !== -1 && existing[existingIndex].isDefault);
      const savedItem: ShippingAddress = {
        ...addr,
        isDefault: shouldBeDefault,
      };

      let nextAddresses: ShippingAddress[];
      if (existingIndex !== -1) {
        nextAddresses = existing.map((a, idx) =>
          idx === existingIndex ? savedItem : shouldBeDefault ? { ...a, isDefault: false } : a
        );
      } else {
        const cleared = shouldBeDefault ? existing.map((a) => ({ ...a, isDefault: false })) : existing;
        nextAddresses = [savedItem, ...cleared];
      }

      const nextDefault = nextAddresses.find((a) => a.isDefault) || nextAddresses[0] || null;
      const patch = {
        addresses: nextAddresses,
        defaultAddress: nextDefault,
        address: nextDefault ? nextDefault.fullText : profile.address,
      };

      // Never pass role/active/permissions from customer edits
      await updateDoc(doc(db, 'users', user.uid), patch);
      setProfile((prev) => (prev ? { ...prev, ...patch } : prev));
      return savedItem;
    },
    [profile, user]
  );

  const setDefaultCustomerAddress = useCallback(
    async (addressId: string) => {
      if (!user || !profile) throw new Error('Please log in first.');
      const existing = profile.addresses || [];
      const nextAddresses = existing.map((a) => ({
        ...a,
        isDefault: a.id === addressId,
      }));
      const nextDefault = nextAddresses.find((a) => a.isDefault) || nextAddresses[0] || null;
      const patch = {
        addresses: nextAddresses,
        defaultAddress: nextDefault,
        address: nextDefault ? nextDefault.fullText : '',
      };
      await updateDoc(doc(db, 'users', user.uid), patch);
      setProfile((prev) => (prev ? { ...prev, ...patch } : prev));
    },
    [profile, user]
  );

  const deleteCustomerAddress = useCallback(
    async (addressId: string) => {
      if (!user || !profile) throw new Error('Please log in first.');
      const existing = profile.addresses || [];
      const remaining = existing.filter((a) => a.id !== addressId);
      let nextAddresses = remaining;
      if (remaining.length > 0 && !remaining.some((a) => a.isDefault)) {
        nextAddresses = remaining.map((a, idx) => ({ ...a, isDefault: idx === 0 }));
      }
      const nextDefault = nextAddresses.find((a) => a.isDefault) || nextAddresses[0] || null;
      const patch = {
        addresses: nextAddresses,
        defaultAddress: nextDefault,
        address: nextDefault ? nextDefault.fullText : '',
      };
      await updateDoc(doc(db, 'users', user.uid), patch);
      setProfile((prev) => (prev ? { ...prev, ...patch } : prev));
    },
    [profile, user]
  );

  const changeUserPassword = useCallback(
    async (currentPassword: string, newPassword: string) => {
      if (!user || !user.email) throw new Error('Please log in first.');
      try {
        const cred = EmailAuthProvider.credential(user.email, currentPassword);
        await reauthenticateWithCredential(user, cred);
        await updatePassword(user, newPassword);
      } catch (err) {
        throw new Error(friendlyAuthError(err));
      }
    },
    [user]
  );

  const wishlist = profile ? profile.wishlist : localWishlist;

  const toggleWishlist = useCallback(
    async (productId: string) => {
      const current = profile ? profile.wishlist : localWishlist;
      const next = current.includes(productId)
        ? current.filter((x) => x !== productId)
        : [...current, productId];

      if (profile && user) {
        setProfile({ ...profile, wishlist: next });
        try {
          await updateDoc(doc(db, 'users', user.uid), { wishlist: next });
        } catch {
          // Non-blocking
        }
      } else {
        setLocalWishlist(next);
        try {
          localStorage.setItem('potre_maamor_wishlist', JSON.stringify(next));
        } catch {
          // ignore
        }
      }
    },
    [localWishlist, profile, user]
  );

  const refreshProfile = useCallback(async () => {
    if (!user) return;
    const loaded = await loadUserProfile(user.uid);
    if (loaded) setProfile(loaded);
  }, [loadUserProfile, user]);

  const isAdmin = profile?.role === 'admin';
  const isStaff = profile?.role === 'staff' && profile?.active !== false;
  const isCustomer = profile?.role === 'customer';
  const hasPortalAccess = isAdmin || isStaff;

  const canAccess = useCallback(
    (permission: StaffPermissionKey): boolean => {
      if (!profile) return false;
      if (profile.role === 'admin') return true;
      if (profile.role === 'staff' && profile.active !== false) {
        return Boolean(profile.permissions?.[permission]);
      }
      return false;
    },
    [profile]
  );

  return (
    <AuthContext.Provider
      value={{
        user,
        profile,
        loading,
        isAdmin,
        isStaff,
        isCustomer,
        hasPortalAccess,
        canAccess,
        authModalOpen,
        authModalTab,
        pendingRedirect,
        openAuthModal,
        closeAuthModal,
        login,
        loginWithGoogle,
        signup,
        resetPassword,
        logout,
        updateAccountDetails,
        saveCustomerAddress,
        setDefaultCustomerAddress,
        deleteCustomerAddress,
        changeUserPassword,
        wishlist,
        toggleWishlist,
        refreshProfile,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}


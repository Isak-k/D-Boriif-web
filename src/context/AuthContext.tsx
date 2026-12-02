import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import type { User } from 'firebase/auth';
import {
  checkAdminStatus,
  NO_ADMIN_STATUS,
  refreshIdToken,
  signIn as authSignIn,
  signOut as authSignOut,
  subscribeToAuth,
  type AdminStatus,
} from '@/services/authService';
import { firebaseConfigured } from '@/config/env';

interface AuthContextValue {
  /** The signed-in Firebase user (even if not an administrator). */
  user: User | null;
  /** Authoritative administrator status, verified against Firebase. */
  admin: AdminStatus;
  /** True until the initial auth state + admin check resolve. */
  initializing: boolean;
  signIn: (email: string, password: string) => Promise<void>;
  signOut: () => Promise<void>;
  /** Re-run the authoritative admin check (e.g. after a rule change). */
  recheck: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [admin, setAdmin] = useState<AdminStatus>(NO_ADMIN_STATUS);
  const [initializing, setInitializing] = useState(true);
  const checkIdRef = useRef(0);

  const runAdminCheck = useCallback(async (nextUser: User | null) => {
    const checkId = ++checkIdRef.current;
    if (!nextUser) {
      setAdmin(NO_ADMIN_STATUS);
      return;
    }
    const status = await checkAdminStatus(nextUser);
    // Ignore stale checks if the user changed while this was in flight.
    if (checkId === checkIdRef.current) {
      setAdmin(status);
    }
  }, []);

  useEffect(() => {
    const unsubscribe = subscribeToAuth((nextUser) => {
      setUser(nextUser);
      void runAdminCheck(nextUser).finally(() => setInitializing(false));
    });
    return unsubscribe;
  }, [runAdminCheck]);

  const signIn = useCallback(
    async (email: string, password: string) => {
      const signedIn = await authSignIn(email, password);
      // Privileged writes need a fresh token; also useful for the super-admin.
      await refreshIdToken(signedIn);
      setUser(signedIn);
      await runAdminCheck(signedIn);
    },
    [runAdminCheck],
  );

  const signOut = useCallback(async () => {
    await authSignOut();
    setUser(null);
    setAdmin(NO_ADMIN_STATUS);
  }, []);

  const recheck = useCallback(async () => {
    await runAdminCheck(user);
  }, [runAdminCheck, user]);

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      admin,
      initializing: initializing || !firebaseConfigured,
      signIn,
      signOut,
      recheck,
    }),
    [user, admin, initializing, signIn, signOut, recheck],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return ctx;
}

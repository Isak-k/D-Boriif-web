import {
  signInWithEmailAndPassword,
  signOut as firebaseSignOut,
  onAuthStateChanged,
  type User,
} from 'firebase/auth';
import { doc, getDoc } from 'firebase/firestore';
import { auth, db } from '@/config/firebase';
import { superAdminEmail } from '@/config/env';

/**
 * Administrator authentication + authorization.
 *
 * The authorization decision here MIRRORS `firestore.rules` `isAdmin()`
 * exactly, and is always verified against Firebase - never against browser
 * state:
 *
 *   isAdmin() = isSignedIn() &&
 *               ( (email_verified == true && email == SUPER_ADMIN)
 *                 || ( admins/{uid}.isAdmin == true && admins/{uid}.uid == uid ) )
 *
 * Even if a user tampered with local state, every Firestore write is still
 * enforced server-side by the same rules.
 */

export interface AdminStatus {
  /** Authoritative: may this signed-in user use the dashboard? */
  isAdmin: boolean;
  /** Verified super administrator (hardcoded email + verified). */
  isSuperAdmin: boolean;
  /** A live `admins/{uid}` document grants access. */
  hasAdminDocument: boolean;
}

export const NO_ADMIN_STATUS: AdminStatus = {
  isAdmin: false,
  isSuperAdmin: false,
  hasAdminDocument: false,
};

export function isSuperAdminEmail(email: string | null | undefined, verified: boolean): boolean {
  return Boolean(verified && email && email.trim().toLowerCase() === superAdminEmail);
}

/** Sign in with Firebase email/password. Throws on failure. */
export async function signIn(email: string, password: string): Promise<User> {
  if (!auth) {
    throw new Error('Firebase is not configured.');
  }
  const credential = await signInWithEmailAndPassword(auth, email.trim(), password);
  return credential.user;
}

/** Sign out securely (clears the persisted Firebase session). */
export async function signOut(): Promise<void> {
  if (!auth) return;
  await firebaseSignOut(auth);
}

/** Subscribe to Firebase auth state changes. */
export function subscribeToAuth(callback: (user: User | null) => void): () => void {
  if (!auth) {
    callback(null);
    return () => undefined;
  }
  return onAuthStateChanged(auth, callback);
}

/**
 * Verify administrator authorization against Firebase for the given user.
 * Reads the live `admins/{uid}` document - the same source the security rules
 * use. A denied read (no rules access) safely returns "not an admin".
 */
export async function checkAdminStatus(user: User): Promise<AdminStatus> {
  const verified = user.emailVerified === true;
  const isSuperAdmin = isSuperAdminEmail(user.email, verified);

  let hasAdminDocument = false;
  if (db) {
    try {
      const snap = await getDoc(doc(db, 'admins', user.uid));
      if (snap.exists()) {
        const data = snap.data();
        hasAdminDocument = data?.isAdmin === true && data?.uid === user.uid;
      }
    } catch {
      // A failed/denied read must never be treated as authorization.
      hasAdminDocument = false;
    }
  }

  return {
    isAdmin: isSuperAdmin || hasAdminDocument,
    isSuperAdmin,
    hasAdminDocument,
  };
}

/** Force-refresh the ID token (used before privileged writes). */
export async function refreshIdToken(user: User): Promise<void> {
  try {
    await user.reload();
    await (auth?.currentUser ?? user).getIdToken(true);
  } catch {
    // Non-fatal: the existing token remains valid until it expires.
  }
}

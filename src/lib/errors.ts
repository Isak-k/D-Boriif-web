import { FirebaseError } from 'firebase/app';

/**
 * Turn an unknown thrown value into a clear, non-leaky, user-facing message.
 * Firebase error codes are mapped to plain English; anything else falls back to
 * the raw message (or a generic string).
 */
export function describeError(error: unknown): string {
  if (error instanceof FirebaseError) {
    return firebaseErrorMessages[error.code] ?? `Request failed (${error.code}).`;
  }
  if (error instanceof Error) {
    return error.message;
  }
  if (typeof error === 'string') {
    return error;
  }
  return 'Something went wrong. Please try again.';
}

const firebaseErrorMessages: Record<string, string> = {
  // Auth
  'auth/invalid-email': 'That email address is not valid.',
  'auth/user-disabled': 'This account has been disabled.',
  'auth/user-not-found': 'No account exists for this email.',
  'auth/wrong-password': 'Incorrect email or password.',
  'auth/invalid-credential': 'Incorrect email or password.',
  'auth/invalid-login-credentials': 'Incorrect email or password.',
  'auth/too-many-requests': 'Too many attempts. Please wait and try again.',
  'auth/network-request-failed': 'Network error. Check your connection.',
  'auth/missing-password': 'Please enter your password.',
  // Firestore
  'permission-denied': 'You do not have permission to perform this action.',
  'unavailable': 'Cannot reach Firebase right now. Check your connection.',
  'failed-precondition': 'The request could not be completed. Please retry.',
  'not-found': 'The requested item no longer exists.',
  'already-exists': 'That item already exists.',
  'resource-exhausted': 'Firebase is busy. Please try again shortly.',
  'unauthenticated': 'Your session expired. Please sign in again.',
};

/** True when a Firestore write was rejected by security rules. */
export function isPermissionDenied(error: unknown): boolean {
  return error instanceof FirebaseError && error.code === 'permission-denied';
}

import { doc, getDoc, setDoc, Timestamp } from 'firebase/firestore';
import { db } from '@/config/firebase';
import { appName as defaultAppName } from '@/config/env';
import type { AppSettings } from '@/types';

/**
 * App Settings - WEB ONLY.
 *
 * Documented Firestore structure (single document):
 *
 *   settings/app
 *     appName:      string      (display name, "Boriif Tech")
 *     playStoreUrl: string      (valid HTTPS Google Play app URL)
 *     updatedAt:    Timestamp
 *     updatedBy:    string      (administrator uid)
 *
 * IMPORTANT: The project's current `firestore.rules` do NOT define a
 * `settings` collection, so these reads/writes are DENIED until an
 * administrator-only rule is added. See the README / final report for the
 * exact rule change to approve. This is intentionally NOT deployed by the
 * dashboard.
 *
 * The Android app neither reads nor writes this document; it exists purely for
 * the website's Play Store link management.
 */

export const SETTINGS_COLLECTION = 'settings';
export const SETTINGS_DOC_ID = 'app';

export function settingsDocRef() {
  if (!db) return null;
  return doc(db, SETTINGS_COLLECTION, SETTINGS_DOC_ID);
}

/** Read the saved settings, or null when the document does not exist yet. */
export async function fetchAppSettings(): Promise<AppSettings | null> {
  const ref = settingsDocRef();
  if (!ref) throw new Error('Firestore is not available.');
  const snap = await getDoc(ref);
  if (!snap.exists()) return null;
  const data = snap.data();
  return {
    appName: typeof data.appName === 'string' ? data.appName : defaultAppName,
    playStoreUrl: typeof data.playStoreUrl === 'string' ? data.playStoreUrl : '',
    updatedAt: data.updatedAt instanceof Timestamp ? data.updatedAt : null,
    updatedBy: typeof data.updatedBy === 'string' ? data.updatedBy : null,
  };
}

/** Save the Play Store URL (and app name). Merge write. */
export async function saveAppSettings(params: {
  playStoreUrl: string;
  updatedBy: string;
}): Promise<void> {
  const ref = settingsDocRef();
  if (!ref) throw new Error('Firestore is not available.');
  await setDoc(
    ref,
    {
      appName: defaultAppName,
      playStoreUrl: params.playStoreUrl.trim(),
      updatedAt: Timestamp.now(),
      updatedBy: params.updatedBy,
    },
    { merge: true },
  );
}

import { initializeApp, type FirebaseApp } from 'firebase/app';
import { getAuth, type Auth } from 'firebase/auth';
import {
  getFirestore,
  type Firestore,
  initializeFirestore,
  persistentLocalCache,
  persistentMultipleTabManager,
} from 'firebase/firestore';
import { firebaseConfig, firebaseConfigured } from './env';

/**
 * Firebase bootstrap for the `borif-tech` project - the SAME project the
 * Boriif Tech Android app uses. There is no second database: every read/write
 * here targets the existing Firestore data.
 */

let app: FirebaseApp | null = null;
let auth: Auth | null = null;
let db: Firestore | null = null;

if (firebaseConfigured) {
  app = initializeApp(firebaseConfig);
  auth = getAuth(app);

  // Offline-friendly, multi-tab-safe cache. Firestore web persistence keeps a
  // local cache and lets the dashboard keep working on flaky connections.
  try {
    db = initializeFirestore(app, {
      localCache: persistentLocalCache({
        tabManager: persistentMultipleTabManager(),
      }),
    });
  } catch {
    // Fall back to the default in-memory cache if IndexedDB is unavailable
    // (private browsing, disabled storage, etc.).
    db = getFirestore(app);
  }
}

export { app, auth, db };

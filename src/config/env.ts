/**
 * Environment configuration.
 *
 * All values come from Vite env variables (see `.env.example`). Firebase web
 * config and the Cloudinary *unsigned* preset are public by design; no secret
 * ever lives here. Optional values degrade gracefully so the UI can show a
 * clear "not configured" message instead of crashing.
 */

const rawEnv = import.meta.env;

function str(value: string | undefined): string {
  return (value ?? '').trim();
}

export const firebaseConfig = {
  apiKey: str(rawEnv.VITE_FIREBASE_API_KEY),
  authDomain: str(rawEnv.VITE_FIREBASE_AUTH_DOMAIN),
  projectId: str(rawEnv.VITE_FIREBASE_PROJECT_ID),
  storageBucket: str(rawEnv.VITE_FIREBASE_STORAGE_BUCKET),
  messagingSenderId: str(rawEnv.VITE_FIREBASE_MESSAGING_SENDER_ID),
  appId: str(rawEnv.VITE_FIREBASE_APP_ID),
};

export const cloudinaryConfig = {
  cloudName: str(rawEnv.VITE_CLOUDINARY_CLOUD_NAME),
  uploadPreset: str(rawEnv.VITE_CLOUDINARY_UPLOAD_PRESET),
  folder: str(rawEnv.VITE_CLOUDINARY_FOLDER) || 'app-discovery',
};

/**
 * Trusted backend (Cloudflare Worker) endpoint. The same Worker the Android
 * app uses for push announcements and secure Cloudinary image deletion.
 * Optional - it is NOT deployed yet, so secure image deletion is unavailable
 * until it is.
 */
export const notifyWorkerUrl = str(rawEnv.VITE_NOTIFY_WORKER_URL);

/** UI hint only - authorization is always re-verified against Firebase. */
export const superAdminEmail = (
  str(rawEnv.VITE_SUPER_ADMIN_EMAIL) || 'hisakkedi@gmail.com'
).toLowerCase();

export const firebaseConfigured = Boolean(
  firebaseConfig.apiKey && firebaseConfig.projectId && firebaseConfig.authDomain,
);

export const cloudinaryConfigured = Boolean(
  cloudinaryConfig.cloudName &&
    cloudinaryConfig.cloudName !== 'YOUR_CLOUD_NAME' &&
    cloudinaryConfig.uploadPreset,
);

export const workerConfigured = Boolean(notifyWorkerUrl);

/** Convenience flag for the App Settings page copy. */
export const appName = 'Boriif Tech';

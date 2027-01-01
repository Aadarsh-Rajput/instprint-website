// Firebase setup. Config comes from environment variables (see .env.example).
// This module stays light: the Firebase SDK is dynamically imported only
// when configured and first needed, so unconfigured/local-mode visits never
// download it. If the variables are missing, `isFirebaseConfigured` is
// false and the app runs in local mode (browser localStorage) instead of
// pretending to have a backend.
import { importWithRetry } from '../utils/chunkRecovery.js';

const config = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID,
};

export const isFirebaseConfigured = Boolean(config.apiKey && config.projectId);

let firebasePromise = null;

// Loads the SDK + Firestore handle once, on first real use. Cloud Storage
// is intentionally not loaded: it needs the paid Blaze plan, and InstPrint
// runs on the free Spark plan (small files ride inside Firestore orders).
export function loadFirebase() {
  if (!firebasePromise) {
    firebasePromise = (async () => {
      // Retry stale-chunk failures, but never auto-reload here: this can
      // run mid-order and a reload would lose the filled form.
      const opts = { allowReload: false };
      const [{ initializeApp }, firestore] = await Promise.all([
        importWithRetry(() => import('firebase/app'), 'firebase-app', opts),
        importWithRetry(() => import('firebase/firestore'), 'firebase-firestore', opts),
      ]);
      const app = initializeApp(config);
      return { app, db: firestore.getFirestore(app), firestore };
    })().catch((error) => {
      // Do not cache a rejection forever: the next attempt (e.g. after
      // the deployment finishes propagating) should try loading again.
      firebasePromise = null;
      throw error;
    });
  }
  return firebasePromise;
}

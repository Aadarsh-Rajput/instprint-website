// Firebase setup. Config comes from environment variables (see .env.example).
// If the variables are missing, `isFirebaseConfigured` is false and the app
// runs in local mode (browser localStorage) instead of pretending to have a
// backend. Add the variables and the same code talks to Firestore/Storage.
import { initializeApp } from 'firebase/app';
import { getFirestore } from 'firebase/firestore';
import { getStorage } from 'firebase/storage';

const config = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID,
};

export const isFirebaseConfigured = Boolean(config.apiKey && config.projectId);

let db = null;
let storage = null;
if (isFirebaseConfigured) {
  const app = initializeApp(config);
  db = getFirestore(app);
  storage = getStorage(app);
}

export { db, storage };

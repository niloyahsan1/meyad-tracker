import { getApp, getApps, initializeApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';

function readEnv(value) {
  return typeof value === 'string' ? value.trim() : '';
}

const rawEnv = {
  VITE_FIREBASE_API_KEY: readEnv(import.meta.env.VITE_FIREBASE_API_KEY),
  VITE_FIREBASE_AUTH_DOMAIN: readEnv(import.meta.env.VITE_FIREBASE_AUTH_DOMAIN),
  VITE_FIREBASE_PROJECT_ID: readEnv(import.meta.env.VITE_FIREBASE_PROJECT_ID),
  VITE_FIREBASE_STORAGE_BUCKET: readEnv(import.meta.env.VITE_FIREBASE_STORAGE_BUCKET),
  VITE_FIREBASE_MESSAGING_SENDER_ID: readEnv(
    import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID
  ),
  VITE_FIREBASE_APP_ID: readEnv(import.meta.env.VITE_FIREBASE_APP_ID),
  VITE_FIREBASE_MEASUREMENT_ID: readEnv(import.meta.env.VITE_FIREBASE_MEASUREMENT_ID),
};

const firebaseConfig = {
  apiKey: rawEnv.VITE_FIREBASE_API_KEY,
  authDomain: rawEnv.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: rawEnv.VITE_FIREBASE_PROJECT_ID,
  storageBucket: rawEnv.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: rawEnv.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: rawEnv.VITE_FIREBASE_APP_ID,
  ...(rawEnv.VITE_FIREBASE_MEASUREMENT_ID
    ? { measurementId: rawEnv.VITE_FIREBASE_MEASUREMENT_ID }
    : {}),
};

const REQUIRED_ENV_KEYS = [
  'VITE_FIREBASE_API_KEY',
  'VITE_FIREBASE_AUTH_DOMAIN',
  'VITE_FIREBASE_PROJECT_ID',
  'VITE_FIREBASE_STORAGE_BUCKET',
  'VITE_FIREBASE_MESSAGING_SENDER_ID',
  'VITE_FIREBASE_APP_ID',
];

export const missingFirebaseEnvVars = REQUIRED_ENV_KEYS.filter(
  (key) => !rawEnv[key]
);

export const isFirebaseConfigured = missingFirebaseEnvVars.length === 0;

let app = null;
let auth = null;
let db = null;

if (isFirebaseConfigured) {
  app = getApps().length > 0 ? getApp() : initializeApp(firebaseConfig);
  auth = getAuth(app);
  db = getFirestore(app);
}

export { app, auth, db };
export default app;

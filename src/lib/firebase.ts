import { initializeApp } from 'firebase/app';
import { connectAuthEmulator, getAuth, GoogleAuthProvider } from 'firebase/auth';
import {
  connectFirestoreEmulator,
  doc,
  Firestore,
  getDocFromServer,
  getFirestore,
  initializeFirestore,
} from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';

const isLocalhost =
  typeof window !== 'undefined' &&
  (window.location.hostname === '127.0.0.1' || window.location.hostname === 'localhost');
const useEmulators =
  import.meta.env.VITE_USE_FIREBASE_EMULATORS === 'true' && isLocalhost;

const app = initializeApp(
  useEmulators
    ? {
        apiKey: 'demo-vietsource-emulator-key',
        authDomain: 'demo-vietsource-test.firebaseapp.com',
        projectId: 'demo-vietsource-test',
        appId: '1:000000000000:web:demo',
      }
    : firebaseConfig,
);

function createFirestoreInstance(): Firestore {
  const dbId = useEmulators ? undefined : firebaseConfig.firestoreDatabaseId;
  try {
    // Force HTTP long-polling to avoid 10-second WebChannel streaming timeouts
    // behind corporate proxies, iframes, and ISP firewalls while targeting the
    // explicitly provisioned named Firestore database in production.
    return initializeFirestore(
      app,
      {
        experimentalForceLongPolling: true,
        ignoreUndefinedProperties: true,
      },
      dbId,
    );
  } catch {
    return dbId ? getFirestore(app, dbId) : getFirestore(app);
  }
}

export const db = createFirestoreInstance();
export const auth = getAuth(app);
export const googleProvider = new GoogleAuthProvider();

if (useEmulators) {
  connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true });
  connectFirestoreEmulator(db, '127.0.0.1', 8080);
}

export const BOOTSTRAPPED_ADMIN_EMAIL = 'taminhnghia.com@gmail.com';

async function testConnection() {
  if (useEmulators) return;
  const explicitProvider = (import.meta.env.VITE_DATA_PROVIDER || '').trim().toLowerCase();
  const hasSupabase =
    Boolean(import.meta.env.VITE_SUPABASE_URL) &&
    Boolean(import.meta.env.VITE_SUPABASE_ANON_KEY || import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY);
  // Skip Firestore probe when Supabase is active (Firebase kept strictly for rollback)
  if (explicitProvider === 'supabase' || (explicitProvider !== 'firebase' && hasSupabase)) {
    return;
  }
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.warn('Firestore connection check: client is currently offline.');
    }
  }
}

testConnection();

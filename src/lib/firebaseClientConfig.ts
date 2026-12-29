import type { FirebaseOptions } from 'firebase/app';
import { isConfiguredValue } from './configContract.ts';

export const PRODUCTION_FIREBASE_ENV_KEYS = [
  'VITE_FIREBASE_API_KEY',
  'VITE_FIREBASE_AUTH_DOMAIN',
  'VITE_FIREBASE_PROJECT_ID',
  'VITE_FIREBASE_APP_ID',
  'VITE_FIREBASE_MESSAGING_SENDER_ID',
  'VITE_FIREBASE_FIRESTORE_DB_ID',
] as const;

type PublicEnv = Readonly<Record<string, unknown>>;
type LegacyConfig = FirebaseOptions & { firestoreDatabaseId?: string };

export type FirebaseClientConfig = {
  source: 'emulator' | 'legacy-demo' | 'production';
  options: FirebaseOptions;
  databaseId: string | undefined;
};

/** Use the configured project as a unit; never mix credentials or databases. */
function read(env: PublicEnv, key: string): string {
  const value = env[key];
  return typeof value === 'string' ? value.trim() : '';
}

/**
 * Production requires an explicit, complete replacement; AIS is demo-only.
 * Error messages identify variable names, not their values.
 */
export function resolveFirebaseClientConfig(
  env: PublicEnv,
  legacy: LegacyConfig,
  useEmulators = false,
  deploymentEnvironment?: string,
): FirebaseClientConfig {
  const source = read(env, 'VITE_FIREBASE_CONFIG_MODE') || 'legacy-demo';
  const appEnv = read(env, 'VITE_APP_ENV').toLowerCase();
  const live = appEnv === 'production' || appEnv === 'live';
  if (source !== 'legacy-demo' && source !== 'production') {
    throw new Error('Invalid VITE_FIREBASE_CONFIG_MODE; use legacy-demo or production.');
  }
  if (live !== (source === 'production')) {
    throw new Error('Production requires VITE_APP_ENV=production and VITE_FIREBASE_CONFIG_MODE=production together.');
  }
  if (live) {
    if (useEmulators || read(env, 'VITE_USE_FIREBASE_EMULATORS') === 'true') {
      throw new Error('Production Firebase cannot use VITE_USE_FIREBASE_EMULATORS.');
    }
    if (deploymentEnvironment === 'preview') {
      throw new Error('Production Firebase configuration is not allowed on Vercel Preview.');
    }
    const missing = PRODUCTION_FIREBASE_ENV_KEYS.filter((key) => !isConfiguredValue(read(env, key)));
    if (missing.length) {
      throw new Error('Missing production Firebase configuration: ' + missing.join(', '));
    }

    const projectId = read(env, 'VITE_FIREBASE_PROJECT_ID');
    const authDomain = read(env, 'VITE_FIREBASE_AUTH_DOMAIN');
    const appId = read(env, 'VITE_FIREBASE_APP_ID');
    const messagingSenderId = read(env, 'VITE_FIREBASE_MESSAGING_SENDER_ID');
    const databaseId = read(env, 'VITE_FIREBASE_FIRESTORE_DB_ID');
    const storageBucket = read(env, 'VITE_FIREBASE_STORAGE_BUCKET');
    const measurementId = read(env, 'VITE_FIREBASE_MEASUREMENT_ID');

    if (projectId === legacy.projectId) {
      throw new Error('VITE_FIREBASE_PROJECT_ID must identify a separate production project, not the legacy AIS demo.');
    }
    // Use the project's canonical Firebase Auth domain, not a custom auth proxy.
    if (authDomain !== projectId + '.firebaseapp.com') {
      throw new Error('VITE_FIREBASE_AUTH_DOMAIN must match the production Firebase project.');
    }
    if (!/^\d+$/.test(messagingSenderId) || !appId.startsWith('1:' + messagingSenderId + ':web:')) {
      throw new Error('VITE_FIREBASE_APP_ID and VITE_FIREBASE_MESSAGING_SENDER_ID must match.');
    }
    if (storageBucket && storageBucket !== projectId + '.firebasestorage.app' && storageBucket !== projectId + '.appspot.com') {
      throw new Error('VITE_FIREBASE_STORAGE_BUCKET must belong to the production Firebase project.');
    }
    if (databaseId !== '(default)' && !/^[a-z0-9-]+$/.test(databaseId)) {
      throw new Error('Invalid VITE_FIREBASE_FIRESTORE_DB_ID.');
    }

    return {
      source: 'production',
      options: {
        apiKey: read(env, 'VITE_FIREBASE_API_KEY'),
        authDomain,
        projectId,
        appId,
        messagingSenderId,
        ...(storageBucket ? { storageBucket } : {}),
        ...(measurementId ? { measurementId } : {}),
      },
      databaseId: databaseId === '(default)' ? undefined : databaseId,
    };
  }

  if (useEmulators) {
    return {
      source: 'emulator',
      options: {
        apiKey: 'demo-vietsource-emulator-key',
        authDomain: 'demo-vietsource-test.firebaseapp.com',
        projectId: 'demo-vietsource-test',
        appId: '1:000000000000:web:demo',
      },
      databaseId: undefined,
    };
  }
  const { firestoreDatabaseId, ...options } = legacy;
  return { source: 'legacy-demo', options, databaseId: firestoreDatabaseId };
}

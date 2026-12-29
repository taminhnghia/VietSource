import { describe, expect, it } from 'bun:test';
import { resolveFirebaseClientConfig } from '../../src/lib/firebaseClientConfig';

const legacy = {
  apiKey: 'legacy-web-key-fixture',
  authDomain: 'legacy-demo.firebaseapp.com',
  projectId: 'legacy-demo',
  appId: '1:100:web:legacy',
  firestoreDatabaseId: 'ais-named-db',
};
const production = {
  VITE_APP_ENV: 'production',
  VITE_FIREBASE_CONFIG_MODE: 'production',
  VITE_FIREBASE_API_KEY: 'production-web-key-fixture',
  VITE_FIREBASE_AUTH_DOMAIN: 'separate-production.firebaseapp.com',
  VITE_FIREBASE_PROJECT_ID: 'separate-production',
  VITE_FIREBASE_APP_ID: '1:200:web:production',
  VITE_FIREBASE_MESSAGING_SENDER_ID: '200',
  VITE_FIREBASE_FIRESTORE_DB_ID: '(default)',
  VITE_FIREBASE_STORAGE_BUCKET: 'separate-production.firebasestorage.app',
};

describe('Firebase project selection for One-Time Setup', () => {
  it('preserves the legacy demo named database without mixing env overrides', () => {
    const selection = resolveFirebaseClientConfig({}, legacy);
    expect(selection.source).toBe('legacy-demo');
    expect(selection.options.projectId).toBe('legacy-demo');
    expect(selection.databaseId).toBe('ais-named-db');
  });
  it('uses only the isolated emulator project for local test sessions', () => {
    const selection = resolveFirebaseClientConfig({}, legacy, true);
    expect(selection.source).toBe('emulator');
    expect(selection.options.projectId).toBe('demo-vietsource-test');
    expect(selection.databaseId).toBeUndefined();
  });
  it('uses the complete new project with the default database', () => {
    const selection = resolveFirebaseClientConfig(production, legacy);
    expect(selection.source).toBe('production');
    expect(selection.options.projectId).toBe('separate-production');
    expect(selection.options.apiKey).toBe(production.VITE_FIREBASE_API_KEY);
    expect(selection.options.authDomain).toBe(production.VITE_FIREBASE_AUTH_DOMAIN);
    expect(selection.databaseId).toBeUndefined();
    expect(selection.options).not.toHaveProperty('firestoreDatabaseId');
  });
  it('preserves an explicitly configured named production database', () => {
    expect(resolveFirebaseClientConfig({
      ...production, VITE_FIREBASE_FIRESTORE_DB_ID: 'production-db',
    }, legacy).databaseId).toBe('production-db');
  });
  it('fails closed when either production switch or any required field is missing', () => {
    expect(() => resolveFirebaseClientConfig({ VITE_APP_ENV: 'production' }, legacy)).toThrow('VITE_FIREBASE_CONFIG_MODE');
    expect(() => resolveFirebaseClientConfig({ ...production, VITE_APP_ENV: 'demo' }, legacy)).toThrow('VITE_APP_ENV');
    for (const key of ['VITE_FIREBASE_API_KEY', 'VITE_FIREBASE_APP_ID', 'VITE_FIREBASE_FIRESTORE_DB_ID']) {
      expect(() => resolveFirebaseClientConfig({ ...production, [key]: '' }, legacy)).toThrow(key);
    }
  });
  it('rejects inconsistent project fields and the old AIS project', () => {
    expect(() => resolveFirebaseClientConfig({ ...production, VITE_FIREBASE_PROJECT_ID: legacy.projectId }, legacy)).toThrow('separate production project');
    expect(() => resolveFirebaseClientConfig({ ...production, VITE_FIREBASE_AUTH_DOMAIN: legacy.authDomain }, legacy)).toThrow('VITE_FIREBASE_AUTH_DOMAIN');
    expect(() => resolveFirebaseClientConfig({ ...production, VITE_FIREBASE_MESSAGING_SENDER_ID: '999' }, legacy)).toThrow('VITE_FIREBASE_APP_ID');
    expect(() => resolveFirebaseClientConfig({ ...production, VITE_FIREBASE_STORAGE_BUCKET: 'other.firebasestorage.app' }, legacy)).toThrow('VITE_FIREBASE_STORAGE_BUCKET');
  });
  it('cannot connect production Firebase to preview or emulators', () => {
    expect(() => resolveFirebaseClientConfig(production, legacy, false, 'preview')).toThrow('Vercel Preview');
    expect(() => resolveFirebaseClientConfig(production, legacy, true)).toThrow('VITE_USE_FIREBASE_EMULATORS');
  });
});

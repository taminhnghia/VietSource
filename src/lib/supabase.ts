/**
 * VietSource Global — Supabase Client Singleton (Auth + PostgreSQL + Realtime + Storage)
 * Target: Supabase Free Tier · Singapore (ap-southeast-1)
 *
 * Firebase remains intact in src/lib/firebase.ts solely for rollback
 * (VITE_DATA_PROVIDER=firebase).
 */
import { createClient, type SupabaseClient, type User as SupabaseUser } from '@supabase/supabase-js';
import {
  BOOTSTRAPPED_ADMIN_EMAIL,
  resolveDataProvider,
  resolveSupabaseClientConfig,
  type DataProviderKind,
  type RuntimeEnvironment,
} from './supabaseClientConfig';

export { BOOTSTRAPPED_ADMIN_EMAIL };

const viteEnv = (import.meta.env ?? {}) as Readonly<Record<string, string | undefined>>;

export const SUPABASE_CONFIG = resolveSupabaseClientConfig(viteEnv);
export const ACTIVE_APP_ENV: RuntimeEnvironment = SUPABASE_CONFIG.appEnv;
export const ACTIVE_DATA_PROVIDER: DataProviderKind = resolveDataProvider(viteEnv);

export function isSupabaseConfigured(): boolean {
  return SUPABASE_CONFIG.configured;
}

export function isUsingSupabase(): boolean {
  return ACTIVE_DATA_PROVIDER === 'supabase' && SUPABASE_CONFIG.configured;
}

let cachedClient: SupabaseClient | null = null;

export function getSupabaseClient(): SupabaseClient | null {
  if (!SUPABASE_CONFIG.configured) return null;
  if (cachedClient) return cachedClient;

  cachedClient = createClient(SUPABASE_CONFIG.url, SUPABASE_CONFIG.anonKey, {
    auth: {
      flowType: 'pkce',
      autoRefreshToken: true,
      persistSession: true,
      detectSessionInUrl: true,
    },
    realtime: {
      params: { eventsPerSecond: 10 },
    },
  });
  return cachedClient;
}

export const supabase = getSupabaseClient();

/**
 * Unified user shape compatible with existing VietSource components.
 */
export interface AppUser {
  uid: string;
  email: string | null;
  displayName: string | null;
  photoURL: string | null;
  emailVerified: boolean;
  provider?: 'supabase' | 'firebase';
}

let activeSessionUid: string | null = null;

export function setActiveSessionUid(uid: string | null): void {
  activeSessionUid = uid;
}

export function getActiveSessionUid(): string | null {
  return activeSessionUid;
}

export function mapSupabaseUser(user: SupabaseUser | null): AppUser | null {
  if (!user) return null;
  const meta = (user.user_metadata || {}) as Record<string, unknown>;
  const displayName =
    (typeof meta.full_name === 'string' && meta.full_name) ||
    (typeof meta.name === 'string' && meta.name) ||
    (user.email ? user.email.split('@')[0] : 'Global Trade Member');
  const photoURL =
    (typeof meta.avatar_url === 'string' && meta.avatar_url) ||
    (typeof meta.picture === 'string' && meta.picture) ||
    null;

  return {
    uid: user.id,
    email: user.email ?? null,
    displayName,
    photoURL,
    emailVerified: Boolean(user.email_confirmed_at || meta.email_verified === true),
    provider: 'supabase',
  };
}

/**
 * Canonical Storage bucket names matching SQL migration.
 */
export const SUPABASE_BUCKETS = {
  PUBLIC_CATALOG: 'public-catalog',
  TRADE_DOCUMENTS: 'trade-documents',
  COMPLIANCE_VAULT: 'compliance-vault',
} as const;

/**
 * VietSource Global — Supabase Client Configuration & Validation (SMP15)
 *
 * TIM Ecosystem Standard: GitHub + Vercel + Supabase (Free Tier · Singapore ap-southeast-1).
 * Firebase remains available strictly as an explicit rollback provider (VITE_DATA_PROVIDER=firebase).
 */

import { isConfiguredValue, type EnvRecord } from './configContract';

export type DataProviderKind = 'supabase' | 'firebase';
export type RuntimeEnvironment = 'demo' | 'production';

export const BOOTSTRAPPED_ADMIN_EMAIL = 'taminhnghia.com@gmail.com';
export const DEFAULT_SUPABASE_REGION = 'ap-southeast-1';

export interface SupabaseClientConfig {
  url: string;
  anonKey: string;
  region: string;
  appEnv: RuntimeEnvironment;
  configured: boolean;
  issues: string[];
}

/**
 * Decodes a JWT payload segment without verifying signatures (purely for rejecting
 * accidental service_role keys in browser bundles).
 */
function decodeJwtRole(token: string): string | null {
  try {
    const parts = token.split('.');
    if (parts.length !== 3) return null;
    const base64 = parts[1].replace(/-/g, '+').replace(/_/g, '/');
    const padded = base64 + '='.repeat((4 - (base64.length % 4)) % 4);
    const json =
      typeof atob === 'function'
        ? atob(padded)
        : Buffer.from(padded, 'base64').toString('utf8');
    const payload = JSON.parse(json) as { role?: unknown };
    return typeof payload.role === 'string' ? payload.role : null;
  } catch {
    return null;
  }
}

export function isValidSupabaseUrl(raw: string): boolean {
  if (!isConfiguredValue(raw)) return false;
  try {
    const parsed = new URL(raw.trim());
    if (parsed.protocol === 'https:') {
      return parsed.hostname.endsWith('.supabase.co') || parsed.hostname.endsWith('.supabase.in');
    }
    if (parsed.protocol === 'http:') {
      return parsed.hostname === '127.0.0.1' || parsed.hostname === 'localhost';
    }
    return false;
  } catch {
    return false;
  }
}

export function isBrowserSafeSupabaseKey(raw: string): { ok: boolean; reason?: string } {
  if (!isConfiguredValue(raw)) {
    return { ok: false, reason: 'missing_or_placeholder' };
  }
  const trimmed = raw.trim();
  // Block Supabase secret / service_role keys inside browser bundles
  if (trimmed.startsWith('sb_secret_')) {
    return { ok: false, reason: 'secret_key_forbidden_in_browser' };
  }
  const jwtRole = decodeJwtRole(trimmed);
  if (jwtRole === 'service_role') {
    return { ok: false, reason: 'service_role_forbidden_in_browser' };
  }
  if (trimmed.startsWith('sb_publishable_') || jwtRole === 'anon' || trimmed.length >= 24) {
    return { ok: true };
  }
  return { ok: false, reason: 'invalid_key_format' };
}

export function resolveSupabaseClientConfig(env: EnvRecord): SupabaseClientConfig {
  const rawUrl = (env.VITE_SUPABASE_URL || env.SUPABASE_URL || '').trim();
  const rawKey = (env.VITE_SUPABASE_ANON_KEY || env.VITE_SUPABASE_PUBLISHABLE_KEY || '').trim();
  const region = (env.VITE_SUPABASE_REGION || env.SUPABASE_REGION || DEFAULT_SUPABASE_REGION).trim() || DEFAULT_SUPABASE_REGION;
  const appEnv: RuntimeEnvironment =
    (env.VITE_APP_ENV || env.APP_RUNTIME_MODE || '').trim().toLowerCase() === 'production'
      ? 'production'
      : 'demo';

  const issues: string[] = [];
  if (!isConfiguredValue(rawUrl)) {
    issues.push('VITE_SUPABASE_URL is missing or placeholder.');
  } else if (!isValidSupabaseUrl(rawUrl)) {
    issues.push('VITE_SUPABASE_URL must be an https://*.supabase.co URL (or localhost for local CLI).');
  }

  const keyCheck = isBrowserSafeSupabaseKey(rawKey);
  if (!keyCheck.ok) {
    issues.push(
      keyCheck.reason === 'service_role_forbidden_in_browser' ||
        keyCheck.reason === 'secret_key_forbidden_in_browser'
        ? 'Private Supabase service_role/secret key MUST NOT be exposed in VITE_* browser variables.'
        : 'VITE_SUPABASE_ANON_KEY is missing, placeholder, or malformed.',
    );
  }

  const configured = issues.length === 0;
  return {
    url: configured ? rawUrl : '',
    anonKey: configured ? rawKey : '',
    region,
    appEnv,
    configured,
    issues,
  };
}

/**
 * Resolves the active database & auth provider.
 * - Defaults to 'supabase' when Supabase URL + browser-safe anon key are configured.
 * - Allows explicit zero-data-loss rollback via VITE_DATA_PROVIDER=firebase.
 */
export function resolveDataProvider(env: EnvRecord): DataProviderKind {
  const explicit = (env.VITE_DATA_PROVIDER || '').trim().toLowerCase();
  if (explicit === 'firebase') return 'firebase';
  if (explicit === 'supabase') return 'supabase';
  const sb = resolveSupabaseClientConfig(env);
  return sb.configured ? 'supabase' : 'firebase';
}

/**
 * Authoritative client-side admin UI guard.
 * Never trusts mutable profile.role alone — requires verified bootstrap email
 * OR an explicit server-backed grant from public.admins / Firestore /admins.
 */
export function computeVerifiedIsAdmin(params: {
  email?: string | null;
  emailVerified?: boolean | null;
  hasServerAdminGrant: boolean;
}): boolean {
  const normalizedEmail = (params.email || '').trim().toLowerCase();
  const isVerifiedBootstrap =
    Boolean(params.emailVerified) && normalizedEmail === BOOTSTRAPPED_ADMIN_EMAIL;
  return isVerifiedBootstrap || Boolean(params.hasServerAdminGrant);
}

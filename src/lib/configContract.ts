/**
 * VietSource Global — Canonical Configuration Contract (SMP13 Phase 04)
 *
 * Single typed source of truth shared by serverless API routes (/api/*),
 * backend handlers (/server/*), frontend service adapters (/src/lib/serviceAdapters.ts),
 * and automated unit tests.
 *
 * TIM TECH DEVELOPMENT STANDARD V1.0:
 * - Zero secrets stored in source code.
 * - Placeholder values (empty, whitespace, MY_*, *PLACEHOLDER*, YOUR_*, CHANGE_ME)
 *   are strictly rejected as unconfigured.
 * - Commercial activation locks are server-side only (never controlled solely by VITE_* flags).
 * - Backward-compatible aliases keep older deployments working while surfacing deprecation notices.
 */

export const APP_VERSION = '4.8.0';
export const APP_RELEASE_DATE = '23/12/2026';
export const APP_RELEASE_CANDIDATE = 'v5.9.0-rc.1';
export const APP_CODENAME = 'Vietnam Global Sourcing & Trade Operating System (V5.9 RC1)';

export const ENV_ALIASES: Readonly<Record<string, readonly string[]>> = {
  AI_ALLOW_ANONYMOUS: ['AI_ALLOW_ANON'],
  AI_REQUIRE_VERIFIED_EMAIL: ['AI_REQUIRE_EMAIL_VERIFIED'],
  REAL_PAYMENTS_ENABLED: [],
  PAYOS_ENABLED: [],
  REAL_ESCROW_ENABLED: [],
  REAL_FACTORING_ENABLED: [],
  REAL_CREDIT_ENABLED: [],
  NEXO_ERP_LIVE_ENABLED: [],
  NEXO_ONE_LIVE_ENABLED: [],
  VINAOFFICE_LIVE_ENABLED: [],
  SOCIVI_LIVE_ENABLED: [],
  BIZBOX_LIVE_ENABLED: [],
  ROAR_COFFEE_LIVE_ENABLED: [],
  TIM_TECH_HUB_LIVE_ENABLED: [],
};

export const SERVER_COMMERCIAL_LOCK_FLAGS = [
  'AI_ENABLED',
  'REAL_PAYMENTS_ENABLED',
  'PAYOS_ENABLED',
  'REAL_ESCROW_ENABLED',
  'REAL_FACTORING_ENABLED',
  'REAL_CREDIT_ENABLED',
  'NEXO_ERP_LIVE_ENABLED',
  'NEXO_ONE_LIVE_ENABLED',
  'VINAOFFICE_LIVE_ENABLED',
  'SOCIVI_LIVE_ENABLED',
  'BIZBOX_LIVE_ENABLED',
  'ROAR_COFFEE_LIVE_ENABLED',
  'TIM_TECH_HUB_LIVE_ENABLED',
] as const;

export type ServerCommercialLockFlag = (typeof SERVER_COMMERCIAL_LOCK_FLAGS)[number];

export type AppRuntimeMode = 'demo' | 'production';

/**
 * Resolves strict runtime mode isolating Demo data from Production databases.
 * Defaults safely to 'demo' unless APP_RUNTIME_MODE='production' is explicitly set server-side.
 */
export function resolveRuntimeMode(env: EnvRecord): AppRuntimeMode {
  const raw = (env.APP_RUNTIME_MODE || '').trim().toLowerCase();
  return raw === 'production' ? 'production' : 'demo';
}

export type EnvRecord = Readonly<Record<string, string | undefined>>;

export interface ResolvedEnvValue {
  key: string;
  value: string | undefined;
  configured: boolean;
  usedAlias?: string;
}

const PLACEHOLDER_PATTERNS = [
  /^MY_[A-Z0-9_]+$/i,
  /^YOUR_[A-Z0-9_]+$/i,
  /^CHANGE_ME/i,
  /^TODO/i,
  /^REPLACE_WITH/i,
  /PLACEHOLDER/i,
  /^<[^>]+>$/,
];

/**
 * Returns true only when a configuration value is non-empty and not a known placeholder.
 */
export function isConfiguredValue(raw: string | undefined | null): boolean {
  if (typeof raw !== 'string') return false;
  const trimmed = raw.trim();
  if (trimmed.length === 0) return false;
  return !PLACEHOLDER_PATTERNS.some((re) => re.test(trimmed));
}

/**
 * Parses boolean strings strictly; invalid or missing inputs return the safe fallback.
 */
export function parseStrictBoolean(raw: unknown, fallback: boolean): boolean {
  if (typeof raw === 'boolean') return raw;
  if (typeof raw === 'string') {
    const normalized = raw.trim().toLowerCase();
    if (normalized === 'true' || normalized === '1' || normalized === 'yes' || normalized === 'on') {
      return true;
    }
    if (normalized === 'false' || normalized === '0' || normalized === 'no' || normalized === 'off') {
      return false;
    }
  }
  return fallback;
}

/**
 * Resolves a canonical environment variable with optional backward-compatible alias lookup.
 */
export function resolveCanonicalEnv(env: EnvRecord, canonicalKey: string): ResolvedEnvValue {
  const direct = env[canonicalKey];
  if (isConfiguredValue(direct)) {
    return { key: canonicalKey, value: direct!.trim(), configured: true };
  }
  const aliases = ENV_ALIASES[canonicalKey] ?? [];
  for (const alias of aliases) {
    const aliasVal = env[alias];
    if (isConfiguredValue(aliasVal)) {
      return {
        key: canonicalKey,
        value: aliasVal!.trim(),
        configured: true,
        usedAlias: alias,
      };
    }
  }
  return { key: canonicalKey, value: undefined, configured: false };
}

/**
 * Evaluates a server-side commercial lock flag.
 * Always defaults to false (fail-closed) when unset or invalid.
 */
export function isServerCommercialLockEnabled(
  env: EnvRecord,
  flag: ServerCommercialLockFlag | string,
): boolean {
  const resolved = resolveCanonicalEnv(env, flag);
  if (!resolved.configured) return false;
  return parseStrictBoolean(resolved.value, false);
}

/**
 * Redacts sensitive values for audit logs, health probes, and diagnostics.
 * Never returns a raw secret string.
 */
export function redactSecret(raw: string | undefined | null): string {
  if (typeof raw !== 'string' || raw.trim().length === 0) return '[EMPTY]';
  const trimmed = raw.trim();
  if (!isConfiguredValue(trimmed)) return '[PLACEHOLDER]';
  if (trimmed.length <= 8) return '[REDACTED]';
  return `${trimmed.slice(0, 2)}***${trimmed.slice(-2)}`;
}

/**
 * Redacts any URL/API-key/token-like patterns from diagnostic text before logging.
 */
export function redactDiagnosticText(message: string): string {
  return message
    .replace(/(sk|pk|rk|re|AIza|xoxb|ghp|gho|Bearer\s+)[A-Za-z0-9._-]{8,}/gi, '[REDACTED_TOKEN]')
    .replace(/(api[_-]?key|secret|token|password|dsn)\s*[:=]\s*[^\s,;]+/gi, '$1=[REDACTED]')
    .slice(0, 320);
}

export interface FormatValidationIssue {
  key: string;
  reason: string;
}

/**
 * Validates common structural formats for configured environment variables.
 * Only validates keys that are actually configured (missing optional keys are skipped).
 */
export function validateEnvFormat(key: string, value: string): FormatValidationIssue | null {
  const v = value.trim();
  if (!isConfiguredValue(v)) {
    return { key, reason: 'placeholder_or_empty' };
  }
  if (key.endsWith('_URL') || key === 'APP_URL' || key === 'SENTRY_DSN' || key === 'VITE_ANALYTICS_HOST') {
    try {
      const parsed = new URL(v);
      if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
        return { key, reason: 'must_use_http_or_https' };
      }
    } catch {
      return { key, reason: 'invalid_url' };
    }
  }
  if (key === 'EMAIL_FROM' || key === 'EMAIL_REPLY_TO') {
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(v.replace(/.*<([^>]+)>.*/, '$1').trim())) {
      return { key, reason: 'invalid_email' };
    }
  }
  if (
    key === 'AI_DAILY_LIMIT_PER_USER' ||
    key === 'STORAGE_MAX_UPLOAD_MB' ||
    key === 'BACKUP_RETENTION_DAYS'
  ) {
    const n = Number(v);
    if (!Number.isInteger(n) || n < 1 || n > 100_000) {
      return { key, reason: 'must_be_positive_integer' };
    }
  }
  return null;
}

export function buildCanonicalVersionPayload() {
  return {
    version: `v${APP_VERSION}`,
    semver: APP_VERSION,
    releaseDate: APP_RELEASE_DATE,
    codename: APP_CODENAME,
    releaseCandidate: APP_RELEASE_CANDIDATE,
  };
}

export function buildCanonicalHealthPayload(
  env: EnvRecord,
  options: { quotaStoreDistributed?: boolean; aiModelOverride?: string } = {},
) {
  const aiEnabledFlag = isServerCommercialLockEnabled(env, 'AI_ENABLED');
  const geminiKey = resolveCanonicalEnv(env, 'GEMINI_API_KEY');
  const allowAnonResolved = resolveCanonicalEnv(env, 'AI_ALLOW_ANONYMOUS');
  const requireVerifiedResolved = resolveCanonicalEnv(env, 'AI_REQUIRE_VERIFIED_EMAIL');
  const aiModelConfigured =
    options.aiModelOverride ??
    (resolveCanonicalEnv(env, 'AI_MODEL').value || 'gemini-helium');

  const deprecatedAliasesUsed: string[] = [];
  if (allowAnonResolved.usedAlias) deprecatedAliasesUsed.push(allowAnonResolved.usedAlias);
  if (requireVerifiedResolved.usedAlias) {
    deprecatedAliasesUsed.push(requireVerifiedResolved.usedAlias);
  }

  return {
    status: 'ok' as const,
    service: 'VietSource Global API',
    version: APP_VERSION,
    releaseDate: APP_RELEASE_DATE,
    environment:
      env.APP_ENV || env.VERCEL_ENV || env.NODE_ENV || 'development',
    aiEnabledFlag,
    aiSourcingConfigured: aiEnabledFlag && geminiKey.configured,
    aiModelConfigured,
    aiAuthRequired: !parseStrictBoolean(allowAnonResolved.value, false),
    aiEmailVerificationRequired: parseStrictBoolean(requireVerifiedResolved.value, true),
    quotaStoreDistributed: Boolean(options.quotaStoreDistributed),
    paymentsMode: isServerCommercialLockEnabled(env, 'REAL_PAYMENTS_ENABLED')
      ? 'enabled_gated'
      : 'sandbox_disabled',
    payosEnabled: isServerCommercialLockEnabled(env, 'PAYOS_ENABLED'),
    dataProvider:
      (env.DATA_PROVIDER || env.VITE_DATA_PROVIDER || '').trim().toLowerCase() === 'firebase'
        ? 'firebase'
        : isConfiguredValue(env.SUPABASE_URL || env.VITE_SUPABASE_URL)
          ? 'supabase'
          : 'firebase',
    supabaseConfigured: isConfiguredValue(env.SUPABASE_URL || env.VITE_SUPABASE_URL),
    supabaseRegion: (env.SUPABASE_REGION || env.VITE_SUPABASE_REGION || 'ap-southeast-1').trim(),
    commercialLocks: {
      ai: aiEnabledFlag,
      realPayments: isServerCommercialLockEnabled(env, 'REAL_PAYMENTS_ENABLED'),
      realEscrow: isServerCommercialLockEnabled(env, 'REAL_ESCROW_ENABLED'),
      realFactoring: isServerCommercialLockEnabled(env, 'REAL_FACTORING_ENABLED'),
      realCredit: isServerCommercialLockEnabled(env, 'REAL_CREDIT_ENABLED'),
    },
    deprecatedAliasesUsed,
    timestamp: new Date().toISOString(),
  };
}

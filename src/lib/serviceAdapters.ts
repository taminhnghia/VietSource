/**
 * VietSource Global — Executable 8-State External Service Adapter Engine (SMP13 Phase 03)
 *
 * Single typed registry covering all 19 platform & ecosystem service integrations:
 * Authentication, Database, Transactional Email, Notifications, File Storage, CDN,
 * Maps, Search, Analytics, Error Monitoring, AI, Payments, Webhooks, Backup,
 * NEXO ERP, NEXO ONE, VinaOffice, SOCIVI, and BIZBOX.
 *
 * TIM TECH DEVELOPMENT STANDARD V1.0:
 * - Zero live credentials stored in source code.
 * - Commercial locks are SERVER-SIDE ONLY (never controlled solely by VITE_* flags).
 * - Env var presence NEVER implies `connection_verified` or `operational` — live probes required.
 * - Missing optional configuration NEVER crashes the app (gracefully stays not_configured/sandbox_ready).
 * - All audit logs and diagnostics are redacted via redactDiagnosticText().
 */
import {
  isConfiguredValue,
  isServerCommercialLockEnabled,
  redactDiagnosticText,
  resolveCanonicalEnv,
  validateEnvFormat,
  type EnvRecord,
  type FormatValidationIssue,
} from './configContract';
import { ECOSYSTEM_ADAPTERS, type EcosystemAdapterId } from './ecosystemAdapters';

/**
 * Full 8-state lifecycle model for external service readiness.
 */
export type ServiceLifecycleState =
  | 'not_configured'
  | 'configuration_valid'
  | 'sandbox_ready'
  | 'connection_verified'
  | 'operational'
  | 'degraded'
  | 'disabled'
  | 'blocked';

export type ServiceTargetMode = ServiceLifecycleState | 'sandbox' | 'production';

export type ServiceAdapterId =
  | 'auth'
  | 'database'
  | 'transactional_email'
  | 'notifications'
  | 'file_storage'
  | 'cdn'
  | 'domain_dns'
  | 'vercel_deployment'
  | 'maps'
  | 'search'
  | 'analytics'
  | 'error_monitoring'
  | 'ai'
  | 'payments'
  | 'webhooks'
  | 'backup'
  | 'nexo_erp'
  | 'nexo_one'
  | 'vinaoffice'
  | 'socivi'
  | 'bizbox'
  | 'roar_coffee'
  | 'tim_tech_hub';

export interface ServiceRetryPolicy {
  maxRetries: number;
  backoffMs: number;
}

export interface ServiceHealthReport {
  id: ServiceAdapterId;
  state: ServiceLifecycleState;
  ok: boolean;
  missingRequired: string[];
  missingOptional: string[];
  formatIssues: FormatValidationIssue[];
  commercialLockFlag?: string;
  commercialLockEnabled: boolean;
  deprecatedAliasesUsed: string[];
  latencyMs?: number;
  message: string;
  checkedAtIso: string;
}

export interface ServiceAuditEntry {
  id: string;
  adapterId: ServiceAdapterId;
  action:
    | 'health_check'
    | 'activation_blocked'
    | 'connection_probe'
    | 'auth_probe'
    | 'sandbox_op'
    | 'execute_ok'
    | 'execute_failed'
    | 'idempotent_replay';
  state: ServiceLifecycleState;
  idempotencyKey?: string;
  attempts?: number;
  detail: string;
  atIso: string;
}

export interface ServiceAdapterConfig {
  id: ServiceAdapterId;
  displayName: string;
  category: 'core' | 'pilot' | 'commercial' | 'ecosystem';
  requiredInProduction: string[];
  optionalEnvVars: string[];
  /** Server-side commercial lock flag — authoritative (never a VITE_* flag). */
  commercialLockFlag?: string;
  supportsIdempotency: boolean;
  retryPolicy: ServiceRetryPolicy;
  defaultState: 'sandbox_ready' | 'not_configured' | 'disabled';
  docsUrl: string;
  ecosystemId?: EcosystemAdapterId;
  dependencies?: ServiceAdapterId[];
}

export interface AdapterProbeResult {
  ok: boolean;
  detail?: string;
  latencyMs?: number;
}

export interface AdapterExecuteRequest<TPayload = Record<string, unknown>> {
  operation: string;
  entityType: string;
  entityId: string;
  payload?: TPayload;
  idempotencyKey?: string;
}

export interface AdapterExecuteResult<TData = Record<string, unknown>> {
  ok: boolean;
  state: ServiceLifecycleState;
  mode: 'live' | 'sandbox' | 'blocked';
  replayed: boolean;
  attempts: number;
  idempotencyKey?: string;
  data?: TData;
  message: string;
}

export interface ExecutableServiceAdapter {
  config: ServiceAdapterConfig;
  validateConfig(env: EnvRecord, requestedState?: ServiceTargetMode): ServiceHealthReport;
  verifyConnection(
    env: EnvRecord,
    probeFn?: () => Promise<AdapterProbeResult>,
  ): Promise<ServiceHealthReport>;
  verifyAuthentication(
    env: EnvRecord,
    authProbeFn?: () => Promise<AdapterProbeResult>,
  ): Promise<ServiceHealthReport>;
  execute<TData = Record<string, unknown>>(
    env: EnvRecord,
    request: AdapterExecuteRequest,
    liveHandler?: () => Promise<TData>,
    options?: { retryDelayMs?: number },
  ): Promise<AdapterExecuteResult<TData>>;
}

const SERVICE_AUDIT_LOG: ServiceAuditEntry[] = [];
const IDEMPOTENCY_CACHE = new Map<string, { data: unknown; atIso: string }>();

export const SERVICE_LIFECYCLE_LABELS: Record<
  ServiceLifecycleState,
  { vi: string; en: string; tone: string }
> = {
  not_configured: {
    vi: 'Chưa cấu hình',
    en: 'Not Configured',
    tone: 'bg-slate-100 text-slate-700 border-slate-300',
  },
  configuration_valid: {
    vi: 'Cấu hình hợp lệ (chưa probe)',
    en: 'Config Valid (Unprobed)',
    tone: 'bg-sky-50 text-sky-800 border-sky-200',
  },
  sandbox_ready: {
    vi: 'Sẵn sàng Sandbox',
    en: 'Sandbox Ready',
    tone: 'bg-blue-50 text-blue-800 border-blue-200',
  },
  connection_verified: {
    vi: 'Đã xác minh kết nối',
    en: 'Connection Verified',
    tone: 'bg-indigo-50 text-indigo-800 border-indigo-200',
  },
  operational: {
    vi: 'Đang vận hành',
    en: 'Operational',
    tone: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  },
  degraded: {
    vi: 'Suy giảm / Lỗi kết nối',
    en: 'Degraded',
    tone: 'bg-amber-50 text-amber-900 border-amber-300',
  },
  disabled: {
    vi: 'Đã tắt chủ động',
    en: 'Disabled',
    tone: 'bg-slate-100 text-slate-600 border-slate-200',
  },
  blocked: {
    vi: 'Bị khóa an toàn',
    en: 'Blocked',
    tone: 'bg-rose-50 text-rose-800 border-rose-200',
  },
};

export const SERVICE_ADAPTER_REGISTRY: Record<ServiceAdapterId, ServiceAdapterConfig> = {
  auth: {
    id: 'auth',
    displayName: 'Supabase Auth (Google OAuth · Firebase Rollback)',
    category: 'core',
    requiredInProduction: ['VITE_SUPABASE_URL', 'VITE_SUPABASE_ANON_KEY'],
    optionalEnvVars: ['VITE_DATA_PROVIDER', 'VITE_SUPABASE_REGION', 'VITE_FIREBASE_PROJECT_ID'],
    supportsIdempotency: false,
    retryPolicy: { maxRetries: 2, backoffMs: 500 },
    defaultState: 'sandbox_ready',
    docsUrl: 'https://supabase.com/docs/guides/auth/social-login/auth-google',
  },
  database: {
    id: 'database',
    displayName: 'Supabase PostgreSQL + RLS (Singapore · Firebase Rollback)',
    category: 'core',
    requiredInProduction: ['VITE_SUPABASE_URL', 'VITE_SUPABASE_ANON_KEY', 'VITE_SUPABASE_REGION'],
    optionalEnvVars: ['SUPABASE_SERVICE_ROLE_KEY', 'VITE_DATA_PROVIDER', 'VITE_APP_ENV'],
    supportsIdempotency: true,
    retryPolicy: { maxRetries: 3, backoffMs: 600 },
    defaultState: 'sandbox_ready',
    docsUrl: 'https://supabase.com/docs/guides/database/postgres/row-level-security',
  },
  transactional_email: {
    id: 'transactional_email',
    displayName: 'Transactional Email (Resend / Postmark)',
    category: 'pilot',
    requiredInProduction: ['EMAIL_PROVIDER', 'EMAIL_API_KEY', 'EMAIL_FROM'],
    optionalEnvVars: ['EMAIL_REPLY_TO'],
    supportsIdempotency: true,
    retryPolicy: { maxRetries: 3, backoffMs: 1200 },
    defaultState: 'not_configured',
    docsUrl: 'https://resend.com/docs',
  },
  notifications: {
    id: 'notifications',
    displayName: 'In-App & Push Notifications',
    category: 'pilot',
    requiredInProduction: ['FCM_VAPID_PUBLIC_KEY'],
    optionalEnvVars: ['WEBHOOK_SLACK_OPS_URL'],
    supportsIdempotency: true,
    retryPolicy: { maxRetries: 2, backoffMs: 1000 },
    defaultState: 'sandbox_ready',
    docsUrl: 'https://firebase.google.com/docs/cloud-messaging',
  },
  file_storage: {
    id: 'file_storage',
    displayName: 'Supabase Storage (public-catalog / trade-documents / compliance-vault)',
    category: 'pilot',
    requiredInProduction: ['STORAGE_BUCKET'],
    optionalEnvVars: ['STORAGE_MAX_UPLOAD_MB', 'VITE_SUPABASE_URL'],
    supportsIdempotency: true,
    retryPolicy: { maxRetries: 3, backoffMs: 1000 },
    defaultState: 'not_configured',
    docsUrl: 'https://supabase.com/docs/guides/storage',
  },
  cdn: {
    id: 'cdn',
    displayName: 'CDN & Edge Asset Delivery (Vercel Edge)',
    category: 'core',
    requiredInProduction: ['APP_URL'],
    optionalEnvVars: ['CDN_ASSET_PREFIX'],
    supportsIdempotency: false,
    retryPolicy: { maxRetries: 2, backoffMs: 400 },
    defaultState: 'sandbox_ready',
    docsUrl: 'https://vercel.com/docs/edge-network/overview',
  },
  maps: {
    id: 'maps',
    displayName: 'Interactive Maps (Leaflet Free Tiles / Optional Google Maps)',
    category: 'core',
    requiredInProduction: [],
    optionalEnvVars: ['VITE_GOOGLE_MAPS_API_KEY'],
    supportsIdempotency: false,
    retryPolicy: { maxRetries: 2, backoffMs: 800 },
    defaultState: 'sandbox_ready',
    docsUrl: 'https://leafletjs.com/reference.html',
  },
  search: {
    id: 'search',
    displayName: 'Search Engine (Built-In VI/EN + Optional External Adapter)',
    category: 'core',
    requiredInProduction: [],
    optionalEnvVars: ['SEARCH_PROVIDER_URL', 'SEARCH_PROVIDER_API_KEY'],
    supportsIdempotency: true,
    retryPolicy: { maxRetries: 2, backoffMs: 500 },
    defaultState: 'sandbox_ready',
    docsUrl: 'https://www.meilisearch.com/docs',
  },
  analytics: {
    id: 'analytics',
    displayName: 'Privacy-Safe Analytics',
    category: 'pilot',
    requiredInProduction: ['VITE_ANALYTICS_ID'],
    optionalEnvVars: ['VITE_ANALYTICS_HOST'],
    supportsIdempotency: false,
    retryPolicy: { maxRetries: 1, backoffMs: 500 },
    defaultState: 'not_configured',
    docsUrl: 'https://plausible.io/docs',
  },
  error_monitoring: {
    id: 'error_monitoring',
    displayName: 'Error Monitoring & Uptime Alerts (Sentry)',
    category: 'pilot',
    requiredInProduction: ['SENTRY_DSN'],
    optionalEnvVars: ['SENTRY_ENVIRONMENT'],
    supportsIdempotency: false,
    retryPolicy: { maxRetries: 2, backoffMs: 1000 },
    defaultState: 'not_configured',
    docsUrl: 'https://docs.sentry.io/',
  },
  ai: {
    id: 'ai',
    displayName: 'Server-Side AI Sourcing (Gemini API)',
    category: 'commercial',
    requiredInProduction: ['GEMINI_API_KEY', 'AI_MODEL'],
    optionalEnvVars: ['AI_DAILY_LIMIT_PER_USER', 'AI_ALLOW_ANONYMOUS', 'AI_REQUIRE_VERIFIED_EMAIL'],
    commercialLockFlag: 'AI_ENABLED',
    supportsIdempotency: true,
    retryPolicy: { maxRetries: 2, backoffMs: 1200 },
    defaultState: 'disabled',
    docsUrl: 'https://ai.google.dev/gemini-api/docs',
  },
  payments: {
    id: 'payments',
    displayName: 'Payments & Licensed Escrow Gateway',
    category: 'commercial',
    requiredInProduction: ['PAYMENTS_PROVIDER', 'PAYMENTS_SECRET_KEY', 'PAYMENTS_WEBHOOK_SECRET'],
    optionalEnvVars: ['PAYMENTS_MODE'],
    commercialLockFlag: 'REAL_PAYMENTS_ENABLED',
    supportsIdempotency: true,
    retryPolicy: { maxRetries: 3, backoffMs: 1500 },
    defaultState: 'disabled',
    docsUrl: 'https://docs.stripe.com/api',
  },
  webhooks: {
    id: 'webhooks',
    displayName: 'Signed Outbound/Inbound Webhooks',
    category: 'commercial',
    requiredInProduction: ['WEBHOOK_SIGNING_SECRET'],
    optionalEnvVars: ['WEBHOOK_ALLOWED_ORIGINS'],
    supportsIdempotency: true,
    retryPolicy: { maxRetries: 3, backoffMs: 2000 },
    defaultState: 'not_configured',
    docsUrl: 'https://docs.stripe.com/webhooks/signatures',
  },
  backup: {
    id: 'backup',
    displayName: 'Automated PostgreSQL / Supabase Backup & Firebase Rollback',
    category: 'pilot',
    requiredInProduction: ['BACKUP_GCS_BUCKET'],
    optionalEnvVars: ['BACKUP_RETENTION_DAYS', 'VITE_DATA_PROVIDER'],
    supportsIdempotency: true,
    retryPolicy: { maxRetries: 2, backoffMs: 2000 },
    defaultState: 'not_configured',
    docsUrl: 'https://supabase.com/docs/guides/platform/backups',
  },
  nexo_erp: {
    id: 'nexo_erp',
    displayName: 'NEXO ERP',
    category: 'ecosystem',
    requiredInProduction: ['NEXO_ERP_BASE_URL', 'NEXO_ERP_API_KEY'],
    optionalEnvVars: ['VITE_FLAG_NEXO_ERP'],
    commercialLockFlag: 'NEXO_ERP_LIVE_ENABLED',
    supportsIdempotency: true,
    retryPolicy: ECOSYSTEM_ADAPTERS.nexo_erp.retryPolicy,
    defaultState: 'sandbox_ready',
    docsUrl: 'https://vietsource.vercel.app/?page=wiki',
    ecosystemId: 'nexo_erp',
  },
  nexo_one: {
    id: 'nexo_one',
    displayName: 'NEXO ONE',
    category: 'ecosystem',
    requiredInProduction: ['NEXO_ONE_BASE_URL', 'NEXO_ONE_API_KEY'],
    optionalEnvVars: ['VITE_FLAG_NEXO_ONE'],
    commercialLockFlag: 'NEXO_ONE_LIVE_ENABLED',
    supportsIdempotency: true,
    retryPolicy: ECOSYSTEM_ADAPTERS.nexo_one.retryPolicy,
    defaultState: 'sandbox_ready',
    docsUrl: 'https://vietsource.vercel.app/?page=wiki',
    ecosystemId: 'nexo_one',
  },
  vinaoffice: {
    id: 'vinaoffice',
    displayName: 'VinaOffice',
    category: 'ecosystem',
    requiredInProduction: ['VINAOFFICE_BASE_URL', 'VINAOFFICE_API_KEY'],
    optionalEnvVars: ['VITE_FLAG_VINA_OFFICE'],
    commercialLockFlag: 'VINAOFFICE_LIVE_ENABLED',
    supportsIdempotency: true,
    retryPolicy: ECOSYSTEM_ADAPTERS.vinaoffice.retryPolicy,
    defaultState: 'sandbox_ready',
    docsUrl: 'https://vietsource.vercel.app/?page=wiki',
    ecosystemId: 'vinaoffice',
  },
  socivi: {
    id: 'socivi',
    displayName: 'SOCIVI',
    category: 'ecosystem',
    requiredInProduction: ['SOCIVI_BASE_URL', 'SOCIVI_API_KEY'],
    optionalEnvVars: ['VITE_FLAG_SOCIVI'],
    commercialLockFlag: 'SOCIVI_LIVE_ENABLED',
    supportsIdempotency: true,
    retryPolicy: ECOSYSTEM_ADAPTERS.socivi.retryPolicy,
    defaultState: 'sandbox_ready',
    docsUrl: 'https://vietsource.vercel.app/?page=wiki',
    ecosystemId: 'socivi',
  },
  bizbox: {
    id: 'bizbox',
    displayName: 'BIZBOX',
    category: 'ecosystem',
    requiredInProduction: ['BIZBOX_BASE_URL', 'BIZBOX_API_KEY'],
    optionalEnvVars: ['VITE_FLAG_BIZBOX'],
    commercialLockFlag: 'BIZBOX_LIVE_ENABLED',
    supportsIdempotency: true,
    retryPolicy: ECOSYSTEM_ADAPTERS.bizbox.retryPolicy,
    defaultState: 'sandbox_ready',
    docsUrl: 'https://vietsource.vercel.app/?page=wiki',
    ecosystemId: 'bizbox',
    dependencies: ['auth', 'database', 'webhooks'],
  },
  domain_dns: {
    id: 'domain_dns',
    displayName: 'Domain & DNS (TLS / SPF / DKIM)',
    category: 'core',
    requiredInProduction: ['APP_URL'],
    optionalEnvVars: ['PRIMARY_DOMAIN', 'DNS_PROVIDER'],
    supportsIdempotency: false,
    retryPolicy: { maxRetries: 1, backoffMs: 500 },
    defaultState: 'not_configured',
    docsUrl: 'https://vercel.com/docs/projects/domains',
    dependencies: ['vercel_deployment'],
  },
  vercel_deployment: {
    id: 'vercel_deployment',
    displayName: 'Vercel Hosting & Serverless API',
    category: 'core',
    requiredInProduction: ['VERCEL_ENV'],
    optionalEnvVars: ['VERCEL_URL', 'VERCEL_PROJECT_PRODUCTION_URL'],
    supportsIdempotency: false,
    retryPolicy: { maxRetries: 2, backoffMs: 800 },
    defaultState: 'sandbox_ready',
    docsUrl: 'https://vercel.com/docs',
    dependencies: ['cdn'],
  },
  roar_coffee: {
    id: 'roar_coffee',
    displayName: 'ROAR Coffee (Pilot Supplier)',
    category: 'ecosystem',
    requiredInProduction: ['ROAR_COFFEE_BASE_URL', 'ROAR_COFFEE_API_KEY'],
    optionalEnvVars: ['VITE_FLAG_ROAR_COFFEE'],
    commercialLockFlag: 'ROAR_COFFEE_LIVE_ENABLED',
    supportsIdempotency: true,
    retryPolicy: ECOSYSTEM_ADAPTERS.roar_coffee.retryPolicy,
    defaultState: 'sandbox_ready',
    docsUrl: 'https://vietsource.vercel.app/?page=wiki',
    ecosystemId: 'roar_coffee',
    dependencies: ['auth', 'database', 'webhooks'],
  },
  tim_tech_hub: {
    id: 'tim_tech_hub',
    displayName: 'TIM TECH HUB (Governance & Ops)',
    category: 'ecosystem',
    requiredInProduction: ['TIM_TECH_HUB_BASE_URL', 'TIM_TECH_HUB_API_KEY'],
    optionalEnvVars: ['WEBHOOK_SIGNING_SECRET'],
    commercialLockFlag: 'TIM_TECH_HUB_LIVE_ENABLED',
    supportsIdempotency: true,
    retryPolicy: { maxRetries: 3, backoffMs: 1200 },
    defaultState: 'sandbox_ready',
    docsUrl: 'https://vietsource.vercel.app/?page=wiki',
    dependencies: ['auth', 'database', 'error_monitoring', 'webhooks'],
  },
};

function recordAudit(entry: Omit<ServiceAuditEntry, 'id' | 'atIso'>): void {
  SERVICE_AUDIT_LOG.unshift({
    id: `svc_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    atIso: new Date().toISOString(),
    ...entry,
    detail: redactDiagnosticText(entry.detail),
  });
  if (SERVICE_AUDIT_LOG.length > 80) SERVICE_AUDIT_LOG.pop();
}

export function getServiceAuditLog(): ServiceAuditEntry[] {
  return [...SERVICE_AUDIT_LOG];
}

export function clearServiceAuditLog(): void {
  SERVICE_AUDIT_LOG.length = 0;
  IDEMPOTENCY_CACHE.clear();
}

export function listServiceAdapters(): ServiceAdapterConfig[] {
  return Object.values(SERVICE_ADAPTER_REGISTRY);
}

/**
 * Validates environment configuration for a service adapter.
 * - Never throws on missing optional variables.
 * - Rejects placeholders via configContract.isConfiguredValue().
 * - Never marks a service `connection_verified` or `operational` solely from env presence.
 */
export function evaluateServiceAdapter(
  id: ServiceAdapterId,
  env: EnvRecord,
  requestedState?: ServiceTargetMode,
): ServiceHealthReport {
  const cfg = SERVICE_ADAPTER_REGISTRY[id];
  const deprecatedAliasesUsed: string[] = [];
  const missingRequired: string[] = [];
  const formatIssues: FormatValidationIssue[] = [];

  for (const key of cfg.requiredInProduction) {
    const resolved = resolveCanonicalEnv(env, key);
    if (resolved.usedAlias) deprecatedAliasesUsed.push(resolved.usedAlias);
    if (!resolved.configured || !resolved.value) {
      missingRequired.push(key);
    } else {
      const issue = validateEnvFormat(key, resolved.value);
      if (issue) formatIssues.push(issue);
    }
  }

  const missingOptional: string[] = [];
  for (const key of cfg.optionalEnvVars) {
    const resolved = resolveCanonicalEnv(env, key);
    if (resolved.usedAlias) deprecatedAliasesUsed.push(resolved.usedAlias);
    if (!resolved.configured || !resolved.value) {
      missingOptional.push(key);
    } else {
      const issue = validateEnvFormat(key, resolved.value);
      if (issue) formatIssues.push(issue);
    }
  }

  const commercialLockEnabled = cfg.commercialLockFlag
    ? isServerCommercialLockEnabled(env, cfg.commercialLockFlag)
    : true;

  const isLiveTarget =
    requestedState === 'production' ||
    requestedState === 'operational' ||
    requestedState === 'connection_verified';

  const nowIso = new Date().toISOString();

  if (isLiveTarget) {
    if (cfg.commercialLockFlag && !commercialLockEnabled) {
      const report: ServiceHealthReport = {
        id,
        state: 'blocked',
        ok: false,
        missingRequired,
        missingOptional,
        formatIssues,
        commercialLockFlag: cfg.commercialLockFlag,
        commercialLockEnabled: false,
        deprecatedAliasesUsed,
        message: `${cfg.displayName}: blocked — server-side lock ${cfg.commercialLockFlag} is disabled.`,
        checkedAtIso: nowIso,
      };
      recordAudit({ adapterId: id, action: 'activation_blocked', state: 'blocked', detail: report.message });
      return report;
    }
    if (missingRequired.length > 0) {
      const report: ServiceHealthReport = {
        id,
        state: 'blocked',
        ok: false,
        missingRequired,
        missingOptional,
        formatIssues,
        commercialLockFlag: cfg.commercialLockFlag,
        commercialLockEnabled,
        deprecatedAliasesUsed,
        message: `${cfg.displayName}: blocked — missing mandatory config (${missingRequired.join(', ')}).`,
        checkedAtIso: nowIso,
      };
      recordAudit({ adapterId: id, action: 'activation_blocked', state: 'blocked', detail: report.message });
      return report;
    }
    if (formatIssues.length > 0) {
      const report: ServiceHealthReport = {
        id,
        state: 'blocked',
        ok: false,
        missingRequired,
        missingOptional,
        formatIssues,
        commercialLockFlag: cfg.commercialLockFlag,
        commercialLockEnabled,
        deprecatedAliasesUsed,
        message: `${cfg.displayName}: blocked — invalid config format (${formatIssues.map((i) => `${i.key}:${i.reason}`).join(', ')}).`,
        checkedAtIso: nowIso,
      };
      recordAudit({ adapterId: id, action: 'activation_blocked', state: 'blocked', detail: report.message });
      return report;
    }

    // Env presence alone NEVER implies live connectivity; requires async probe
    const report: ServiceHealthReport = {
      id,
      state: 'configuration_valid',
      ok: true,
      missingRequired: [],
      missingOptional,
      formatIssues: [],
      commercialLockFlag: cfg.commercialLockFlag,
      commercialLockEnabled,
      deprecatedAliasesUsed,
      message: `${cfg.displayName}: configuration validated (run connection probe before marking operational).`,
      checkedAtIso: nowIso,
    };
    recordAudit({ adapterId: id, action: 'health_check', state: 'configuration_valid', detail: report.message });
    return report;
  }

  // Non-live default evaluation
  const explicitTarget =
    requestedState === 'sandbox'
      ? 'sandbox_ready'
      : requestedState === 'disabled'
        ? 'disabled'
        : requestedState;

  let resolvedState: ServiceLifecycleState;
  if (explicitTarget) {
    resolvedState = explicitTarget;
  } else if (cfg.commercialLockFlag && !commercialLockEnabled) {
    resolvedState = cfg.defaultState === 'sandbox_ready' ? 'sandbox_ready' : 'disabled';
  } else if (
    cfg.requiredInProduction.length > 0 &&
    missingRequired.length === 0 &&
    formatIssues.length === 0 &&
    isConfiguredValue(env[cfg.requiredInProduction[0]])
  ) {
    resolvedState = 'configuration_valid';
  } else {
    resolvedState = cfg.defaultState;
  }

  const message =
    resolvedState === 'sandbox_ready'
      ? `${cfg.displayName}: sandbox ready (no live external calls).`
      : resolvedState === 'configuration_valid'
        ? `${cfg.displayName}: configuration valid (live probe not yet executed).`
        : resolvedState === 'disabled'
          ? `${cfg.displayName}: disabled by server-side safety lock.`
          : `${cfg.displayName}: not configured (optional service safely inactive).`;

  const report: ServiceHealthReport = {
    id,
    state: resolvedState,
    ok: resolvedState !== 'blocked' && resolvedState !== 'degraded',
    missingRequired,
    missingOptional,
    formatIssues,
    commercialLockFlag: cfg.commercialLockFlag,
    commercialLockEnabled,
    deprecatedAliasesUsed,
    message,
    checkedAtIso: nowIso,
  };
  recordAudit({ adapterId: id, action: 'health_check', state: resolvedState, detail: report.message });
  return report;
}

export function buildDeterministicIdempotencyKey(
  adapterId: ServiceAdapterId,
  entityType: string,
  entityId: string,
): string {
  const safe = (v: string) => v.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 48) || 'item';
  return `${adapterId}:${safe(entityType)}:${safe(entityId)}`;
}

async function sleep(ms: number): Promise<void> {
  if (ms <= 0) return;
  await new Promise((resolve) => setTimeout(resolve, ms));
}

/**
 * Creates an executable adapter instance with separated config validation,
 * connection verification, authentication verification, retry/backoff execution,
 * idempotency replay protection, and redacted audit logging.
 */
export function getExecutableAdapter(id: ServiceAdapterId): ExecutableServiceAdapter {
  const config = SERVICE_ADAPTER_REGISTRY[id];

  const validateConfig = (env: EnvRecord, requestedState?: ServiceTargetMode) =>
    evaluateServiceAdapter(id, env, requestedState);

  const verifyConnection = async (
    env: EnvRecord,
    probeFn?: () => Promise<AdapterProbeResult>,
  ): Promise<ServiceHealthReport> => {
    const base = evaluateServiceAdapter(id, env, 'connection_verified');
    if (base.state === 'blocked') return base;

    if (!probeFn) {
      const report: ServiceHealthReport = {
        ...base,
        state: 'sandbox_ready',
        ok: true,
        message: `${config.displayName}: config valid; no live network probe bound (sandbox mode).`,
        checkedAtIso: new Date().toISOString(),
      };
      recordAudit({ adapterId: id, action: 'connection_probe', state: 'sandbox_ready', detail: report.message });
      return report;
    }

    const start = Date.now();
    try {
      const res = await probeFn();
      const latencyMs = res.latencyMs ?? Math.max(0, Date.now() - start);
      const nextState: ServiceLifecycleState = res.ok ? 'connection_verified' : 'degraded';
      const report: ServiceHealthReport = {
        ...base,
        state: nextState,
        ok: res.ok,
        latencyMs,
        message: redactDiagnosticText(
          res.detail ||
            (res.ok
              ? `${config.displayName}: live connection verified (${latencyMs}ms).`
              : `${config.displayName}: connection probe failed.`),
        ),
        checkedAtIso: new Date().toISOString(),
      };
      recordAudit({ adapterId: id, action: 'connection_probe', state: nextState, detail: report.message });
      return report;
    } catch (err) {
      const latencyMs = Math.max(0, Date.now() - start);
      const report: ServiceHealthReport = {
        ...base,
        state: 'degraded',
        ok: false,
        latencyMs,
        message: redactDiagnosticText(
          `${config.displayName}: probe error — ${err instanceof Error ? err.message : 'unknown error'}`,
        ),
        checkedAtIso: new Date().toISOString(),
      };
      recordAudit({ adapterId: id, action: 'connection_probe', state: 'degraded', detail: report.message });
      return report;
    }
  };

  const verifyAuthentication = async (
    env: EnvRecord,
    authProbeFn?: () => Promise<AdapterProbeResult>,
  ): Promise<ServiceHealthReport> => {
    const base = evaluateServiceAdapter(id, env, 'operational');
    if (base.state === 'blocked') return base;
    if (!authProbeFn) {
      const report: ServiceHealthReport = {
        ...base,
        state: 'configuration_valid',
        ok: true,
        message: `${config.displayName}: auth probe not executed (config syntax checked only).`,
        checkedAtIso: new Date().toISOString(),
      };
      recordAudit({ adapterId: id, action: 'auth_probe', state: 'configuration_valid', detail: report.message });
      return report;
    }
    const start = Date.now();
    try {
      const res = await authProbeFn();
      const latencyMs = res.latencyMs ?? Math.max(0, Date.now() - start);
      const nextState: ServiceLifecycleState = res.ok ? 'operational' : 'blocked';
      const report: ServiceHealthReport = {
        ...base,
        state: nextState,
        ok: res.ok,
        latencyMs,
        message: redactDiagnosticText(
          res.detail ||
            (res.ok
              ? `${config.displayName}: authentication verified (${latencyMs}ms).`
              : `${config.displayName}: authentication rejected.`),
        ),
        checkedAtIso: new Date().toISOString(),
      };
      recordAudit({ adapterId: id, action: 'auth_probe', state: nextState, detail: report.message });
      return report;
    } catch (err) {
      const report: ServiceHealthReport = {
        ...base,
        state: 'degraded',
        ok: false,
        latencyMs: Math.max(0, Date.now() - start),
        message: redactDiagnosticText(
          `${config.displayName}: auth probe error — ${err instanceof Error ? err.message : 'unknown error'}`,
        ),
        checkedAtIso: new Date().toISOString(),
      };
      recordAudit({ adapterId: id, action: 'auth_probe', state: 'degraded', detail: report.message });
      return report;
    }
  };

  const execute = async <TData = Record<string, unknown>>(
    env: EnvRecord,
    request: AdapterExecuteRequest,
    liveHandler?: () => Promise<TData>,
    options?: { retryDelayMs?: number },
  ): Promise<AdapterExecuteResult<TData>> => {
    const idemKey = config.supportsIdempotency
      ? request.idempotencyKey ||
        buildDeterministicIdempotencyKey(id, request.entityType, `${request.operation}_${request.entityId}`)
      : undefined;

    if (idemKey && IDEMPOTENCY_CACHE.has(idemKey)) {
      const cached = IDEMPOTENCY_CACHE.get(idemKey)!;
      recordAudit({
        adapterId: id,
        action: 'idempotent_replay',
        state: 'sandbox_ready',
        idempotencyKey: idemKey,
        detail: `${config.displayName}: replayed idempotent result for ${request.operation}.`,
      });
      return {
        ok: true,
        state: liveHandler ? 'operational' : 'sandbox_ready',
        mode: liveHandler ? 'live' : 'sandbox',
        replayed: true,
        attempts: 0,
        idempotencyKey: idemKey,
        data: cached.data as TData,
        message: `Idempotent replay for ${idemKey}.`,
      };
    }

    const check = evaluateServiceAdapter(id, env, liveHandler ? 'operational' : 'sandbox_ready');

    // No live handler or blocked live call -> either block (if commercial lock off during live execution) or sandbox fallback
    if (!liveHandler) {
      const sandboxData = {
        sandbox: true,
        adapterId: id,
        operation: request.operation,
        entityType: request.entityType,
        entityId: request.entityId,
        simulatedAt: new Date().toISOString(),
      } as unknown as TData;
      if (idemKey) IDEMPOTENCY_CACHE.set(idemKey, { data: sandboxData, atIso: new Date().toISOString() });
      recordAudit({
        adapterId: id,
        action: 'sandbox_op',
        state: 'sandbox_ready',
        idempotencyKey: idemKey,
        attempts: 1,
        detail: `${config.displayName}: sandbox ${request.operation} (${request.entityType}:${request.entityId}).`,
      });
      return {
        ok: true,
        state: 'sandbox_ready',
        mode: 'sandbox',
        replayed: false,
        attempts: 1,
        idempotencyKey: idemKey,
        data: sandboxData,
        message: `${config.displayName}: executed safely in sandbox mode.`,
      };
    }

    if (check.state === 'blocked') {
      return {
        ok: false,
        state: 'blocked',
        mode: 'blocked',
        replayed: false,
        attempts: 0,
        idempotencyKey: idemKey,
        message: check.message,
      };
    }

    const maxAttempts = Math.max(1, config.retryPolicy.maxRetries + 1);
    const baseDelay = options?.retryDelayMs ?? Math.min(config.retryPolicy.backoffMs, 250);
    let lastError = 'Unknown adapter error';

    for (let attempt = 1; attempt <= maxAttempts; attempt++) {
      try {
        const data = await liveHandler();
        if (idemKey) IDEMPOTENCY_CACHE.set(idemKey, { data, atIso: new Date().toISOString() });
        recordAudit({
          adapterId: id,
          action: 'execute_ok',
          state: 'operational',
          idempotencyKey: idemKey,
          attempts: attempt,
          detail: `${config.displayName}: live ${request.operation} succeeded (attempt ${attempt}).`,
        });
        return {
          ok: true,
          state: 'operational',
          mode: 'live',
          replayed: false,
          attempts: attempt,
          idempotencyKey: idemKey,
          data,
          message: `${config.displayName}: live operation succeeded.`,
        };
      } catch (err) {
        lastError = err instanceof Error ? err.message : String(err);
        if (attempt < maxAttempts) {
          await sleep(baseDelay * attempt);
        }
      }
    }

    const safeError = redactDiagnosticText(lastError);
    recordAudit({
      adapterId: id,
      action: 'execute_failed',
      state: 'degraded',
      idempotencyKey: idemKey,
      attempts: maxAttempts,
      detail: `${config.displayName}: failed after ${maxAttempts} attempts — ${safeError}`,
    });
    return {
      ok: false,
      state: 'degraded',
      mode: 'live',
      replayed: false,
      attempts: maxAttempts,
      idempotencyKey: idemKey,
      message: `${config.displayName}: degraded after ${maxAttempts} attempts (${safeError}).`,
    };
  };

  return {
    config,
    validateConfig,
    verifyConnection,
    verifyAuthentication,
    execute,
  };
}

export function listExecutableAdapters(): ExecutableServiceAdapter[] {
  return listServiceAdapters().map((cfg) => getExecutableAdapter(cfg.id));
}

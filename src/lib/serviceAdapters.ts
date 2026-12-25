/**
 * VietSource Global — Configuration-Ready External Service Adapters (SMP12 Phase 13)
 *
 * Single typed registry covering all 19 platform & ecosystem service integrations:
 * Authentication, Database, Transactional Email, Notifications, File Storage, CDN,
 * Maps, Search, Analytics, Error Monitoring, AI, Payments, Webhooks, Backup,
 * NEXO ERP, NEXO ONE, VinaOffice, SOCIVI, and BIZBOX.
 *
 * TIM TECH DEVELOPMENT STANDARD V1.0:
 * - Zero live credentials stored in source code.
 * - Missing optional configuration NEVER crashes the app (gracefully stays disabled/sandbox).
 * - Missing mandatory production config BLOCKS unsafe promotion to `production`.
 * - Paid AI, real payments, escrow custody, factoring, credit, payouts, and live external
 *   syncs remain strictly locked disabled until explicit TIM approval.
 */
import { ECOSYSTEM_ADAPTERS, type EcosystemAdapterId } from './ecosystemAdapters';

export type ServiceLifecycleState = 'disabled' | 'sandbox' | 'production';

export type ServiceAdapterId =
  | 'auth'
  | 'database'
  | 'transactional_email'
  | 'notifications'
  | 'file_storage'
  | 'cdn'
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
  | 'bizbox';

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
  message: string;
  checkedAtIso: string;
}

export interface ServiceAuditEntry {
  id: string;
  adapterId: ServiceAdapterId;
  action: 'health_check' | 'activation_blocked' | 'sandbox_op';
  state: ServiceLifecycleState;
  idempotencyKey?: string;
  detail: string;
  atIso: string;
}

export interface ServiceAdapterConfig {
  id: ServiceAdapterId;
  displayName: string;
  category: 'core' | 'pilot' | 'commercial' | 'ecosystem';
  requiredInProduction: string[];
  optionalEnvVars: string[];
  commercialLockFlag?: string;
  supportsIdempotency: boolean;
  retryPolicy: ServiceRetryPolicy;
  defaultState: ServiceLifecycleState;
  docsUrl: string;
  ecosystemId?: EcosystemAdapterId;
}

const SERVICE_AUDIT_LOG: ServiceAuditEntry[] = [];

export const SERVICE_ADAPTER_REGISTRY: Record<ServiceAdapterId, ServiceAdapterConfig> = {
  auth: {
    id: 'auth',
    displayName: 'Firebase Authentication (Google OAuth)',
    category: 'core',
    requiredInProduction: ['VITE_FIREBASE_API_KEY', 'VITE_FIREBASE_AUTH_DOMAIN', 'VITE_FIREBASE_PROJECT_ID'],
    optionalEnvVars: ['VITE_USE_FIREBASE_EMULATORS'],
    supportsIdempotency: false,
    retryPolicy: { maxRetries: 2, backoffMs: 500 },
    defaultState: 'sandbox',
    docsUrl: 'https://firebase.google.com/docs/auth',
  },
  database: {
    id: 'database',
    displayName: 'Cloud Firestore Database',
    category: 'core',
    requiredInProduction: ['VITE_FIREBASE_PROJECT_ID', 'VITE_FIREBASE_FIRESTORE_DB_ID'],
    optionalEnvVars: ['VITE_USE_FIREBASE_EMULATORS'],
    supportsIdempotency: true,
    retryPolicy: { maxRetries: 3, backoffMs: 600 },
    defaultState: 'sandbox',
    docsUrl: 'https://firebase.google.com/docs/firestore',
  },
  transactional_email: {
    id: 'transactional_email',
    displayName: 'Transactional Email (Resend / Postmark)',
    category: 'pilot',
    requiredInProduction: ['EMAIL_PROVIDER', 'EMAIL_API_KEY', 'EMAIL_FROM'],
    optionalEnvVars: ['EMAIL_REPLY_TO'],
    supportsIdempotency: true,
    retryPolicy: { maxRetries: 3, backoffMs: 1200 },
    defaultState: 'disabled',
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
    defaultState: 'sandbox',
    docsUrl: 'https://firebase.google.com/docs/cloud-messaging',
  },
  file_storage: {
    id: 'file_storage',
    displayName: 'File Storage (Certificates / Trade Docs)',
    category: 'pilot',
    requiredInProduction: ['STORAGE_BUCKET'],
    optionalEnvVars: ['STORAGE_MAX_UPLOAD_MB'],
    supportsIdempotency: true,
    retryPolicy: { maxRetries: 3, backoffMs: 1000 },
    defaultState: 'disabled',
    docsUrl: 'https://firebase.google.com/docs/storage',
  },
  cdn: {
    id: 'cdn',
    displayName: 'CDN & Edge Asset Delivery (Vercel Edge)',
    category: 'core',
    requiredInProduction: ['APP_URL'],
    optionalEnvVars: ['CDN_ASSET_PREFIX'],
    supportsIdempotency: false,
    retryPolicy: { maxRetries: 2, backoffMs: 400 },
    defaultState: 'sandbox',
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
    defaultState: 'sandbox',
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
    defaultState: 'sandbox',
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
    defaultState: 'disabled',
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
    defaultState: 'disabled',
    docsUrl: 'https://docs.sentry.io/',
  },
  ai: {
    id: 'ai',
    displayName: 'Server-Side AI Sourcing (Gemini API)',
    category: 'commercial',
    requiredInProduction: ['GEMINI_API_KEY', 'AI_MODEL'],
    optionalEnvVars: ['AI_DAILY_LIMIT_PER_USER', 'AI_ALLOW_ANONYMOUS'],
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
    commercialLockFlag: 'VITE_FLAG_REAL_PAYMENTS',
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
    defaultState: 'disabled',
    docsUrl: 'https://docs.stripe.com/webhooks/signatures',
  },
  backup: {
    id: 'backup',
    displayName: 'Automated Firestore Backup & Restore',
    category: 'pilot',
    requiredInProduction: ['BACKUP_GCS_BUCKET'],
    optionalEnvVars: ['BACKUP_RETENTION_DAYS'],
    supportsIdempotency: true,
    retryPolicy: { maxRetries: 2, backoffMs: 2000 },
    defaultState: 'disabled',
    docsUrl: 'https://firebase.google.com/docs/firestore/manage-data/export-import',
  },
  nexo_erp: {
    id: 'nexo_erp',
    displayName: 'NEXO ERP',
    category: 'ecosystem',
    requiredInProduction: ['NEXO_ERP_BASE_URL', 'NEXO_ERP_API_KEY'],
    optionalEnvVars: ['VITE_FLAG_NEXO_ERP'],
    commercialLockFlag: 'VITE_FLAG_NEXO_ERP_LIVE',
    supportsIdempotency: true,
    retryPolicy: ECOSYSTEM_ADAPTERS.nexo_erp.retryPolicy,
    defaultState: 'sandbox',
    docsUrl: 'https://vietsource.vercel.app/?page=wiki',
    ecosystemId: 'nexo_erp',
  },
  nexo_one: {
    id: 'nexo_one',
    displayName: 'NEXO ONE',
    category: 'ecosystem',
    requiredInProduction: ['NEXO_ONE_BASE_URL', 'NEXO_ONE_API_KEY'],
    optionalEnvVars: ['VITE_FLAG_NEXO_ONE'],
    commercialLockFlag: 'VITE_FLAG_NEXO_ONE_LIVE',
    supportsIdempotency: true,
    retryPolicy: ECOSYSTEM_ADAPTERS.nexo_one.retryPolicy,
    defaultState: 'sandbox',
    docsUrl: 'https://vietsource.vercel.app/?page=wiki',
    ecosystemId: 'nexo_one',
  },
  vinaoffice: {
    id: 'vinaoffice',
    displayName: 'VinaOffice',
    category: 'ecosystem',
    requiredInProduction: ['VINAOFFICE_BASE_URL', 'VINAOFFICE_API_KEY'],
    optionalEnvVars: ['VITE_FLAG_VINA_OFFICE'],
    commercialLockFlag: 'VITE_FLAG_VINA_OFFICE_LIVE',
    supportsIdempotency: true,
    retryPolicy: ECOSYSTEM_ADAPTERS.vinaoffice.retryPolicy,
    defaultState: 'sandbox',
    docsUrl: 'https://vietsource.vercel.app/?page=wiki',
    ecosystemId: 'vinaoffice',
  },
  socivi: {
    id: 'socivi',
    displayName: 'SOCIVI',
    category: 'ecosystem',
    requiredInProduction: ['SOCIVI_BASE_URL', 'SOCIVI_API_KEY'],
    optionalEnvVars: ['VITE_FLAG_SOCIVI'],
    commercialLockFlag: 'VITE_FLAG_SOCIVI_LIVE',
    supportsIdempotency: true,
    retryPolicy: ECOSYSTEM_ADAPTERS.socivi.retryPolicy,
    defaultState: 'sandbox',
    docsUrl: 'https://vietsource.vercel.app/?page=wiki',
    ecosystemId: 'socivi',
  },
  bizbox: {
    id: 'bizbox',
    displayName: 'BIZBOX',
    category: 'ecosystem',
    requiredInProduction: ['BIZBOX_BASE_URL', 'BIZBOX_API_KEY'],
    optionalEnvVars: ['VITE_FLAG_BIZBOX'],
    commercialLockFlag: 'VITE_FLAG_BIZBOX_LIVE',
    supportsIdempotency: true,
    retryPolicy: ECOSYSTEM_ADAPTERS.bizbox.retryPolicy,
    defaultState: 'sandbox',
    docsUrl: 'https://vietsource.vercel.app/?page=wiki',
    ecosystemId: 'bizbox',
  },
};

function recordAudit(entry: Omit<ServiceAuditEntry, 'id' | 'atIso'>): void {
  SERVICE_AUDIT_LOG.unshift({
    id: `svc_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    atIso: new Date().toISOString(),
    ...entry,
  });
  if (SERVICE_AUDIT_LOG.length > 60) SERVICE_AUDIT_LOG.pop();
}

export function getServiceAuditLog(): ServiceAuditEntry[] {
  return [...SERVICE_AUDIT_LOG];
}

export function clearServiceAuditLog(): void {
  SERVICE_AUDIT_LOG.length = 0;
}

export function listServiceAdapters(): ServiceAdapterConfig[] {
  return Object.values(SERVICE_ADAPTER_REGISTRY);
}

/**
 * Validates environment configuration for a service adapter.
 * Never throws on missing optional variables; explicitly flags missing mandatory
 * production variables so unsafe activation is blocked.
 */
export function evaluateServiceAdapter(
  id: ServiceAdapterId,
  env: Record<string, string | undefined>,
  requestedState?: ServiceLifecycleState,
): ServiceHealthReport {
  const cfg = SERVICE_ADAPTER_REGISTRY[id];
  const isSet = (key: string) => {
    const val = (env[key] ?? '').trim();
    return val.length > 0 && !val.startsWith('MY_') && !val.includes('PLACEHOLDER');
  };

  const missingRequired = cfg.requiredInProduction.filter((k) => !isSet(k));
  const missingOptional = cfg.optionalEnvVars.filter((k) => !isSet(k));
  const lockEnabled = cfg.commercialLockFlag
    ? (env[cfg.commercialLockFlag] ?? 'false').toLowerCase() === 'true'
    : true;

  const target = requestedState ?? cfg.defaultState;

  if (target === 'production') {
    if (!lockEnabled && cfg.commercialLockFlag) {
      const report: ServiceHealthReport = {
        id,
        state: 'disabled',
        ok: false,
        missingRequired,
        missingOptional,
        message: `${cfg.displayName}: commercial lock ${cfg.commercialLockFlag} is disabled.`,
        checkedAtIso: new Date().toISOString(),
      };
      recordAudit({ adapterId: id, action: 'activation_blocked', state: 'disabled', detail: report.message });
      return report;
    }
    if (missingRequired.length > 0) {
      const report: ServiceHealthReport = {
        id,
        state: 'disabled',
        ok: false,
        missingRequired,
        missingOptional,
        message: `${cfg.displayName}: missing mandatory config (${missingRequired.join(', ')}).`,
        checkedAtIso: new Date().toISOString(),
      };
      recordAudit({ adapterId: id, action: 'activation_blocked', state: 'disabled', detail: report.message });
      return report;
    }
    const report: ServiceHealthReport = {
      id,
      state: 'production',
      ok: true,
      missingRequired: [],
      missingOptional,
      message: `${cfg.displayName}: production configuration validated.`,
      checkedAtIso: new Date().toISOString(),
    };
    recordAudit({ adapterId: id, action: 'health_check', state: 'production', detail: report.message });
    return report;
  }

  const report: ServiceHealthReport = {
    id,
    state: target,
    ok: true,
    missingRequired,
    missingOptional,
    message:
      target === 'sandbox'
        ? `${cfg.displayName}: sandbox mode active (no live external calls).`
        : `${cfg.displayName}: safely disabled (optional configuration not set).`,
    checkedAtIso: new Date().toISOString(),
  };
  recordAudit({ adapterId: id, action: 'health_check', state: target, detail: report.message });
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

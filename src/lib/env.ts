export type AppEnvironment = 'demo' | 'staging' | 'live';

export interface FeatureFlags {
  aiSourcingEngine: boolean;
  smartTradeRoom: boolean;
  growthMonetization: boolean;
  ecosystemAdapters: boolean;
  tradeServicesEnabled: boolean;
  buyingOfficeEnabled: boolean;
  onboardingEnabled: boolean;
  exportCollectionsEnabled: boolean;
  realPaymentsEnabled: boolean;
  realEscrowEnabled: boolean;
  realFactoringEnabled: boolean;
  realCreditUnderwritingEnabled: boolean;
  showDemoWatermark: boolean;
}

export interface EnvValidationResult {
  env: AppEnvironment;
  isValid: boolean;
  warnings: string[];
  flags: FeatureFlags;
}

function parseBool(value: unknown, fallback: boolean): boolean {
  if (typeof value === 'boolean') return value;
  if (typeof value === 'string') {
    const normalized = value.trim().toLowerCase();
    if (['true', '1', 'yes', 'on'].includes(normalized)) return true;
    if (['false', '0', 'no', 'off'].includes(normalized)) return false;
  }
  return fallback;
}

export function resolveAppEnvironment(): AppEnvironment {
  const raw = String(import.meta.env.VITE_APP_ENV || '').trim().toLowerCase();
  if (raw === 'live' || raw === 'production') return 'live';
  if (raw === 'staging' || raw === 'preview') return 'staging';
  return 'demo';
}

export function getFeatureFlags(env: AppEnvironment = resolveAppEnvironment()): FeatureFlags {
  const isLive = env === 'live';
  return {
    aiSourcingEngine: parseBool(import.meta.env.VITE_FLAG_AI_SOURCING, true),
    smartTradeRoom: parseBool(import.meta.env.VITE_FLAG_SMART_TRADE_ROOM, true),
    growthMonetization: parseBool(import.meta.env.VITE_FLAG_GROWTH_PLANS, true),
    ecosystemAdapters: parseBool(import.meta.env.VITE_FLAG_ECOSYSTEM_ADAPTERS, true),
    tradeServicesEnabled: parseBool(import.meta.env.VITE_FLAG_TRADE_SERVICES, true),
    buyingOfficeEnabled: parseBool(import.meta.env.VITE_FLAG_BUYING_OFFICE, true),
    onboardingEnabled: parseBool(import.meta.env.VITE_FLAG_ONBOARDING, true),
    exportCollectionsEnabled: parseBool(import.meta.env.VITE_FLAG_EXPORT_COLLECTIONS, true),
    // UI display locks only: authoritative enforcement lives on the server (REAL_*_ENABLED in configContract.ts).
    // Real money movement remains strictly disabled in demo/staging and public builds.
    realPaymentsEnabled: isLive && parseBool(import.meta.env.VITE_FLAG_REAL_PAYMENTS, false),
    realEscrowEnabled: isLive && parseBool(import.meta.env.VITE_FLAG_REAL_ESCROW, false),
    realFactoringEnabled: isLive && parseBool(import.meta.env.VITE_FLAG_REAL_FACTORING, false),
    realCreditUnderwritingEnabled:
      isLive && parseBool(import.meta.env.VITE_FLAG_REAL_CREDIT, false),
    showDemoWatermark: !isLive,
  };
}

export function validateClientEnvironment(): EnvValidationResult {
  const env = resolveAppEnvironment();
  const flags = getFeatureFlags(env);
  const warnings: string[] = [];

  if (env === 'demo') {
    warnings.push('Demo/Sandbox mode active: sample catalog & financial workflows are simulated.');
  }
  if (!flags.realPaymentsEnabled) {
    warnings.push('Live payment/escrow providers disabled until production KYC/KYB activation.');
  }
  return {
    env,
    isValid: true,
    warnings,
    flags,
  };
}

export const APP_ENV_INFO = validateClientEnvironment();

export function getEnvironmentBadgeLabel(isVi: boolean): string {
  switch (APP_ENV_INFO.env) {
    case 'live':
      return isVi ? 'Môi trường Chính thức' : 'Live Production';
    case 'staging':
      return isVi ? 'Môi trường Kiểm thử (Staging)' : 'Staging Preview';
    default:
      return isVi
        ? 'Bản Trình diễn (Sandbox · Không giao dịch tiền thật)'
        : 'Demo Sandbox (No Real Funds)';
  }
}

export function isDemoRecord(record: { isDemo?: boolean } | null | undefined): boolean {
  return Boolean(record?.isDemo);
}
